import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { sendCredentialsEmail } from "@/lib/mail";
import { createPasswordResetToken } from "@/lib/password-reset";
import { portalBaseUrl } from "@/lib/portal-url";
import { normalizeStaffPermissions, STAFF_PERMISSION_KEYS } from "@/lib/staff-permissions";
import { emailField, requiredName } from "@/lib/validation";

const permissions = z.array(z.enum(STAFF_PERMISSION_KEYS)).max(STAFF_PERMISSION_KEYS.length);
const create = z.object({
  firstName: requiredName(80), lastName: requiredName(80), email: emailField(),
  role: z.enum(["PLATFORM_STAFF", "SUPER_ADMIN"]).default("PLATFORM_STAFF"),
  permissions,
});
const update = z.object({ id: z.string().min(1).max(64), permissions, status: z.enum(["active", "inactive"]) });

export async function POST(req: Request) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the platform owner can manage platform staff.", 403);
    const parsed = create.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid staff account.", 422);
    const { firstName, lastName, email, role } = parsed.data;
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return fail("An account already uses this email.", 409);
    const passwordHash = await bcrypt.hash(randomBytes(32).toString("base64url"), 12);
    const staffPermissions = role === "PLATFORM_STAFF" ? normalizeStaffPermissions(parsed.data.permissions) : [];
    const account = await prisma.user.create({
      data: { firstName, lastName, email, role, staffPermissions, passwordHash, createdById: user.id },
      select: { id: true },
    });
    await logAudit({ actorId: user.id, action: "create", entityType: role === "SUPER_ADMIN" ? "User" : "PlatformStaff", entityId: account.id, after: { role, staffPermissions } });
    const token = createPasswordResetToken({ id: account.id, passwordHash });
    const delivery = await sendCredentialsEmail(email, {
      name: `${firstName} ${lastName}`, email,
      setPasswordUrl: `${portalBaseUrl()}/reset-password#token=${encodeURIComponent(token)}`,
    });
    return ok({ id: account.id, emailSent: delivery === "sent" }, { status: 201 });
  } catch (error) { return serverError(error); }
}

export async function PATCH(req: Request) {
  try {
    const { user, error } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only the platform owner can manage platform staff.", 403);
    const parsed = update.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail("Choose valid permissions and an account status.", 422);
    const { id, status } = parsed.data;
    const staffPermissions = normalizeStaffPermissions(parsed.data.permissions);
    const result = await prisma.user.updateMany({ where: { id, role: "PLATFORM_STAFF" }, data: { staffPermissions, status } });
    if (!result.count) return fail("Staff account not found.", 404);
    await logAudit({ actorId: user.id, action: "update", entityType: "PlatformStaff", entityId: id, after: { staffPermissions, status } });
    return ok({ id });
  } catch (error) { return serverError(error); }
}
