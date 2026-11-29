import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { twoFactorEnrollmentActor } from "@/lib/two-factor-enrollment";
import { createRecoveryCodes, decryptPendingTotpSecret, hashRecoveryCodes, verifyTotp } from "@/lib/two-factor";

const schema = z.object({ code: z.string().trim().regex(/^\d{6}$/) });

export async function POST(request: NextRequest) {
  try {
    const actor = await twoFactorEnrollmentActor();
    if (!actor) return NextResponse.json({ error: "A valid Super Admin enrollment session is required. Sign in again to continue." }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Enter the six digit code from your authenticator." }, { status: 422, headers: { "Cache-Control": "no-store" } });
    const pending = await prisma.user.findUnique({ where: { id: actor.id }, select: { twoFactorPendingSecretEncrypted: true, twoFactorSetupExpiresAt: true, twoFactorEnabled: true } });
    if (!pending?.twoFactorPendingSecretEncrypted || pending.twoFactorEnabled || !pending.twoFactorSetupExpiresAt || pending.twoFactorSetupExpiresAt < new Date()) {
      return NextResponse.json({ error: "The setup code expired. Sign in again to restart setup." }, { status: 410, headers: { "Cache-Control": "no-store" } });
    }
    const secret = decryptPendingTotpSecret(pending.twoFactorPendingSecretEncrypted);
    if (!verifyTotp(secret, parsed.data.code)) return NextResponse.json({ error: "That code is invalid or expired." }, { status: 422, headers: { "Cache-Control": "no-store" } });
    const codes = createRecoveryCodes();
    const result = await prisma.user.updateMany({
      where: { id: actor.id, role: "SUPER_ADMIN", twoFactorEnabled: false, twoFactorPendingSecretEncrypted: pending.twoFactorPendingSecretEncrypted, twoFactorSetupExpiresAt: { gt: new Date() } },
      data: { twoFactorEnabled: true, twoFactorSecretEncrypted: pending.twoFactorPendingSecretEncrypted, twoFactorPendingSecretEncrypted: null, twoFactorSetupExpiresAt: null, twoFactorRecoveryCodeHashes: hashRecoveryCodes(actor.id, codes) },
    });
    if (!result.count) return NextResponse.json({ error: "Setup expired or changed. Sign in again to retry." }, { status: 409, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ recoveryCodes: codes }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("[two-factor] confirmation failed", { name: error instanceof Error ? error.name : "unknown" });
    return NextResponse.json({ error: "Could not confirm two-factor setup." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
