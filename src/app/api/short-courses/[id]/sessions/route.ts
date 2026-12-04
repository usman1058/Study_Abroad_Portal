import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { sessionSchema } from "@/lib/course-session-validation";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the portal owner can schedule short-course sessions", 403);

    const body = await req.json();
    const parsed = sessionSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid session", 422);
    if (!(await prisma.shortCourse.findUnique({ where: { id }, select: { id: true } }))) return fail("Course not found", 404);

    const session = await prisma.shortCourseSession.create({
      data: {
        shortCourseId: id,
        ...parsed.data,
        startsAt: new Date(parsed.data.startsAt),
        endsAt: new Date(parsed.data.endsAt),
      },
      select: { id: true, title: true, startsAt: true, endsAt: true, timeZone: true },
    });
    await logAudit({ actorId: user.id, action: "create", entityType: "ShortCourseSession", entityId: session.id, after: { shortCourseId: id, title: session.title, startsAt: session.startsAt, endsAt: session.endsAt, timeZone: session.timeZone } });
    return ok(session, { status: 201 });
  } catch (error) {
    return serverError(error);
  }
}
