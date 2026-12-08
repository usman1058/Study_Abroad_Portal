import { NextRequest } from "next/server";
import { hasValidPassportExpiry, PASSPORT_EXPIRY_MESSAGE } from "@/lib/passport-expiry";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { logAudit, createNotification } from "@/lib/audit";
import { getStudentSupportRecipients } from "@/lib/student-notifications";
import { sendStaffApplicationSubmittedEmail, sendStudentApplicationReceivedEmail } from "@/lib/mail";
import { z } from "zod";
import { applicationDocumentIds, ApplicationDocumentSelectionError, attachSelectedApplicationDocuments } from "@/lib/application-documents";
import { readBoundedBody } from "@/lib/bounded-body";

type Params = { params: Promise<{ id: string }> };
const submitSchema = z.object({ documentIds: applicationDocumentIds });

// Students may submit their own DRAFT applications; staff use PUT /api/applications/[id].
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "STUDENT") return fail("Only students can submit their own application here", 403);

    const application = await prisma.application.findUnique({
      where: { id },
      include: { program: { select: { name: true, university: { select: { name: true, isActive: true } } } } },
    });
    if (!application || application.studentId !== user.id) return fail("Application not found", 404);
    if (application.stage !== "DRAFT") return fail("Only draft applications can be submitted", 422);
    if (!application.program.university.isActive) return fail("This program is no longer available. Choose an active program before submitting.", 422);
    const bounded = await readBoundedBody(req, 32 * 1024);
    if (!bounded) return fail("Submission details are too large", 413);
    const body = await bounded.text();
    let parsedBody: unknown = {};
    if (body) {
      try { parsedBody = JSON.parse(body); }
      catch { return fail("Invalid submission details", 422); }
    }
    const submission = submitSchema.safeParse(parsedBody);
    if (!submission.success) return fail("Invalid submission details", 422);

    const student = await prisma.user.findUnique({
      where: { id: user.id },
      select: { firstName: true, lastName: true, email: true, assignedCounselorId: true, createdById: true, passportExpiry: true },
    });

    if (!hasValidPassportExpiry(student?.passportExpiry)) return fail(PASSPORT_EXPIRY_MESSAGE, 422);

    const submitted = await prisma.$transaction(async (transaction) => {
      const updated = await transaction.application.updateMany({
        where: { id, studentId: user.id, stage: "DRAFT", programId: application.programId, program: { university: { isActive: true } } },
        data: { stage: "SUBMITTED", submittedAt: new Date() },
      });
      if (!updated.count) return false;
      await attachSelectedApplicationDocuments(transaction, user.id, id, submission.data.documentIds ?? []);
      return true;
    });
    if (!submitted) return fail("The draft changed. Refresh before submitting it again.", 409);

    await logAudit({
      actorId: user.id,
      action: "update",
      entityType: "Application",
      entityId: id,
      before: { stage: "DRAFT" },
      after: { stage: "SUBMITTED" },
    });

    if (application.programId) {
      const { program } = application;
      if (student?.email && program) await sendStudentApplicationReceivedEmail(student.email, {
        studentName: `${student.firstName} ${student.lastName}`,
        applicationId: id,
        programName: program.name,
        universityName: program.university.name,
      }).catch(() => {});
      const support = await getStudentSupportRecipients(user.id).catch(() => null);
      for (const recipient of support?.recipients ?? []) {
        createNotification({
          userId: recipient.id,
          type: "application",
          title: "Student submitted an application",
          body: `${program ? `${program.university.name} — ${program.name}` : "A program"} is awaiting review.`,
          data: { applicationId: id },
        }).catch(() => {});
      }
      if (support && program) {
        await Promise.allSettled(support.recipients.map((recipient) => sendStaffApplicationSubmittedEmail(recipient.email, {
          studentName: support.studentName,
          applicationId: id,
          programName: program.name,
          universityName: program.university.name,
        })));
      }
    }

    return ok({ id, stage: "SUBMITTED" });
  } catch (e) {
    if (e instanceof ApplicationDocumentSelectionError) return fail("Some selected documents are no longer available. Refresh and select them again.", 409);
    return serverError(e);
  }
}
