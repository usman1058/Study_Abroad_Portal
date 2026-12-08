import { NextRequest } from "next/server";
import { z } from "zod";
import { hasValidPassportExpiry, PASSPORT_EXPIRY_MESSAGE } from "@/lib/passport-expiry";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { canAccessStudent } from "@/lib/permissions";
import { logAudit, createNotification } from "@/lib/audit";
import { APPLICATION_STAGE_ORDER } from "@/lib/constants";
import { APPLICATION_STAGE_TRANSITIONS, DOC_GATED_APPLICATION_STAGES, hasVerifiedRequiredDocuments, isStartingApplication } from "@/lib/application-stages";
import { sendApplicationStatusEmail } from "@/lib/mail";
import { getStudentSupportRecipients } from "@/lib/student-notifications";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser({ staff: "applications:delete" });
    if (error) return error;
    if (user.role !== "STUDENT" && user.role !== "PLATFORM_STAFF") return fail("You cannot delete this application", 403);
    const application = await prisma.application.findUnique({ where: { id }, include: { student: true } });
    if (!application) return fail("Application not found", 404);
    if (!(await canAccessStudent(user, application.student))) return fail("Application not found", 404);
    await prisma.application.delete({ where: { id } });
    await logAudit({ actorId: user.id, action: "delete", entityType: "Application", entityId: id, before: { stage: application.stage, programId: application.programId } });
    return ok({ id });
  } catch (error) { return serverError(error); }
}

