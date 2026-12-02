import { z } from "zod";
import { prisma } from "@/lib/db";

export const AD_PLACEMENT_PREFIX = "site-ad-placement:";
export const adProviders = ["ADSENSE", "ADSTERRA"] as const;
export type AdProvider = (typeof adProviders)[number];
export const adFormats = ["BANNER", "NATIVE", "POPUNDER"] as const;
export type AdFormat = (typeof adFormats)[number];

export const adPlacementDefinitions = [
  { key: "program.detail.inline", label: "Program detail · in content", group: "Program detail pages", position: "After the program overview", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: true },
  { key: "program.detail.sidebar", label: "Program detail · sidebar", group: "Program detail pages", position: "Below fees and application actions", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true },
  { key: "scholarship.detail.inline", label: "Scholarship detail · in content", group: "Scholarship detail pages", position: "Between scholarship details and related listings", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: true },
  { key: "scholarship.detail.sidebar", label: "Scholarship detail · sidebar", group: "Scholarship detail pages", position: "Below award details", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true },
  { key: "blog.detail.inline", label: "Blog detail · in article", group: "Blog detail pages", position: "After the article’s configured paragraph", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: true },
  { key: "blog.detail.sidebar", label: "Blog detail · sidebar", group: "Blog detail pages", position: "Below the article table of contents", desktopSize: "300x600", mobileSize: "300x250", defaultEnabled: true },
  { key: "program.list.inline", label: "Program list · between results", group: "Optional list page placements", position: "After the third program card", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false },
  { key: "scholarship.list.inline", label: "Scholarship list · between results", group: "Optional list page placements", position: "After the scholarship cards", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false },
  { key: "blog.list.inline", label: "Blog list · between results", group: "Optional list page placements", position: "After the third article card", desktopSize: "728x90", mobileSize: "320x50", defaultEnabled: false },
] as const;

export type AdPlacementKey = (typeof adPlacementDefinitions)[number]["key"];
const adPlacementKeys = adPlacementDefinitions.map((definition) => definition.key) as [AdPlacementKey, ...AdPlacementKey[]];
export type AdPlacementDefinition = (typeof adPlacementDefinitions)[number];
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
