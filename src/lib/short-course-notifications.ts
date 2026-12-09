import type { Prisma } from "@/generated/prisma/client";
import { sendShortCourseStaffEmail } from "@/lib/mail";

type CourseActivity = {
  studentId: string;
  studentName: string;
  studentEmail: string;
  courseTitle: string;
  courseId: string;
  enrollmentId: string;
  event: "pending_payment" | "enrolled" | "receipt";
};

export async function recordShortCourseActivity(tx: Prisma.TransactionClient, activity: CourseActivity) {
  const { studentId, studentName, courseId, courseTitle, enrollmentId, event } = activity;
  const student = await tx.user.findUniqueOrThrow({ where: { id: studentId }, select: { agencyOwnerId: true, assignedCounselorId: true } });
  const reviewers: Prisma.UserWhereInput[] = [{ role: "SUPER_ADMIN" }];
  if (student.agencyOwnerId) reviewers.push({ id: student.agencyOwnerId, role: { in: ["AGENCY", "MANAGER"] } });
  if (student.assignedCounselorId) reviewers.push({ id: student.assignedCounselorId, role: "COUNSELOR", agencyOwnerId: student.agencyOwnerId });
  const staff = await tx.user.findMany({
    where: { status: "active", OR: reviewers },
    select: { id: true, email: true },
  });
  const base = `/short-courses/${encodeURIComponent(courseId)}`;
  const receipt = event === "receipt";
  const studentTitle = receipt ? "Course receipt received" : event === "enrolled" ? "Short course enrollment confirmed" : "Short course enrollment received";
  const staffHref = receipt ? `/short-courses/reviews?${new URLSearchParams({ course: courseId, enrollment: enrollmentId })}` : base;
  await tx.notification.createMany({ data: [
    { userId: studentId, type: "system", title: studentTitle, body: courseTitle, data: { enrollmentId, href: `${base}/${event === "enrolled" ? "classroom" : "enroll/confirmation"}` } },
    ...staff.map(({ id }) => ({ userId: id, type: "system", title: receipt ? "Short-course receipt needs review" : "New short-course enrollment", body: `${studentName} · ${courseTitle}`, data: { studentId, enrollmentId, href: staffHref } })),
  ] });
  return staff;
}

export async function emailShortCourseStaff(staff: { email: string }[], activity: CourseActivity) {
  await Promise.allSettled(staff.map(({ email }) => sendShortCourseStaffEmail(email, { ...activity, receiptUploaded: activity.event === "receipt" })));
}
