import { NextResponse } from "next/server";
import { AD_PLACEMENT_PREFIX, adPlacementDefinitions, defaultAdPlacement, getAllAdPlacements } from "@/lib/ad-placements";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const configs = await getAllAdPlacements();
    const rows = await prisma.portalSetting.findMany({ where: { key: { startsWith: AD_PLACEMENT_PREFIX } }, select: { key: true } });
    const configuredKeys = rows.map((row) => row.key.slice(AD_PLACEMENT_PREFIX.length));
    const popunderScopes = new Set<string>();
    const placements = configs.filter((item) => {
      if (!item.enabled) return false;
      const hasCode = item.provider === "ADSENSE"
        ? Boolean(item.adsenseSlot)
        : Boolean(item.desktopCode && (item.format === "POPUNDER" || item.mobileCode || item.useSameCodeOnMobile));
      if (!hasCode) return false;
      if (item.provider === "ADSTERRA" && item.format === "POPUNDER") {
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
