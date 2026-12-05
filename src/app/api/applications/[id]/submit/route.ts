import { NextRequest } from "next/server";
import { hasValidPassportExpiry, PASSPORT_EXPIRY_MESSAGE } from "@/lib/passport-expiry";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { logAudit, createNotification } from "@/lib/audit";
import { getStudentSupportRecipients } from "@/lib/student-notifications";
import { sendStaffApplicationSubmittedEmail, sendStudentApplicationReceivedEmail } from "@/lib/mail";

type Params = { params: Promise<{ id: string }> };

// Students may submit their own DRAFT applications; staff use PUT /api/applications/[id].
export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "STUDENT") return fail("Only students can submit their own application here", 403);

    const application = await prisma.application.findUnique({ where: { id } });
    if (!application || application.studentId !== user.id) return fail("Application not found", 404);
    if (application.stage !== "DRAFT") return fail("Only draft applications can be submitted", 422);

    const student = await prisma.user.findUnique({
      where: { id: user.id },
      select: { firstName: true, lastName: true, email: true, assignedCounselorId: true, createdById: true, passportExpiry: true },
    });

    if (!hasValidPassportExpiry(student?.passportExpiry)) return fail(PASSPORT_EXPIRY_MESSAGE, 422);

    const updated = await prisma.application.update({
      where: { id },
      data: { stage: "SUBMITTED", submittedAt: new Date() },
      select: { id: true },
    });

    // Any document uploaded before the draft existed belongs to this application.
    await prisma.document.updateMany({
      where: { ownerId: user.id, applicationId: null },
      data: { applicationId: id },
    });

    await logAudit({
      actorId: user.id,
      action: "update",
      entityType: "Application",
      entityId: id,
      before: { stage: "DRAFT" },
      after: { stage: "SUBMITTED" },
    });

    if (application.programId) {
      const program = await prisma.program.findUnique({
        where: { id: application.programId },
        select: { name: true, university: { select: { name: true } } },
      });
      if (student?.email && program) await sendStudentApplicationReceivedEmail(student.email, {
        studentName: `${student.firstName} ${student.lastName}`,
        applicationId: id,
        programName: program.name,
        universityName: program.university.name,
      });
      const staffIds = new Set<string>();
      for (const sid of [student?.assignedCounselorId, student?.createdById]) {
        if (sid) staffIds.add(sid);
      }
      for (const staffId of staffIds) {
        createNotification({
          userId: staffId,
          type: "application",
          title: "Student submitted an application",
          body: `${program ? `${program.university.name} — ${program.name}` : "A program"} is awaiting review.`,
          data: { applicationId: id },
        }).catch(() => {});
      }
      const support = await getStudentSupportRecipients(user.id);
      if (support && program) {
        await Promise.all(support.recipients.map((recipient) => sendStaffApplicationSubmittedEmail(recipient.email, {
          studentName: support.studentName,
          applicationId: id,
          programName: program.name,
          universityName: program.university.name,
        })));
      }
    }

    return ok({ id: updated.id, stage: "SUBMITTED" });
  } catch (e) {
    return serverError(e);
  }
}
