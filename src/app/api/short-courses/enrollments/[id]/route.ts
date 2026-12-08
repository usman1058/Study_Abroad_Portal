import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { createNotification, logAudit } from "@/lib/audit";
import { canAccessStudent } from "@/lib/permissions";
import { sendShortCourseDecisionEmail } from "@/lib/mail";

const enrollmentUpdate = z.object({
  status: z.enum(["enrolled", "rejected", "completed"]),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role === "STUDENT") return fail("Forbidden", 403);

    const body = await req.json();
    const parsed = enrollmentUpdate.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);
    const newStatus = parsed.data.status;
    const complete = newStatus === "completed";
    if (complete && user.role !== "SUPER_ADMIN") return fail("Only the portal owner can mark a course complete", 403);

    const enrollment = await prisma.shortCourseEnrollment.findUnique({
      where: { id },
      include: { student: true, shortCourse: { select: { title: true } } },
    });

    if (!enrollment) return fail("Enrollment not found", 404);
    if (!(await canAccessStudent(user, enrollment.student))) return fail("Forbidden", 403);
    const expectedStatus = complete ? "enrolled" : "pending_approval";
    if (enrollment.status !== expectedStatus) return fail(complete
      ? "Only an enrolled student can be marked complete"
      : "Only receipts awaiting approval can be reviewed", 409);

    const result = await prisma.shortCourseEnrollment.updateMany({
      where: { id, status: expectedStatus },
      data: complete ? { status: "completed" } : {
        status: newStatus,
        approvedAt: newStatus === "enrolled" ? new Date() : null,
        approvedById: newStatus === "enrolled" ? user.id : null,
      },
    });
    if (!result.count) return fail("The enrollment changed. Refresh to see its latest status.", 409);
    const updated = await prisma.shortCourseEnrollment.findUniqueOrThrow({
      where: { id }, select: { id: true, status: true, shortCourseId: true, studentId: true },
    });

    await logAudit({ actorId: user.id, action: "update", entityType: "ShortCourseEnrollment", entityId: id, after: { status: newStatus } });

    const courseTitle = enrollment.shortCourse.title;
    await Promise.allSettled([
      createNotification({
        userId: updated.studentId, type: "system", body: courseTitle,
        title: complete ? "Short course completed" : newStatus === "enrolled" ? "Classroom access approved" : "Your course receipt needs an update",
        data: { href: `/short-courses/${encodeURIComponent(updated.shortCourseId)}/${newStatus === "rejected" ? "enroll/confirmation" : "classroom"}` },
      }),
      complete ? Promise.resolve() : sendShortCourseDecisionEmail(enrollment.student.email, {
        studentName: `${enrollment.student.firstName} ${enrollment.student.lastName}`.trim(),
        courseTitle,
        courseId: updated.shortCourseId,
        approved: newStatus === "enrolled",
      }),
    ]);

    return ok({ id: updated.id, status: updated.status });
  } catch (e) {
    return serverError(e);
  }
}
