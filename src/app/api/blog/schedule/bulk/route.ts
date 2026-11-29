import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { prisma } from "@/lib/db";

const schema = z.object({
  items: z.array(z.object({ id: z.string().min(1).max(40), scheduledAt: z.string().datetime() })).min(1).max(14),
}).refine((value) => new Set(value.items.map((item) => item.id)).size === value.items.length, "Choose each article only once.");

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the super admin can schedule blog articles.", 403);
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Choose valid article schedule slots.", 422);
    const now = new Date();
    const items = parsed.data.items.map((item) => ({ ...item, date: new Date(item.scheduledAt) }));
    if (items.some((item) => !Number.isFinite(item.date.getTime()) || item.date <= now)) return fail("Every scheduled time must be in the future.", 422);
    const ids = items.map((item) => item.id);
    const drafts = await prisma.blogPost.findMany({ where: { id: { in: ids }, status: "DRAFT" }, select: { id: true } });
    if (drafts.length !== ids.length) return fail("One or more selected articles are no longer drafts. Refresh and try again.", 409);
    await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const changed = await tx.blogPost.updateMany({ where: { id: item.id, status: "DRAFT" }, data: { status: "SCHEDULED", scheduledAt: item.date } });
        if (changed.count !== 1) throw new Error("A selected article changed while the schedule was being saved. Refresh and try again.");
      }
    });
    return ok({ scheduled: items.length });
  } catch (error) { return serverError(error); }
}
