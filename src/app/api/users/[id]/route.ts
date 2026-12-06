import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { canAccessStudent, canManageExistingUser, creatableRoles, isAgencyOwner } from "@/lib/permissions";
import { logAudit, createNotification } from "@/lib/audit";
import { sendOnboardingEmail } from "@/lib/mail";

type Params = { params: Promise<{ id: string }> };

const statusSchema = z.object({
  status: z.enum(["active", "inactive"]).optional(),
  role: z.enum(["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"]).optional(),
  agencyOwnerId: z.string().min(1).max(64).nullable().optional(),
  assignedCounselorId: z.string().min(1).max(64).nullable().optional(),
});

function accountRoleLabel(role: string): string {
  if (role === "STUDENT") return "student";
  if (role === "AGENCY") return "partner agency";
  return "team";
}

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser({ staff: "students:update" });
    if (error) return error;

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return fail("User not found", 404);
    // Agencies manage their own staff and students; the ownership check below
    // keeps that limited to accounts they created.
    const staff = user.role === "PLATFORM_STAFF";
    if (!staff && !isAgencyOwner(user.role) && user.role !== "SUPER_ADMIN") return fail("Forbidden", 403);
    if (!(await (staff ? canAccessStudent(user, target) : canManageExistingUser(user, target)))) return fail("Forbidden", 403);

    const body = await req.json();
    const parsed = statusSchema.safeParse(body);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid status", 422);
    }

    const newOwner = parsed.data.agencyOwnerId;
    const counselor = parsed.data.assignedCounselorId;
    const newRole = parsed.data.role === "MANAGER" ? "AGENCY" : parsed.data.role;
    if (!parsed.data.status && !newRole && newOwner === undefined && counselor === undefined) return fail("No changes supplied", 422);
    // A manager may edit users, but may never grant a role they could not create
    // (this is what let a MANAGER promote a STUDENT to MANAGER).
    if (newRole && (user.role !== "SUPER_ADMIN" || !creatableRoles(user.role).includes(newRole))) {
      return fail("You cannot assign that role", 403);
    }
    if (newRole && newRole !== target.role) {
      if (target.agencyOwnerId || isAgencyOwner(target.role)) return fail("Use the agency ownership controls for this account.", 409);
      const related = await prisma.user.count({ where: { OR: [{ agencyOwnerId: id }, { assignedCounselorId: id }] } });
      const records = await prisma.application.count({ where: { studentId: id } });
      const documents = await prisma.document.count({ where: { ownerId: id } });
      if (related || records || documents) return fail("An account with linked students or records cannot change roles.", 409);
    }
    if (newOwner !== undefined) {
      if (user.role !== "SUPER_ADMIN" || newRole || !["STUDENT", "COUNSELOR"].includes(target.role)) return fail("Only the platform owner can change an agency assignment.", 403);
      if (newOwner && !await prisma.user.findFirst({ where: { id: newOwner, role: { in: ["AGENCY", "MANAGER"] }, status: "active" }, select: { id: true } })) return fail("Choose an active agency owner.", 422);
      if (target.role === "COUNSELOR" && newOwner !== target.agencyOwnerId && await prisma.user.count({ where: { assignedCounselorId: id } })) return fail("Reassign this consultant’s students before transferring the account.", 409);
    }
    if (counselor !== undefined) {
      if (staff || target.role !== "STUDENT" || newOwner !== undefined || newRole) return fail("This counselor assignment is not allowed.", 403);
      if (counselor && !await prisma.user.findFirst({
        where: { id: counselor, role: "COUNSELOR", status: "active", agencyOwnerId: target.agencyOwnerId },
        select: { id: true },
      })) return fail("Choose an active consultant in the student’s workspace.", 422);
    }

    const activating = target.status !== "active" && parsed.data.status === "active";
    if (activating && isAgencyOwner(target.role)) {
      if (user.role !== "SUPER_ADMIN") return fail("Only the platform owner can approve agency accounts.", 403);
      const partnerDocuments = await prisma.partnerDocument.findMany({
        where: { agencyId: target.id },
        select: { type: true, status: true },
      });
      if (!partnerDocuments.some((document) => document.type === "BUSINESS_REGISTRATION")) {
        return fail("The partner must upload a business registration document before approval", 422);
      }
      if (partnerDocuments.some((document) => document.status !== "VERIFIED")) {
        return fail("Verify all submitted partner documents before approving portal access", 422);
      }
    }

    const updated = await prisma.user.update({
      where: { id, role: target.role, agencyOwnerId: target.agencyOwnerId },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(newRole ? { role: newRole } : {}),
        ...(newOwner !== undefined ? { agencyOwnerId: newOwner, platformManaged: target.role === "STUDENT" && newOwner === null } : {}),
        ...(newOwner !== undefined && newOwner !== target.agencyOwnerId && target.role === "STUDENT" ? { assignedCounselorId: null } : {}),
        ...(counselor !== undefined ? { assignedCounselorId: counselor } : {}),
      },
      select: { id: true, email: true, status: true, role: true },
    });

    await logAudit({
      actorId: user.id,
      action: "update",
      entityType: "User",
      entityId: id,
      before: { status: target.status, role: target.role, agencyOwnerId: target.agencyOwnerId },
      after: { status: updated.status, role: updated.role, agencyOwnerId: newOwner === undefined ? target.agencyOwnerId : newOwner, ...(counselor !== undefined ? { assignedCounselorId: counselor } : {}) },
    });

    if (activating && updated.role === "AGENCY") {
      const name = `${target.firstName} ${target.lastName}`.trim();
      const roleLabel = accountRoleLabel(updated.role);
      await createNotification({
        userId: target.id,
        type: "account_approved",
        title: "Account approved",
        body: `Your ${roleLabel} account has been approved. You can now sign in.`,
      });
      // Applicants choose their password during signup. Approval changes only
      // account status and must never replace that password with a temporary one.
      await sendOnboardingEmail(target.email, { name, roleLabel });
    }

    return ok(updated);
  } catch (e) {
    return serverError(e);
  }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const { error, user } = await requireUser({ staff: "students:delete" });
    if (error) return error;

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return fail("User not found", 404);
    if (target.role === "SUPER_ADMIN") return fail("Cannot delete super admin", 403);
    if (!(await (user.role === "PLATFORM_STAFF" ? canAccessStudent(user, target) : canManageExistingUser(user, target)))) return fail("Forbidden", 403);
    if (isAgencyOwner(target.role) && await prisma.user.count({ where: { agencyOwnerId: id } })) return fail("Transfer this agency’s accounts before deleting its owner.", 409);

    await prisma.user.delete({ where: { id } });
    await logAudit({ actorId: user.id, action: "delete", entityType: "User", entityId: id, before: { email: target.email, role: target.role } });
    return ok({ id });
  } catch (e) {
    return serverError(e);
  }
}
