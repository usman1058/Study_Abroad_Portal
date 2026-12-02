import { NextResponse } from "next/server";
import { AD_PLACEMENT_PREFIX, adPlacementDefinitions, defaultAdPlacement, getAllAdPlacements, getAllAdUnits } from "@/lib/ad-placements";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const [configs, units] = await Promise.all([getAllAdPlacements(), getAllAdUnits()]);
    const unitsById = new Map(units.map((unit) => [unit.id, unit]));
    const rows = await prisma.portalSetting.findMany({ where: { key: { startsWith: AD_PLACEMENT_PREFIX } }, select: { key: true } });
    const configuredKeys = rows.map((row) => row.key.slice(AD_PLACEMENT_PREFIX.length));
    const popunderScopes = new Set<string>();
    const resolved = configs.map((item) => {
      if (item.provider !== "ADSTERRA" || !item.unitId) return item;
      const desktopUnit = unitsById.get(item.unitId);
      if (!desktopUnit?.active) return { ...item, enabled: false };
      const mobileUnit = item.mobileUnitId ? unitsById.get(item.mobileUnitId) : undefined;
      return {
        ...item,
        format: desktopUnit.format,
        desktopCode: desktopUnit.code,
        mobileCode: mobileUnit?.active ? mobileUnit.code : "",
        desktopSize: /^\d{2,4}x\d{2,4}$/.test(desktopUnit.size) ? desktopUnit.size : item.desktopSize,
        mobileSize: mobileUnit?.active && /^\d{2,4}x\d{2,4}$/.test(mobileUnit.size) ? mobileUnit.size : item.mobileSize,
        useSameCodeOnMobile: Boolean(!item.mobileUnitId && item.useSameCodeOnMobile),
      };
    });
    const placements = resolved.filter((item) => {
      if (!item.enabled) return false;
      const hasCode = item.provider === "ADSENSE"
        ? Boolean(item.adsenseSlot)
        : Boolean(item.desktopCode && (item.format === "POPUNDER" || item.mobileCode || item.useSameCodeOnMobile));
      if (!hasCode) return false;
      if (item.provider === "ADSTERRA" && (item.format === "POPUNDER" || item.format === "SOCIAL_BAR")) {
        const scope = item.key.split(".").slice(0, 2).join(".");
        if (popunderScopes.has(scope)) return false;
        popunderScopes.add(scope);
      }
      return true;
    });
    return NextResponse.json({ placements, configuredKeys }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ placements: [], configuredKeys: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
