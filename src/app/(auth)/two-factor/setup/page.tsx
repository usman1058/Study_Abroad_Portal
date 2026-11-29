import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { TwoFactorSetup } from "@/components/two-factor-setup";

export const metadata = { title: "Secure Super Admin account | CheckMyUni" };

export default async function TwoFactorSetupPage() {
  const actor = await currentUser();
  if (!actor) redirect("/partner/login");
  if (actor.role !== "SUPER_ADMIN") redirect("/home");
  if (actor.mfaVerified) redirect("/home");
  const enabled = await prisma.user.findUnique({ where: { id: actor.id }, select: { twoFactorEnabled: true } });
  return <main className="mx-auto flex min-h-screen max-w-2xl items-center px-4 py-12"><TwoFactorSetup alreadyEnabled={Boolean(enabled?.twoFactorEnabled)} enrollmentAllowed={actor.mfaEnrollmentRequired} /></main>;
}
