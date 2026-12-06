import type { Prisma, Role, User } from "@/generated/prisma/client";
import { ROLE_RANK } from "@/lib/constants";
import { prisma } from "@/lib/db";

export type Section = {
  key: string;
  label: string;
  href: string;
  icon: string;
  roles: Role[];
};

export const SECTIONS: Section[] = [
  { key: "home", label: "Home", href: "/home", icon: "home", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT", "PLATFORM_STAFF"] },
  { key: "staff-management", label: "Platform staff", href: "/staff-management", icon: "network", roles: ["SUPER_ADMIN"] },
  { key: "advertisements", label: "Advertisements", href: "/advertisements", icon: "megaphone", roles: ["SUPER_ADMIN"] },
  { key: "blog", label: "Blog", href: "/blog", icon: "newspaper", roles: ["SUPER_ADMIN"] },
  { key: "my-applications", label: "My Applications", href: "/my-applications", icon: "file", roles: ["STUDENT"] },
  { key: "apply", label: "Apply Application", href: "/apply", icon: "filePlus", roles: ["STUDENT"] },
  { key: "programs", label: "Programs", href: "/programs", icon: "globe", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] },
  { key: "universities", label: "Universities", href: "/universities", icon: "building", roles: ["SUPER_ADMIN"] },
  { key: "users", label: "Users", href: "/users", icon: "users", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY"] },
  { key: "scholarships", label: "Scholarships", href: "/scholarships", icon: "graduation", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] },
  { key: "short-courses", label: "Short Courses", href: "/short-courses", icon: "book", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] },
  { key: "search", label: "Search", href: "/search", icon: "search", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY"] },
  { key: "application", label: "Application", href: "/application", icon: "clipboard", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY"] },
  { key: "partner-commissions", label: "Partner Commissions", href: "/partner-commissions", icon: "percent", roles: ["SUPER_ADMIN", "MANAGER", "AGENCY"] },
  { key: "transaction", label: "Transaction", href: "/transaction", icon: "wallet", roles: ["SUPER_ADMIN", "MANAGER", "AGENCY"] },
  { key: "documents", label: "Documents", href: "/documents", icon: "shield", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] },
  { key: "reports", label: "Reports", href: "/reports", icon: "chart", roles: ["SUPER_ADMIN", "MANAGER", "AGENCY"] },
  { key: "visitor-form", label: "Visitor Form", href: "/visitor-form", icon: "form", roles: ["SUPER_ADMIN"] },
  { key: "my-shortlist", label: "Shortlists", href: "/my-shortlist", icon: "star", roles: ["STUDENT", "AGENCY", "COUNSELOR", "MANAGER", "SUPER_ADMIN"] },
  { key: "messages", label: "Messages", href: "/messages", icon: "message", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] },
  { key: "support", label: "Support tickets", href: "/support", icon: "message", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT", "PLATFORM_STAFF"] },
  { key: "payments", label: "Payments", href: "/payments", icon: "credit", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY"] },
  { key: "profile", label: "Profile", href: "/profile", icon: "user", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] },
  { key: "settings", label: "Settings", href: "/settings", icon: "settings", roles: ["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"] },
];

export function sectionsForRole(role: Role): Section[] {
  return SECTIONS.filter((section) => section.roles.includes(role)).map((section) =>
    role === "STUDENT" && section.key === "home" ? { ...section, href: "/student-home" } :
    role === "PLATFORM_STAFF" && section.key === "home" ? { ...section, href: "/staff-workspace" } :
    role === "STUDENT" && section.key === "my-shortlist" ? { ...section, label: "My Shortlist" } : section,
  );
}

type Actor = Pick<User, "id" | "role"> & Partial<Pick<User, "agencyOwnerId">>;

export function isAgencyOwner(role: Role) {
  return role === "AGENCY" || role === "MANAGER";
}

export function ownerForNewMember(actor: Actor) {
  return isAgencyOwner(actor.role) ? actor.id : actor.role === "COUNSELOR" ? actor.agencyOwnerId ?? null : null;
}

export function agencyConsultantScope(actor: Actor): Prisma.UserWhereInput {
  return { role: "COUNSELOR", ...(actor.role === "SUPER_ADMIN" ? {} : { agencyOwnerId: actor.id }) };
}

export function userDirectoryScope(actor: Actor): Prisma.UserWhereInput {
  if (actor.role === "SUPER_ADMIN") return { role: { not: "PLATFORM_STAFF" } };
  if (isAgencyOwner(actor.role)) return { role: { in: ["STUDENT", "COUNSELOR"] }, agencyOwnerId: actor.id };
  return studentScopeWhere(actor);
}

