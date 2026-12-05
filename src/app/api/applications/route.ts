import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { canAccessStudent, studentScopeWhere } from "@/lib/permissions";
import { logAudit, createNotification } from "@/lib/audit";
import { parsePaginationParams, buildPaginatedQuery, paginateResults } from "@/lib/pagination";
import { hasValidPassportExpiry, parsePassportExpiry, PASSPORT_EXPIRY_MESSAGE } from "@/lib/passport-expiry";
import { idField } from "@/lib/validation";
import { sendStaffApplicationSubmittedEmail, sendStudentApplicationReceivedEmail } from "@/lib/mail";
import { getStudentSupportRecipients } from "@/lib/student-notifications";

const createSchema = z.object({
  programId: idField(),
  studentId: z.string().max(64).optional(),
  submit: z.boolean().optional(),
  passportExpiry: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const { programId } = parsed.data;
    const program = await prisma.program.findFirst({ where: { id: programId, university: { isActive: true } }, include: { university: { select: { name: true } } } });
    if (!program) return fail("Program not found", 404);

    let studentId: string;
    if (user.role === "STUDENT") {
      studentId = user.id;
    } else {
      studentId = parsed.data.studentId ?? user.id;
      if (!studentId) return fail("studentId is required", 422);
      const student = await prisma.user.findUnique({ where: { id: studentId } });
      if (!student || student.role !== "STUDENT") return fail("Invalid student", 404);
      if (!(await canAccessStudent(user, student))) return fail("You do not have access to this student", 403);
    }

    const passport = parsed.data.passportExpiry;
    const studentProfile = await prisma.user.findUnique({ where: { id: studentId }, select: { passportExpiry: true } });
    const expiry = passport ? parsePassportExpiry(passport) : studentProfile?.passportExpiry;
    if ((passport || parsed.data.submit) && !hasValidPassportExpiry(expiry)) return fail(PASSPORT_EXPIRY_MESSAGE, 422);

    // Don't create duplicate applications for the same program.
    const existing = await prisma.application.findFirst({ where: { studentId, programId } });
    if (existing) return fail("An application for this program already exists", 409);

    const application = await prisma.$transaction(async (transaction) => {
      if (passport && expiry) await transaction.user.update({ where: { id: studentId }, data: { passportExpiry: expiry } });
      return transaction.application.create({
      data: {
        studentId,
        programId,
        stage: parsed.data.submit ? "SUBMITTED" : "DRAFT",
        ...(parsed.data.submit ? { submittedAt: new Date() } : {}),
      },
      select: { id: true },
      });
    });

    // The wizard uploads documents before the application exists. Attach the
    // student's unattached documents so the verification gate can see them.
    if (user.role === "STUDENT" && studentId === user.id) {
      await prisma.document.updateMany({
        where: { ownerId: studentId, applicationId: null },
        data: { applicationId: application.id },
      });
    }

    await logAudit({ actorId: user.id, action: "create", entityType: "Application", entityId: application.id, after: { studentId, programId, submit: Boolean(parsed.data.submit) } });
    const studentContacts = await prisma.user.findUnique({
      where: { id: studentId },
      select: { firstName: true, lastName: true, email: true, assignedCounselorId: true, createdById: true },
    });
    const recipients = new Set<string>();
    for (const recipientId of [studentContacts?.assignedCounselorId, studentContacts?.createdById]) {
      if (recipientId) recipients.add(recipientId);
    }
    const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true } });
    for (const admin of admins) recipients.add(admin.id);
    await Promise.all([...recipients].map((recipientId) => createNotification({
      userId: recipientId,
      type: "application",
      title: "Application processed",
      body: "A new application was created for " + (studentContacts ? studentContacts.firstName + " " + studentContacts.lastName : "a student") + ".",
      data: { applicationId: application.id, studentId },
    })));

    if (user.role === "STUDENT" && parsed.data.submit && program) {
      if (studentContacts?.email) await sendStudentApplicationReceivedEmail(studentContacts.email, {
        studentName: `${studentContacts.firstName} ${studentContacts.lastName}`,
        applicationId: application.id,
        programName: program.name,
        universityName: program.university.name,
      });
      const support = await getStudentSupportRecipients(studentId);
      if (support) {
        await Promise.all(support.recipients.map((recipient) => sendStaffApplicationSubmittedEmail(recipient.email, {
          studentName: support.studentName,
          applicationId: application.id,
          programName: program.name,
          universityName: program.university.name,
        })));
      }
    }


    return ok({ id: application.id }, { status: 201 });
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
        ? { studentId: user.id }
        : { student: studentScopeWhere(user) };

    const baseQuery = {
      where,
      orderBy: { updatedAt: "desc" as const },
      include: {
        student: { select: { id: true, firstName: true, lastName: true } },
        program: { select: { id: true, name: true, visaRequired: true, university: { select: { name: true } } } },
      },
    };

    const query = buildPaginatedQuery(baseQuery, { cursor, limit });
    const applications = await prisma.application.findMany(query);

    const { data, nextCursor, hasMore } = paginateResults(applications, limit);

    return ok({ data, nextCursor, hasMore });
  } catch (e) {
    return serverError(e);
  }
}
