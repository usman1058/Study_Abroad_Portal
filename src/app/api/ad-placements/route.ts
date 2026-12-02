import { NextRequest } from "next/server";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { AD_PLACEMENT_PREFIX, adPlacementSchema, getAllAdPlacements } from "@/lib/ad-placements";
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
    const key = `${AD_PLACEMENT_PREFIX}${config.key}`;
    await prisma.portalSetting.upsert({ where: { key }, create: { key, value: JSON.stringify(config) }, update: { value: JSON.stringify(config) } });
    await logAudit({ actorId: user.id, action: "update", entityType: "WebsiteAdPlacement", entityId: config.key, after: { enabled: config.enabled, provider: config.provider, hasDesktopCode: Boolean(config.desktopCode), hasMobileCode: Boolean(config.mobileCode), hasAdsenseSlot: Boolean(config.adsenseSlot) } });
    return ok(config);
  } catch (error) { return serverError(error); }
}
