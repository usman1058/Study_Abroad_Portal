import { prisma } from "@/lib/db";
import { canAccessStudent } from "@/lib/permissions";

/** Resolve only the student's direct owner, assigned counselor and admins. */
export async function getStudentSupportRecipients(studentId: string) {
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      assignedCounselorId: true,
      createdById: true,
      agencyOwnerId: true,
      role: true,
    },
  });
  if (!student) return null;

  const ids = new Set<string>();
  for (const id of [student.assignedCounselorId, student.createdById, student.agencyOwnerId]) {
    if (id) ids.add(id);
  }
  const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN", status: "active" }, select: { id: true } });
  for (const admin of admins) ids.add(admin.id);

  const candidates = await prisma.user.findMany({
    where: { id: { in: [...ids] }, status: "active", role: { not: "PLATFORM_STAFF" } },
    select: { id: true, email: true, role: true, agencyOwnerId: true },
  });
  const recipients = (await Promise.all(candidates.map(async (candidate) =>
    await canAccessStudent(candidate, student) ? { id: candidate.id, email: candidate.email } : null
  ))).filter((candidate) => candidate !== null);

  return {
    student,
    recipients,
    studentName: `${student.firstName} ${student.lastName}`.trim(),
  };
}
