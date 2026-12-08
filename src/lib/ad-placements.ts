import { z } from "zod";
import { prisma } from "@/lib/db";
import { adsterraFormats, type AdsterraUnit } from "@/lib/ad-unit-definitions";
import { adPlacementDefinitions, type AdPlacementDefinition, type AdPlacementKey } from "@/lib/ad-placement-definitions";
export { adPlacementDefinitions };
export type { AdPlacementDefinition, AdPlacementKey };

export const AD_PLACEMENT_PREFIX = "site-ad-placement:";
export const AD_UNIT_LIBRARY_KEY = "adsterraUnitLibrary";
export const adProviders = ["ADSENSE", "ADSTERRA"] as const;
export type AdProvider = (typeof adProviders)[number];
export const adFormats = adsterraFormats;
export type AdFormat = (typeof adFormats)[number];

const adPlacementKeys = adPlacementDefinitions.map((definition) => definition.key) as [AdPlacementKey, ...AdPlacementKey[]];
export type AdPlacementConfig = {
  key: AdPlacementKey;
  enabled: boolean;
  provider: AdProvider;
  format: AdFormat;
  adsenseSlot: string;
  desktopCode: string;
  mobileCode: string;
  useSameCodeOnMobile: boolean;
  desktopSize: string;
  mobileSize: string;
  unitId: string;
  mobileUnitId: string;
};

export const adPlacementSchema = z.object({
  key: z.enum(adPlacementKeys),
  enabled: z.boolean(),
  provider: z.enum(adProviders),
  format: z.enum(adFormats).default("BANNER"),
  adsenseSlot: z.string().trim().max(40).default(""),
  desktopCode: z.string().max(32_000).default(""),
  mobileCode: z.string().max(32_000).default(""),
  useSameCodeOnMobile: z.boolean().default(false),
  desktopSize: z.string().regex(/^\d{2,4}x\d{2,4}$/),
  mobileSize: z.string().regex(/^\d{2,4}x\d{2,4}$/),
  unitId: z.string().max(100).default(""),
  mobileUnitId: z.string().max(100).default(""),
});

export function defaultAdPlacement(definition: AdPlacementDefinition): AdPlacementConfig {
  return {
    key: definition.key,
    enabled: definition.defaultEnabled,
    provider: "ADSENSE",
    format: "BANNER",
    adsenseSlot: "",
    desktopCode: "",
    mobileCode: "",
    useSameCodeOnMobile: false,
    desktopSize: definition.desktopSize,
    mobileSize: definition.mobileSize,
    unitId: "",
    mobileUnitId: "",
  };
}

export function parseAdPlacement(value: string, fallback: AdPlacementConfig): AdPlacementConfig {
  try {
    const parsed = adPlacementSchema.safeParse(JSON.parse(value));
    return parsed.success && parsed.data.key === fallback.key ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

export async function getAllAdPlacements() {
  const rows = await prisma.portalSetting.findMany({ where: { key: { startsWith: AD_PLACEMENT_PREFIX } } });
  const byKey = new Map(rows.map((row) => [row.key.slice(AD_PLACEMENT_PREFIX.length), row.value]));
  return adPlacementDefinitions.map((definition) => {
    const fallback = defaultAdPlacement(definition);
    const stored = byKey.get(definition.key);
    return stored ? parseAdPlacement(stored, fallback) : fallback;
  });
}

const storedUnitSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  format: z.enum(adsterraFormats),
  size: z.string().max(20),
  code: z.string().min(1).max(32_000),
  active: z.boolean(),
}).array().max(100);

export async function getAllAdUnits(): Promise<AdsterraUnit[]> {
  const [saved, placements] = await Promise.all([
    prisma.portalSetting.findUnique({ where: { key: AD_UNIT_LIBRARY_KEY }, select: { value: true } }),
    getAllAdPlacements(),
  ]);
  let units: AdsterraUnit[] = [];
  if (saved) {
    try {
      const parsed = storedUnitSchema.safeParse(JSON.parse(saved.value));
      if (parsed.success) units = parsed.data;
    } catch { /* Ignore malformed settings and keep legacy units visible below. */ }
  }
  const existingIds = new Set(units.map((unit) => unit.id));
  const legacyUnits = placements.flatMap((placement) => {
    if (placement.provider !== "ADSTERRA" || !placement.desktopCode || placement.unitId) return [];
    const id = `legacy:${placement.key}`;
    if (existingIds.has(id)) return [];
    const definition = adPlacementDefinitions.find((item) => item.key === placement.key);
    return [{
      id,
      name: `${definition?.label ?? placement.key} · current code`,
      format: placement.format,
      size: placement.format === "BANNER" ? placement.desktopSize : "",
      code: placement.desktopCode,
      active: true,
      legacy: true,
    } satisfies AdsterraUnit];
  });
  return [...units, ...legacyUnits];
}

export async function getWebsiteAdPlacements() {
  const [configs, units, rows] = await Promise.all([
    getAllAdPlacements(),
    getAllAdUnits(),
    prisma.portalSetting.findMany({ where: { key: { startsWith: AD_PLACEMENT_PREFIX } }, select: { key: true } }),
  ]);
  const configuredKeys = rows.map(({ key }) => key.slice(AD_PLACEMENT_PREFIX.length));
  const stored = new Set(configuredKeys);
  const bySize = new Map<string, AdsterraUnit>();
  for (const unit of units) {
    if (unit.active && !unit.legacy && unit.format === "BANNER" && !bySize.has(unit.size.toLowerCase())) {
      bySize.set(unit.size.toLowerCase(), unit);
    }
  }
  const configsWithDefaults = configs.map((config, index): AdPlacementConfig => {
    const definition = adPlacementDefinitions[index];
    if (!("automatic" in definition) || stored.has(config.key)) return config;
    const mobile = bySize.get(config.mobileSize) ?? bySize.get("300x250");
    const desktop = bySize.get(config.desktopSize) ?? bySize.get("468x60") ?? mobile;
    if (!desktop) return config;
    return {
      ...config,
      enabled: true,
      provider: "ADSTERRA",
      unitId: desktop.id,
      mobileUnitId: mobile && mobile.id !== desktop.id ? mobile.id : "",
      desktopSize: desktop.size.toLowerCase(),
      mobileSize: mobile?.size.toLowerCase() ?? config.mobileSize,
      useSameCodeOnMobile: mobile?.id === desktop.id,
    };
  });
  return { configs: configsWithDefaults, configuredKeys, units };
}

export { storedUnitSchema };
