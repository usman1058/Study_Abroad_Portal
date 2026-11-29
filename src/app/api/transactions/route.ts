import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { canAccessStudent, studentScopeWhere } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { parsePaginationParams, buildPaginatedQuery, paginateResults } from "@/lib/pagination";
import { TransactionType } from "@/generated/prisma/client";
import { idField, money, optionalText } from "@/lib/validation";

const dateStringSingle = z
  .string()
  .max(32)
  .refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date")
  .optional();

const createSchema = z.object({
  type: z.nativeEnum(TransactionType),
  amount: money(1_000_000_000_000).refine((n) => n > 0, "Amount must be greater than zero"),
  currency: z.string().trim().regex(/^[A-Z]{3}$/, "Currency must be a 3-letter code"),
  relatedStudentId: idField().nullable().optional(),
  relatedApplicationId: idField().nullable().optional(),
  relatedAgencyId: idField().nullable().optional(),
  method: optionalText(40),
  notes: optionalText(500),
  date: dateStringSingle,
});

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role === "STUDENT") return fail("Only agency staff can record payments", 403);

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const data = parsed.data;

    // Only the Super Admin may create ledger adjustments that pay out commissions
    // or reverse funds. Other staff can record routine fees and deposits only.
    if (user.role !== "SUPER_ADMIN" && (data.type === "COMMISSION_PAYOUT" || data.type === "REFUND")) {
      return fail("Only a Super Admin can record commission payouts or refunds", 403);
    }
    if (user.role === "AGENCY" && !data.relatedStudentId && !data.relatedApplicationId && !data.relatedAgencyId) {
      return fail("Agency transactions must be linked to one of your students, applications, or your agency", 422);
    }
    if (user.role === "COUNSELOR" && !data.relatedStudentId && !data.relatedApplicationId) {
      return fail("Counselor transactions must be linked to one of your assigned students or applications", 422);
    }

    // Data-scope: the student must be accessible to the actor.
    if (data.relatedStudentId) {
      const student = await prisma.user.findUnique({ where: { id: data.relatedStudentId } });
      if (!student || student.role !== "STUDENT") return fail("Invalid student", 404);
      if (!(await canAccessStudent(user, student))) return fail("You do not have access to this student", 403);
    }

    if (data.relatedApplicationId) {
      const application = await prisma.application.findUnique({
        where: { id: data.relatedApplicationId },
        select: { studentId: true },
      });
      if (!application) return fail("Invalid application", 404);
      if (data.relatedStudentId && application.studentId !== data.relatedStudentId) {
        return fail("The application does not belong to the selected student", 422);
      }
      const student = await prisma.user.findUnique({ where: { id: application.studentId } });
      if (!student || !(await canAccessStudent(user, student))) return fail("Forbidden", 403);
    }
    if (data.relatedAgencyId && user.role === "AGENCY") {
      const agency = await prisma.user.findUnique({ where: { id: data.relatedAgencyId } });
      if (!agency || agency.role !== "AGENCY") return fail("Invalid agency", 404);
      if (agency.id !== user.id) return fail("You can only record transactions for your own agency", 403);
    }
    if (data.relatedAgencyId && user.role === "COUNSELOR") {
      return fail("Counselors cannot record transactions for an agency", 403);
    }

    const tx = await prisma.transaction.create({
      data: {
        type: data.type,
        amount: data.amount,
        currency: data.currency,
        relatedStudentId: data.relatedStudentId ?? null,
        relatedApplicationId: data.relatedApplicationId ?? null,
        relatedAgencyId: data.relatedAgencyId ?? null,
        method: data.method ?? null,
        notes: data.notes ?? null,
        enteredById: user.id,
        date: data.date ? new Date(data.date) : new Date(),
      },
      select: { id: true },
    });

    await logAudit({ actorId: user.id, action: "create", entityType: "Transaction", entityId: tx.id, after: { type: data.type, amount: data.amount, currency: data.currency, studentId: data.relatedStudentId } });
    return ok({ id: tx.id }, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}

export async function GET(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const { cursor, limit } = parsePaginationParams(req, 50, 100);

    const where =
      user.role === "STUDENT"
        ? { relatedStudentId: user.id }
        : user.role === "AGENCY"
          ? { OR: [{ relatedStudent: studentScopeWhere(user) }, { relatedAgencyId: user.id }] }
          : { relatedStudent: studentScopeWhere(user) };

    const baseQuery = {
      where,
      orderBy: { date: "desc" as const },
      include: { relatedStudent: { select: { firstName: true, lastName: true } }, relatedAgency: { select: { firstName: true, lastName: true } } },
    };

    const query = buildPaginatedQuery(baseQuery, { cursor, limit });
    const transactions = await prisma.transaction.findMany(query);

    const { data, nextCursor, hasMore } = paginateResults(transactions, limit);

    return ok({ data, nextCursor, hasMore });
  } catch (e) {
    return serverError(e);
  }
}
