import { NextResponse } from "next/server";
import { getWebsiteAdPlacements } from "@/lib/ad-placements";

export async function GET() {
  try {
    const { configs, configuredKeys, units } = await getWebsiteAdPlacements();
    const unitsById = new Map(units.map((unit) => [unit.id, unit]));
    const resolved = configs.map((item) => {
      if (item.provider !== "ADSTERRA" || !item.unitId) return item;
      const desktopUnit = unitsById.get(item.unitId);
      if (!desktopUnit?.active) return { ...item, enabled: false };
      const mobileUnit = item.mobileUnitId ? unitsById.get(item.mobileUnitId) : undefined;
      return {
        ...item,
        format: desktopUnit.format,
        desktopCode: desktopUnit.code,
        mobileCode: mobileUnit?.active && mobileUnit.format === desktopUnit.format ? mobileUnit.code : "",
        desktopSize: /^\d{2,4}x\d{2,4}$/.test(desktopUnit.size) ? desktopUnit.size : item.desktopSize,
        mobileSize: mobileUnit?.active && mobileUnit.format === desktopUnit.format && /^\d{2,4}x\d{2,4}$/.test(mobileUnit.size) ? mobileUnit.size : item.mobileSize,
        useSameCodeOnMobile: Boolean(!item.mobileUnitId && item.useSameCodeOnMobile),
      };
    });
    const placements = resolved.filter((item) => {
      if (!item.enabled) return false;
      const hasCode = item.provider === "ADSENSE"
        ? Boolean(item.adsenseSlot)
        : Boolean(item.desktopCode || item.mobileCode);
      if (!hasCode) return false;
      if (item.provider === "ADSTERRA" && (item.format === "POPUNDER" || item.format === "SOCIAL_BAR")) return false;
      return true;
    });
    return NextResponse.json({ placements, configuredKeys }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ placements: [], configuredKeys: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
