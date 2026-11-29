import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { credentialVersion } from "@/lib/session-version";

export async function twoFactorEnrollmentActor() {
  const session = await auth();
  const actor = session?.user;
  if (!actor?.id || actor.role !== "SUPER_ADMIN" || actor.mfaVerified || !actor.mfaEnrollmentRequired) return null;
  const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { id: true, email: true, role: true, status: true, passwordHash: true, twoFactorEnabled: true } });
  if (!user || user.role !== "SUPER_ADMIN" || user.status !== "active" || user.twoFactorEnabled) return null;
  if (!actor.credentialVersion || actor.credentialVersion !== credentialVersion(user.passwordHash)) return null;
  if (typeof actor.mfaPendingAt !== "number" || Date.now() - actor.mfaPendingAt > 10 * 60_000) return null;
  return { id: user.id, email: user.email };
}