export function canManageUser(actor: Actor, target: Pick<User, "id" | "role">): boolean {
  if (target.role === "SUPER_ADMIN" || target.role === "PLATFORM_STAFF" || actor.role === "PLATFORM_STAFF") return false;
  if (actor.role === "SUPER_ADMIN") return true;
  if (isAgencyOwner(actor.role)) return target.role === "STUDENT" || target.role === "COUNSELOR";
  return ROLE_RANK[actor.role] > ROLE_RANK[target.role];
}

export async function canManageExistingUser(actor: Actor, target: Pick<User, "id" | "role"> & Partial<Pick<User, "createdById" | "assignedCounselorId">>): Promise<boolean> {
  if (!canManageUser(actor, target)) return false;
  if (actor.role === "SUPER_ADMIN") return true;
  if (target.role === "STUDENT") return canAccessStudent(actor, target);
  return isAgencyOwner(actor.role) && Boolean(await prisma.user.findFirst({
    where: { id: target.id, ...agencyConsultantScope(actor) },
    select: { id: true },
  }));
}

export function creatableRoles(actor: Role): Role[] {
  switch (actor) {
    case "SUPER_ADMIN": return ["AGENCY", "COUNSELOR", "STUDENT"];
    case "MANAGER":
    case "AGENCY": return ["COUNSELOR", "STUDENT"];
    case "COUNSELOR": return ["STUDENT"];
    default: return [];
  }
}

export function platformStudentScope(): Prisma.UserWhereInput {
  return { role: "STUDENT", agencyOwnerId: null, platformManaged: true };
}

export function studentScopeWhere(actor: Actor): Prisma.UserWhereInput {
  if (actor.role === "SUPER_ADMIN") return { role: "STUDENT" };
  if (actor.role === "PLATFORM_STAFF") return platformStudentScope();
  if (isAgencyOwner(actor.role)) return { role: "STUDENT", agencyOwnerId: actor.id };
  if (actor.role === "COUNSELOR") return { role: "STUDENT", assignedCounselorId: actor.id, agencyOwnerId: actor.agencyOwnerId ?? null };
  return { role: "STUDENT", id: actor.id };
}

export async function canAccessStudent(actor: Actor, student: Pick<User, "id" | "role"> & Partial<Pick<User, "createdById" | "assignedCounselorId">>): Promise<boolean> {
  if (student.role !== "STUDENT") return false;
  if (actor.role === "SUPER_ADMIN" || student.id === actor.id) return true;
  if (actor.role === "STUDENT") return false;
  return Boolean(await prisma.user.findFirst({ where: { ...studentScopeWhere(actor), id: student.id }, select: { id: true } }));
}

export const directDocumentStudentScopeWhere = studentScopeWhere;
export const canAccessStudentDocuments = canAccessStudent;

export function transactionScopeWhere(actor: Actor): Prisma.TransactionWhereInput {
  if (actor.role === "SUPER_ADMIN") return {};
  const student = studentScopeWhere(actor);
  const owner = ownerForNewMember(actor);
  return {
    AND: [
      isAgencyOwner(actor.role)
        ? { OR: [{ relatedStudent: student }, { relatedAgencyId: actor.id }, { relatedApplication: { student } }] }
        : { relatedStudent: student },
      { OR: [{ relatedStudentId: null }, { relatedStudent: student }] },
      { OR: [{ relatedApplicationId: null }, { relatedApplication: { student } }] },
      ...(actor.role === "STUDENT" ? [] : [
        { OR: [{ relatedAgencyId: null }, ...(owner ? [{ relatedAgencyId: owner }] : [])] },
      ]),
    ],
  };
}

export function workspaceContactScope(actor: Actor): Prisma.UserWhereInput {
  if (actor.role === "SUPER_ADMIN") return { id: { not: actor.id }, role: { not: "PLATFORM_STAFF" } };
  const owner = ownerForNewMember(actor);
  return {
    id: { not: actor.id },
    OR: [
      studentScopeWhere(actor),
      { role: "SUPER_ADMIN" },
      ...(owner ? [{ id: owner, role: { in: ["AGENCY", "MANAGER"] as Role[] } }, { role: "COUNSELOR" as const, agencyOwnerId: owner }] : []),
    ],
  };
}

export function isPartnerRole(role: Role): boolean {
  return role !== "STUDENT";
}
