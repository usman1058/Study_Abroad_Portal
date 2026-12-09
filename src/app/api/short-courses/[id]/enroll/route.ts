import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { deleteObject } from "@/lib/storage";
import { sendShortCourseEnrollmentEmail } from "@/lib/mail";
import { emailShortCourseStaff, recordShortCourseActivity } from "@/lib/short-course-notifications";
import { canCancelCourse } from "@/lib/short-course-workflow";

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "STUDENT") return fail("Only students can enroll in short courses", 403);

    const course = await prisma.shortCourse.findUnique({
      where: { id },
      select: { id: true, title: true, fee: true, paymentType: true, status: true },
    });

    if (!course || course.status !== "active") return fail("Course not found", 404);

    const status = course.paymentType === "FREE" ? "enrolled" : "pending_payment";
    const activity = { studentId: user.id, studentName: user.name, studentEmail: user.email, courseTitle: course.title, courseId: id, event: status } as const;
    const where = { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } };
    const outcome = await prisma.$transaction(async (tx) => {
      const existing = await tx.shortCourseEnrollment.findUnique({ where, select: { id: true, status: true, receiptUrl: true } });
      const changed = existing
        ? await tx.shortCourseEnrollment.updateMany({
          where: { id: existing.id, status: { in: ["interested", "withdrawn"] } },
          data: { status, enrolledAt: new Date(), approvedAt: null, approvedById: null, receiptUrl: null },
        })
        : await tx.shortCourseEnrollment.createMany({ data: { studentId: user.id, shortCourseId: id, status }, skipDuplicates: true });
      const enrollment = await tx.shortCourseEnrollment.findUnique({ where, select: { id: true, status: true } });
      if (!enrollment) return null;
      const recipients = changed.count ? await recordShortCourseActivity(tx, { ...activity, enrollmentId: enrollment.id }) : null;
      return { enrollment, recipients, previousReceipt: existing?.receiptUrl };
    });
    if (!outcome) return fail("Enrollment changed. Refresh to see your current status.", 409);
    const { enrollment, recipients, previousReceipt } = outcome;
    if (!recipients) return ok(enrollment);
    await deleteObject(previousReceipt);

    await logAudit({ actorId: user.id, action: "create", entityType: "ShortCourseEnrollment", entityId: enrollment.id, after: { shortCourseId: id, status: enrollment.status } });

    await Promise.allSettled([
      sendShortCourseEnrollmentEmail(user.email, { studentName: user.name, courseTitle: course.title, courseId: id, enrollmentId: enrollment.id, status }),
      emailShortCourseStaff(recipients, { ...activity, enrollmentId: enrollment.id }),
    ]);

    return ok(enrollment, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "STUDENT") return fail("Only students can withdraw from short courses", 403);

    const enrollment = await prisma.shortCourseEnrollment.findUnique({
      where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
    });

    if (!enrollment) return fail("Enrollment not found", 404);

    if (!canCancelCourse(enrollment.status)) return fail("This enrollment can no longer be canceled", 409);
    const removed = await prisma.shortCourseEnrollment.deleteMany({
      where: { id: enrollment.id, status: enrollment.status, receiptUrl: enrollment.receiptUrl },
    });
    if (!removed.count) return fail("Enrollment changed. Refresh to see your current status.", 409);
    await deleteObject(enrollment.receiptUrl);

    await logAudit({ actorId: user.id, action: "delete", entityType: "ShortCourseEnrollment", entityId: enrollment.id });
    return ok({ id });
  } catch (e) {
    return serverError(e);
  }
}