const updateSchema = z.object({
  stage: z.enum(["DRAFT", "SUBMITTED", "UNDER_REVIEW", "OFFER", "DEPOSIT_PAID", "VISA", "ENROLLED", "REJECTED", "WITHDRAWN"]).optional(),
  visaStage: z.string().optional().nullable(),
  programId: z.string().min(1).optional(),
}).refine((value) => value.stage !== undefined || value.programId !== undefined, "Provide an application update");

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser({ staff: "applications:update" });
    if (error) return error;
    const application = await prisma.application.findUnique({
      where: { id },
      include: { student: true, program: { include: { university: true } }, documents: true },
    });
    if (!application) return fail("Application not found", 404);

    if (!(await canAccessStudent(user, application.student))) return fail("Forbidden", 403);

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const { stage, visaStage, programId } = parsed.data;
    const before = application.stage;

    if (user.role === "STUDENT") {
      if (application.studentId !== user.id) return fail("Forbidden", 403);
      if (stage !== undefined) {
        if (stage !== "WITHDRAWN") return fail("Students can only withdraw their application", 403);
        if (!APPLICATION_STAGE_TRANSITIONS[before].includes("WITHDRAWN")) return fail("This application can no longer be withdrawn", 409);
        const updated = await prisma.application.updateMany({ where: { id, stage: before, updatedAt: application.updatedAt }, data: { stage: "WITHDRAWN", decisionAt: new Date() } });
        if (!updated.count) return fail("The application changed. Refresh to see its latest status.", 409);
        await logAudit({ actorId: user.id, action: "update", entityType: "Application", entityId: id, before: { stage: before }, after: { stage: "WITHDRAWN" } });
        return ok({ id });
      }
      if (!programId) return fail("Select a program", 422);
      if (!["DRAFT", "SUBMITTED", "UNDER_REVIEW"].includes(before)) return fail("This application can no longer be edited", 409);
      const programChanged = programId !== application.programId;
      if (programChanged) {
        const targetProgram = await prisma.program.findFirst({ where: { id: programId, university: { isActive: true } }, select: { id: true } });
        if (!targetProgram) return fail("This program is no longer open for applications", 404);
      }
      const duplicate = await prisma.application.findFirst({ where: { studentId: user.id, programId, id: { not: id } }, select: { id: true } });
      if (duplicate) return fail("You already have an application for this program", 409);
      if (programChanged && before !== "DRAFT" && !hasValidPassportExpiry(application.student.passportExpiry)) return fail(PASSPORT_EXPIRY_MESSAGE, 422);
      const updated = await prisma.application.updateMany({
        where: { id, stage: before, updatedAt: application.updatedAt },
        data: { programId, ...(before === "DRAFT" || !programChanged ? {} : { stage: "SUBMITTED", submittedAt: new Date(), decisionAt: null }) },
      });
      if (!updated.count) return fail("The application changed. Refresh to see its latest status.", 409);
      const updatedStage = before === "DRAFT" || !programChanged ? before : "SUBMITTED";
      await logAudit({ actorId: user.id, action: "update", entityType: "Application", entityId: id, before: { stage: before, programId: application.programId }, after: { stage: updatedStage, programId } });
      if (programChanged) {
        const support = await getStudentSupportRecipients(user.id);
        await Promise.allSettled((support?.recipients ?? []).map((recipient) => createNotification({
          userId: recipient.id,
          type: "application",
          title: "Application updated by student",
          body: `${application.student.firstName} ${application.student.lastName} changed the program for an application. It is ready for review.`,
          data: { applicationId: id, studentId: user.id },
        })));
      }
      return ok({ id });
    }

    if (stage === undefined) return fail("A stage is required for staff updates", 422);

    if (stage !== before && !APPLICATION_STAGE_TRANSITIONS[before].includes(stage)) {
      return fail(`Cannot move an application from ${before.replace(/_/g, " ")} to ${stage.replace(/_/g, " ")}`, 422);
    }

    if (before === "DRAFT" && stage === "SUBMITTED" && !hasValidPassportExpiry(application.student.passportExpiry)) return fail(PASSPORT_EXPIRY_MESSAGE, 422);

    const starting = isStartingApplication(before, stage);
    if ((starting || DOC_GATED_APPLICATION_STAGES.includes(stage)) && !hasVerifiedRequiredDocuments(application.documents, application.program.requiredDocuments)) {
      return fail("All required documents must be uploaded and verified before this stage", 422);
    }

    if (starting) {
      const started = await prisma.$transaction(async (tx) => {
        const updated = await tx.application.updateMany({
          where: { id, stage: "SUBMITTED", programId: application.programId, updatedAt: application.updatedAt },
          data: { stage: "UNDER_REVIEW", submittedAt: application.submittedAt ?? new Date(), decisionAt: null },
        });
        if (!updated.count) return false;
        await tx.notification.create({ data: {
          userId: application.studentId,
          type: "application",
          title: "Your application process has started",
          body: `Your documents for ${application.program.name} have been verified and our team has started processing your application.`,
          data: { applicationId: id },
        } });
        return true;
      });
      if (!started) return fail("The application changed. Refresh to see its latest status.", 409);
      await logAudit({ actorId: user.id, action: "update", entityType: "Application", entityId: id, before: { stage: before }, after: { stage } });
      return ok({ id });
    }

    const updated = await prisma.application.updateMany({
      where: { id, stage: before, updatedAt: application.updatedAt },
      data: {
        stage,
        visaStage: visaStage ?? null,
        submittedAt: application.submittedAt ?? (APPLICATION_STAGE_ORDER.indexOf(stage) > APPLICATION_STAGE_ORDER.indexOf("DRAFT") ? new Date() : null),
        decisionAt: stage === "ENROLLED" || stage === "REJECTED" || stage === "WITHDRAWN" ? new Date() : null,
      },
    });
    if (!updated.count) return fail("The application changed. Refresh to see its latest status.", 409);

    await logAudit({ actorId: user.id, action: "update", entityType: "Application", entityId: id, before: { stage: before }, after: { stage, visaStage } });

    createNotification({
      userId: application.studentId,
      type: "application",
      title: "Application status updated",
      body: `${application.program.name} moved to ${stage.replace(/_/g, " ").toLowerCase()}.`,
      data: { applicationId: id },
    }).catch(() => {});

    if (stage !== before) {
      const statusLabel = stage.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
      await sendApplicationStatusEmail(application.student.email, {
        studentName: `${application.student.firstName} ${application.student.lastName}`.trim(),
        applicationId: application.id,
        programName: application.program.name,
        universityName: application.program.university.name,
        statusLabel,
      });
    }

    return ok({ id });
  } catch (e) {
    return serverError(e);
  }
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true, role: true, email: true, firstName: true, lastName: true, phone: true, country: true,
            passportNumber: true, nationality: true, countryOfResidence: true, assignedCounselorId: true, createdById: true,
          },
        },
        program: { include: { university: true } },
        documents: { select: { id: true, type: true, status: true, rejectionReason: true, expiresAt: true, uploadedAt: true, applicationId: true } },
      },
    });
    if (!application) return fail("Application not found", 404);

    if (user.role === "STUDENT") {
      if (application.studentId !== user.id) return fail("Forbidden", 403);
    } else if (!(await canAccessStudent(user, application.student))) {
      return fail("Forbidden", 403);
    }

    return ok(application);
  } catch (e) {
    return serverError(e);
  }
}
