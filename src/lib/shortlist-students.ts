import { prisma } from "@/lib/db";
import { studentScopeWhere } from "@/lib/permissions";
import type { Role } from "@/generated/prisma/client";

export async function shortlistStudents(user: { id: string; role: Role }) {
  if (user.role === "STUDENT") return [];
  const students = await prisma.user.findMany({ where: studentScopeWhere(user), orderBy: [{ firstName: "asc" }, { lastName: "asc" }], select: { id: true, firstName: true, lastName: true, email: true } });
  return students.map(({ id, firstName, lastName, email }) => ({ id, label: firstName + " " + lastName + " · " + email }));
}
