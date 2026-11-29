import type { Role } from "@/generated/prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { credentialVersion } from "@/lib/session-version";

export type SessionUser = {
  id: string;
  role: Role;
  email: string;
  name: string;
  mustChangePassword: boolean;
  mfaVerified: boolean;
  mfaEnrollmentRequired: boolean;
};

/**
 * Current authenticated user, re-validated against the database.
 * The JWT alone is not trusted: a demoted, deleted or deactivated user must
 * lose access immediately instead of keeping their role for the token lifetime.
 */
export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, role: true, email: true, firstName: true, lastName: true, status: true, passwordHash: true, mustChangePassword: true, twoFactorEnabled: true },
  });
  if (!user || user.status !== "active") return null;
  if (!session.user.credentialVersion || session.user.credentialVersion !== credentialVersion(user.passwordHash)) return null;

  return {
    id: user.id,
    role: user.role,
    email: user.email,
    name: `${user.firstName} ${user.lastName}`,
    mustChangePassword: user.mustChangePassword,
    mfaVerified: user.role !== "SUPER_ADMIN" || (user.twoFactorEnabled && session.user.mfaVerified === true),
    mfaEnrollmentRequired: user.role === "SUPER_ADMIN" && !user.twoFactorEnabled && session.user.mfaEnrollmentRequired === true,
  };
}
