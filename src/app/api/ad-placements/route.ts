import { NextRequest } from "next/server";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { AD_PLACEMENT_PREFIX, AD_UNIT_LIBRARY_KEY, adPlacementSchema, getAllAdPlacements, getAllAdUnits, storedUnitSchema } from "@/lib/ad-placements";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the portal owner can manage website ad placements", 403);
    return ok(await getAllAdPlacements());
  } catch (error) { return serverError(error); }
}

export async function PATCH(request: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the portal owner can manage website ad placements", 403);
    const parsed = adPlacementSchema.safeParse(await request.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid ad placement", 422);
    const config = parsed.data;
    if (config.provider === "ADSENSE" && (config.unitId || config.mobileUnitId)) return fail("AdSense uses its existing unit ID field. Remove the Adsterra unit selection first.", 422);
    if (config.provider === "ADSTERRA" && config.unitId) {
      const units = await getAllAdUnits();
      const desktopUnit = units.find((unit) => unit.id === config.unitId && unit.active);
      if (!desktopUnit) return fail("Choose an active Adsterra unit from the library.", 422);
      const mobileUnit = config.mobileUnitId ? units.find((unit) => unit.id === config.mobileUnitId && unit.active) : undefined;
      if (config.mobileUnitId && !mobileUnit) return fail("Choose an active phone ad unit from the library.", 422);
      if (mobileUnit && !["BANNER", "NATIVE"].includes(mobileUnit.format)) return fail("Choose a banner or native unit for the phone ad spot.", 422);
      if (mobileUnit && desktopUnit.format !== mobileUnit.format) return fail("The desktop and phone ad units must use the same ad format.", 422);
      if (units.some((unit) => unit.id === config.unitId && unit.legacy) || (config.mobileUnitId && units.some((unit) => unit.id === config.mobileUnitId && unit.legacy))) {
        const migratedUnits = storedUnitSchema.safeParse(units.map(({ legacy: _legacy, ...unit }) => unit));
        if (migratedUnits.success) await prisma.portalSetting.upsert({ where: { key: AD_UNIT_LIBRARY_KEY }, create: { key: AD_UNIT_LIBRARY_KEY, value: JSON.stringify(migratedUnits.data) }, update: { value: JSON.stringify(migratedUnits.data) } });
      }
      config.format = desktopUnit.format;
      config.desktopCode = "";
      config.mobileCode = "";
      config.desktopSize = /^\d{2,4}x\d{2,4}$/.test(desktopUnit.size) ? desktopUnit.size : "300x250";
      config.mobileSize = mobileUnit && /^\d{2,4}x\d{2,4}$/.test(mobileUnit.size) ? mobileUnit.size : config.desktopSize;
      config.useSameCodeOnMobile = !mobileUnit && config.useSameCodeOnMobile;
    }
    if (config.enabled && config.provider === "ADSTERRA" && (config.format === "POPUNDER" || config.format === "SOCIAL_BAR")) {
      const scope = config.key.split(".").slice(0, 2).join(".");
      const existing = await getAllAdPlacements();
      const conflict = existing.find((item) => item.key !== config.key && item.key.split(".").slice(0, 2).join(".") === scope && item.enabled && item.provider === "ADSTERRA" && (item.format === "POPUNDER" || item.format === "SOCIAL_BAR"));
      if (conflict) return fail("Only one Popunder or Social Bar can be assigned to each page type. Turn off the other page-level ad spot first.", 409);
    }
    const key = `${AD_PLACEMENT_PREFIX}${config.key}`;
    await prisma.portalSetting.upsert({ where: { key }, create: { key, value: JSON.stringify(config) }, update: { value: JSON.stringify(config) } });
    await logAudit({ actorId: user.id, action: "update", entityType: "WebsiteAdPlacement", entityId: config.key, after: { enabled: config.enabled, provider: config.provider, hasDesktopCode: Boolean(config.desktopCode), hasMobileCode: Boolean(config.mobileCode), hasAdsenseSlot: Boolean(config.adsenseSlot) } });
    return ok(config);
  } catch (error) { return serverError(error); }
}
