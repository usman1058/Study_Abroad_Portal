import { prisma } from "@/lib/db";

export type StudentSupportContact = {
  id: string;
  firstName: string;
  lastName: string;
  role: "COUNSELOR" | "SUPER_ADMIN" | "AGENCY" | "MANAGER";
  label: "Consultant" | "Admin" | "Agency Owner";
};

export async function getPlatformChatAdmin() {
  return prisma.user.findFirst({
    where: { role: "SUPER_ADMIN", status: "active" },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, firstName: true, lastName: true, role: true, email: true },
  });
}

export async function getStudentSupportContacts(studentId: string): Promise<StudentSupportContact[]> {
  const student = await prisma.user.findUnique({
    where: { id: studentId },
    select: { assignedCounselorId: true, agencyOwnerId: true, agencyOwner: {
      select: { id: true, firstName: true, lastName: true, role: true, status: true },
    } },
  });
  if (!student) return [];

  const assigned = student.assignedCounselorId
    ? await prisma.user.findUnique({
        where: { id: student.assignedCounselorId },
        select: { id: true, firstName: true, lastName: true, role: true, status: true, agencyOwnerId: true },
      })
    : null;

  const contacts: StudentSupportContact[] = [];
  if (assigned?.role === "COUNSELOR" && assigned.status === "active" && assigned.agencyOwnerId === student.agencyOwnerId) {
    contacts.push({ ...assigned, role: "COUNSELOR", label: "Consultant" });
  }
  const owner = student.agencyOwner;
  if (owner?.status === "active" && (owner.role === "AGENCY" || owner.role === "MANAGER")) {
    contacts.push({ id: owner.id, firstName: owner.firstName, lastName: owner.lastName, role: owner.role, label: "Agency Owner" });
  }

  const admin =
    assigned?.role === "SUPER_ADMIN" && assigned.status === "active"
      ? assigned
      : await getPlatformChatAdmin();

  if (admin && !contacts.some((contact) => contact.id === admin.id)) {
    contacts.push({ id: admin.id, firstName: admin.firstName, lastName: admin.lastName, role: "SUPER_ADMIN", label: "Admin" });
  }

  return contacts;
}
