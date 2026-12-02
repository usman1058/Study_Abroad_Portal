import { z } from "zod";
import { prisma } from "@/lib/db";
import { adPlacementDefinitions, type AdPlacementDefinition, type AdPlacementKey } from "@/lib/ad-placement-definitions";
export { adPlacementDefinitions };
export type { AdPlacementDefinition, AdPlacementKey };

export const AD_PLACEMENT_PREFIX = "site-ad-placement:";
export const adProviders = ["ADSENSE", "ADSTERRA"] as const;
export type AdProvider = (typeof adProviders)[number];
export const adFormats = ["BANNER", "NATIVE", "POPUNDER"] as const;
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
