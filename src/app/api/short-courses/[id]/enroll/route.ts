import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { deleteObject } from "@/lib/storage";
import { sendShortCourseEnrollmentEmail } from "@/lib/mail";
import { notifyShortCourseStaff } from "@/lib/short-course-notifications";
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

    const existing = await prisma.shortCourseEnrollment.findUnique({
      where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
    });

    const status = course.paymentType === "FREE" ? "enrolled" : "pending_payment";
    let enrollment: { id: string; status: string };
    if (existing) {
      if (!["interested", "withdrawn"].includes(existing.status)) return ok({ id: existing.id, status: existing.status });
      const reset = await prisma.shortCourseEnrollment.updateMany({
        where: { id: existing.id, status: existing.status },
        data: { status, enrolledAt: new Date(), approvedAt: null, approvedById: null, receiptUrl: null },
      });
      if (!reset.count) return fail("Enrollment changed. Refresh to see your current status.", 409);
      enrollment = { id: existing.id, status };
      await deleteObject(existing.receiptUrl);
    } else {
      const created = await prisma.shortCourseEnrollment.createMany({
        data: { studentId: user.id, shortCourseId: id, status },
        skipDuplicates: true,
      });
      enrollment = await prisma.shortCourseEnrollment.findUniqueOrThrow({
        where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
        select: { id: true, status: true },
      });
      if (!created.count) return ok(enrollment);
    }

    await logAudit({ actorId: user.id, action: "create", entityType: "ShortCourseEnrollment", entityId: enrollment.id, after: { shortCourseId: id, status: enrollment.status } });

    await Promise.allSettled([
      sendShortCourseEnrollmentEmail(user.email, { studentName: user.name, courseTitle: course.title, courseId: id, enrollmentId: enrollment.id, status }),
      notifyShortCourseStaff({ studentId: user.id, studentName: user.name, studentEmail: user.email, courseTitle: course.title, courseId: id, enrollmentId: enrollment.id }),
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
