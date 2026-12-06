import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ok, fail, requireUser, serverError } from "@/lib/api";
import { creatableRoles, canManageUser, isAgencyOwner, ownerForNewMember, userDirectoryScope } from "@/lib/permissions";
import { logAudit, createNotification } from "@/lib/audit";
import { parsePaginationParams, buildPaginatedQuery, paginateResults } from "@/lib/pagination";
import { requiredName, emailField, passwordField, optionalText } from "@/lib/validation";
import { sendCredentialsEmail, sendStaffNewStudentEmail } from "@/lib/mail";
import { getStudentSupportRecipients } from "@/lib/student-notifications";
import { createPasswordResetToken } from "@/lib/password-reset";
import { portalBaseUrl } from "@/lib/portal-url";

const createSchema = z.object({
  role: z.enum(["SUPER_ADMIN", "MANAGER", "COUNSELOR", "AGENCY", "STUDENT"]),
  email: emailField(),
  password: passwordField(),
  userTitle: optionalText(10),
  firstName: requiredName(80),
  lastName: requiredName(80),
  gender: optionalText(20),
  phone: optionalText(30),
  country: optionalText(80),
  companyName: optionalText(160),
  assignedCounselorId: z.string().max(64).optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser({ staff: "students:create" });
    if (error) return error;
    if (user.role === "STUDENT") return fail("Forbidden", 403);

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid input", 422);

    const data = { ...parsed.data, role: parsed.data.role === "MANAGER" ? "AGENCY" as const : parsed.data.role };
    const allowed = user.role === "PLATFORM_STAFF" ? ["STUDENT"] : creatableRoles(user.role);
    if (!allowed.includes(data.role)) return fail("You cannot create users with this role", 403);

    const email = data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return fail("An account with this email already exists", 409);

    const actor = await prisma.user.findUnique({ where: { id: user.id } });
    if (!actor) return fail("Unauthorized", 401);

    if (user.role !== "PLATFORM_STAFF" && !(user.role === "SUPER_ADMIN" && data.role === "SUPER_ADMIN") && !canManageUser(actor, { id: "placeholder", role: data.role })) {
      return fail("You cannot create this role", 403);
    }

    let assignedCounselorId = data.assignedCounselorId || null;
    if (user.role === "PLATFORM_STAFF" && assignedCounselorId) return fail("Platform staff cannot reassign students.", 403);
    if (data.role === "STUDENT" && !assignedCounselorId) {
      if (actor.role === "COUNSELOR") {
        assignedCounselorId = actor.id;
      } else if (actor.role === "SUPER_ADMIN") {
        const admin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" }, select: { id: true }, orderBy: { createdAt: "asc" } });
        assignedCounselorId = admin?.id ?? null;
      }
    }
    if (data.assignedCounselorId) {
      if (data.role !== "STUDENT") return fail("Only students can have an assigned counselor", 422);
      const counselor = await prisma.user.findUnique({ where: { id: data.assignedCounselorId }, select: { id: true, role: true, agencyOwnerId: true, status: true } });
      if (!counselor || counselor.role !== "COUNSELOR" || counselor.status !== "active") return fail("Invalid counselor", 422);
      if (actor.role === "COUNSELOR" && counselor.id !== actor.id) return fail("Counselors may only assign students to themselves", 403);
      // An agency may only assign a student to one of its own application officers.
      if (counselor.agencyOwnerId !== ownerForNewMember(actor)) return fail("Choose a consultant from the same workspace", 403);
    }

    const passwordHash = await bcrypt.hash(data.password, 12);
    const created = await prisma.user.create({
      data: {
        role: data.role,
        email,
        passwordHash,
        userTitle: data.userTitle || null,
        firstName: data.firstName,
        lastName: data.lastName,
        gender: data.gender || null,
        phone: data.phone || null,
        country: data.country || null,
        companyName: data.companyName || null,
        assignedCounselorId: assignedCounselorId || null,
        createdById: actor.id,
        agencyOwnerId: ownerForNewMember(actor),
        platformManaged: data.role === "STUDENT" && ownerForNewMember(actor) === null,

        status: "active",
      },
      select: { id: true, email: true, role: true },
    });

    if (created.role === "STUDENT") {
      const support = await getStudentSupportRecipients(created.id);
      if (support) {
        await Promise.all(support.recipients.map(async (recipient) => {
          await createNotification({
            userId: recipient.id,
            type: "student",
            title: "New student account created",
            body: `${support.studentName} was added by ${actor.firstName} ${actor.lastName}.`,
            data: { studentId: created.id },
          });
          return sendStaffNewStudentEmail(recipient.email, {
            studentName: support.studentName,
            studentEmail: created.email,
            studentId: created.id,
          });
        }));
      }
    }
    await logAudit({
      actorId: actor.id,
      action: "create",
      entityType: "User",
      entityId: created.id,
      after: { role: created.role, email: created.email },
    });

    // Never email a password; give the user a short-lived, single-use link to set one.
    const name = `${data.firstName} ${data.lastName}`.trim();
    const setPasswordToken = createPasswordResetToken({ id: created.id, passwordHash });
    const setPasswordUrl = `${portalBaseUrl()}/reset-password#token=${encodeURIComponent(setPasswordToken)}`;
    await sendCredentialsEmail(created.email, { name, email: created.email, setPasswordUrl, student: created.role === "STUDENT" });

    return ok({ id: created.id }, { status: 201 });
  } catch (e) {
    return serverError(e);
  }
}

export async function GET(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role === "STUDENT") return fail("Forbidden", 403);

    const { cursor, limit } = parsePaginationParams(req, 50, 100);

    const where = userDirectoryScope(user);

    const baseQuery = {
      where,
      orderBy: { createdAt: "desc" as const },
      select: {
        id: true,
        role: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        country: true,
        status: true,
        createdAt: true,
      },
    };

    const query = buildPaginatedQuery(baseQuery, { cursor, limit });
    const users = await prisma.user.findMany(query);

    const { data, nextCursor, hasMore } = paginateResults(users, limit);

    return ok({ data, nextCursor, hasMore });
  } catch (e) {
    return serverError(e);
  }
}
