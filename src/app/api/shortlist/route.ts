import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { canAccessStudent } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

const programIdSchema = z.string().min(1).max(64);
const addSchema = z.object({
  programId: programIdSchema.optional(),
  programIds: z.array(programIdSchema).min(1).max(50).optional(),
  studentId: z.string().max(64).optional(),
}).refine((value) => Boolean(value.programId) !== Boolean(value.programIds), "Choose one or more programs");

const moveSchema = z.object({
  programId: z.string().min(1).max(64),
  direction: z.enum(["up", "down"]),
  studentId: z.string().max(64).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;
    const studentId = user.role === "STUDENT" ? user.id : req.nextUrl.searchParams.get("studentId");
    if (!studentId) return fail("Choose a student first", 422);
    if (user.role !== "STUDENT") {
      const student = await prisma.user.findUnique({ where: { id: studentId } });
      if (!student || student.role !== "STUDENT" || !(await canAccessStudent(user, student))) return fail("Student not found", 404);
    }
    const items = await prisma.shortlistItem.findMany({ where: { shortlist: { studentId }, program: { university: { isActive: true } } }, orderBy: [{ position: "asc" }, { id: "asc" }], select: { program: { select: { id: true, name: true, university: { select: { name: true } } } } } });
    return ok(items.map(({ program }) => ({ id: program.id, label: program.name + " — " + program.university.name })));
  } catch (error) { return serverError(error); }
}

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const body = await req.json();
    const parsed = addSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const programIds = [...new Set(parsed.data.programIds ?? [parsed.data.programId!])];
    const count = await prisma.program.count({ where: { id: { in: programIds }, university: { isActive: true } } });
    if (count !== programIds.length) return fail("One or more programs are unavailable", 404);

    let studentId: string;
    if (user.role === "STUDENT") {
      studentId = user.id;
    } else {
      if (!parsed.data.studentId) return fail("Choose a student first", 422);
      studentId = parsed.data.studentId;
      const student = await prisma.user.findUnique({ where: { id: studentId } });
      if (!student || student.role !== "STUDENT") return fail("Invalid student", 404);
      if (!(await canAccessStudent(user, student))) return fail("You do not have access to this student", 403);
    }

    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${studentId} FOR UPDATE`;
      const shortlist = await tx.shortlist.upsert({ where: { studentId }, create: { studentId }, update: {} });
      const current = await tx.shortlistItem.findMany({ where: { shortlistId: shortlist.id }, select: { id: true, programId: true, position: true } });
      const existing = new Map(current.map((item) => [item.programId, item.id]));
      const missing = programIds.filter((id) => !existing.has(id));
      const position = Math.max(-1, ...current.map((item) => item.position)) + 1;
      const added = await tx.shortlistItem.createManyAndReturn({
        data: missing.map((programId, index) => ({ shortlistId: shortlist.id, programId, position: position + index })),
        select: { id: true, programId: true },
      });
      return { id: added[0]?.id ?? existing.get(programIds[0]), added };
    });
    if (user.role !== "STUDENT") {
      await Promise.all(result.added.map(({ id, programId }) => logAudit({ actorId: user.id, action: "create", entityType: "ShortlistItem", entityId: id, after: { studentId, programId } })));
    }
    return ok({ id: result.id, added: result.added.length }, { status: result.added.length ? 201 : 200 });
  } catch (e) {
    return serverError(e);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const parsed = moveSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    let studentId: string;
    if (user.role === "STUDENT") {
      studentId = user.id;
    } else {
      if (!parsed.data.studentId) return fail("Choose a student first", 422);
      studentId = parsed.data.studentId;
      const student = await prisma.user.findUnique({ where: { id: studentId } });
      if (!student || student.role !== "STUDENT") return fail("Invalid student", 404);
      if (!(await canAccessStudent(user, student))) return fail("You do not have access to this student", 403);
    }

    const shortlist = await prisma.shortlist.findUnique({
      where: { studentId },
      include: { items: { orderBy: { position: "asc" }, select: { id: true, programId: true, position: true } } },
    });
    if (!shortlist) return ok({ moved: false });

    const targetIndex = shortlist.items.findIndex((item) => item.programId === parsed.data.programId);
    if (targetIndex < 0) return fail("Course is not on this shortlist", 404);

    const current = shortlist.items[targetIndex];
    const neighbourIndex = parsed.data.direction === "up" ? targetIndex - 1 : targetIndex + 1;
    const neighbour = shortlist.items[neighbourIndex];
    if (!current || !neighbour) return ok({ moved: false });

    await prisma.$transaction([
      prisma.shortlistItem.update({ where: { id: current.id }, data: { position: neighbour.position } }),
      prisma.shortlistItem.update({ where: { id: neighbour.id }, data: { position: current.position } }),
    ]);

    return ok({ moved: true });
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    let programId: string | null = null;
    let studentIdParam: string | null = null;

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const body = await req.json().catch(() => ({}) as Record<string, unknown>);
      if (typeof body.programId === "string" && body.programId.length <= 64) programId = body.programId;
      if (typeof body.studentId === "string" && body.studentId.length <= 64) studentIdParam = body.studentId;
    }
    if (!programId) {
      const { searchParams } = new URL(req.url);
      programId = searchParams.get("programId");
      studentIdParam = studentIdParam ?? searchParams.get("studentId");
    }

    if (!programId) return fail("programId is required", 422);

    let studentId: string;
    if (user.role === "STUDENT") {
      studentId = user.id;
    } else {
      if (!studentIdParam) return fail("Choose a student first", 422);
      studentId = studentIdParam;
      const student = await prisma.user.findUnique({ where: { id: studentId } });
      if (!student || student.role !== "STUDENT") return fail("Invalid student", 404);
      if (!(await canAccessStudent(user, student))) return fail("You do not have access to this student", 403);
    }

    const shortlist = await prisma.shortlist.findUnique({ where: { studentId } });
    if (!shortlist) return ok({ id: programId });

    await prisma.shortlistItem
      .delete({ where: { shortlistId_programId: { shortlistId: shortlist.id, programId } } })
      .catch(() => {});

    // Re-normalize positions atomically to avoid race conditions on concurrent deletes.
    await prisma.$executeRaw`
      UPDATE "ShortlistItem"
      SET position = sub.new_pos
      FROM (
        SELECT id, ROW_NUMBER() OVER (ORDER BY position) - 1 AS new_pos
        FROM "ShortlistItem"
        WHERE "shortlistId" = ${shortlist.id}
      ) sub
      WHERE "ShortlistItem".id = sub.id
    `;

    return ok({ id: programId });
  } catch (e) {
    return serverError(e);
  }
}