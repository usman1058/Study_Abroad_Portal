import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { adsterraBannerSizes, adsterraFormats } from "@/lib/ad-unit-definitions";
import { AD_UNIT_LIBRARY_KEY, getAllAdPlacements, getAllAdUnits, storedUnitSchema } from "@/lib/ad-placements";
import { prisma } from "@/lib/db";

const saveSchema = z.object({
  id: z.string().min(1).max(100).optional(),
  name: z.string().trim().min(1).max(100),
  format: z.enum(adsterraFormats),
  size: z.string().max(20),
  code: z.string().trim().min(1).max(32_000),
  active: z.boolean().default(true),
});

export async function GET() {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the portal owner can manage ad units.", 403);
    return ok(await getAllAdUnits(), { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}

export async function POST(request: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the portal owner can manage ad units.", 403);
    const parsed = saveSchema.safeParse(await request.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Review the ad unit details.", 422);
    const input = parsed.data;
    if (input.format === "BANNER" && !adsterraBannerSizes.some((size) => size.value === input.size)) return fail("Choose one of Adsterra’s supported banner sizes.", 422);
    if (input.format !== "BANNER" && input.size !== "") return fail("Only banner units use a fixed size.", 422);

    if (input.format === "SMARTLINK") {
      try { const url = new URL(input.code); if (url.protocol !== "https:") return fail("Paste an HTTPS Smartlink URL from Adsterra.", 422); }
      catch { return fail("Paste the Smartlink URL, rather than HTML or script code.", 422); }
    }
    const current = await getAllAdUnits();
    const id = input.id ?? randomUUID();
    const previous = current.find((unit) => unit.id === id);
    if (previous && (previous.format !== input.format || previous.size !== input.size)) {
      const placements = await getAllAdPlacements();
      if (placements.some((placement) => placement.unitId === id || placement.mobileUnitId === id)) return fail("This unit is assigned to a page. Add a new unit for a different format or size, then select it on Page placements.", 409);
    }
    if (!current.some((unit) => unit.id === id) && current.length >= 100) return fail("The ad library is full. Remove an unused unit first.", 422);
    const next = current.filter((unit) => unit.id !== id).map(({ legacy: _legacy, ...unit }) => unit);
    next.push({ id, ...input });
    const validated = storedUnitSchema.safeParse(next);
    if (!validated.success) return fail("The ad library could not be saved. Check the unit details and try again.", 422);
    await prisma.portalSetting.upsert({ where: { key: AD_UNIT_LIBRARY_KEY }, create: { key: AD_UNIT_LIBRARY_KEY, value: JSON.stringify(validated.data) }, update: { value: JSON.stringify(validated.data) } });
    await logAudit({ actorId: user.id, action: input.id ? "update" : "create", entityType: "AdsterraUnit", entityId: id, after: { name: input.name, format: input.format, size: input.size, active: input.active } });
    return ok({ ...input, id }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}

export async function DELETE(request: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the portal owner can manage ad units.", 403);
    const parsed = z.object({ id: z.string().min(1).max(100) }).safeParse(await request.json());
    if (!parsed.success) return fail("Choose a valid ad unit.", 422);
    const { id } = parsed.data;
    const placements = await getAllAdPlacements();
    const referenced = placements.some((placement) => placement.unitId === id || placement.mobileUnitId === id || (!placement.unitId && id === `legacy:${placement.key}`));
    if (referenced) return fail("This unit is assigned to an ad spot. Choose another unit there before deleting it.", 409);
    const before = (await getAllAdUnits()).find((unit) => unit.id === id);
    if (!before) return fail("Ad unit not found.", 404);
    const next = (await getAllAdUnits()).filter((unit) => unit.id !== id).map(({ legacy: _legacy, ...unit }) => unit);
    await prisma.portalSetting.upsert({ where: { key: AD_UNIT_LIBRARY_KEY }, create: { key: AD_UNIT_LIBRARY_KEY, value: JSON.stringify(next) }, update: { value: JSON.stringify(next) } });
    await logAudit({ actorId: user.id, action: "delete", entityType: "AdsterraUnit", entityId: id, before: { name: before.name, format: before.format, size: before.size } });
    return ok({ id });
  } catch (error) { return serverError(error); }
}
