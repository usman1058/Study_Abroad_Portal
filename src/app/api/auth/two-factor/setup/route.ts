import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { twoFactorEnrollmentActor } from "@/lib/two-factor-enrollment";
import { createTotpSecret, encryptTotpSecret, totpProvisioningUri } from "@/lib/two-factor";

export async function POST() {
  try {
    const actor = await twoFactorEnrollmentActor();
    if (!actor) return NextResponse.json({ error: "A valid Super Admin enrollment session is required. Sign in again to continue." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const secret = createTotpSecret();
    const expiresAt = new Date(Date.now() + 10 * 60_000);
    await prisma.user.update({ where: { id: actor.id }, data: { twoFactorPendingSecretEncrypted: encryptTotpSecret(secret), twoFactorSetupExpiresAt: expiresAt } });
    return NextResponse.json({ secret, otpauthUri: totpProvisioningUri(secret, actor.email), expiresAt }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("[two-factor] setup failed", { name: error instanceof Error ? error.name : "unknown" });
    return NextResponse.json({ error: "Could not start two-factor setup." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
