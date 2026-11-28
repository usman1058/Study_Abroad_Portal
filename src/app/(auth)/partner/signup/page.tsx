import Link from "next/link";
import { connection } from "next/server";
import { PartnerAuthShell } from "@/components/partner-auth-shell";
import { PartnerSignupForm } from "@/components/partner-signup-form";

export const metadata = { title: "Partner Signup" };

export default async function PartnerSignupPage() {
  await connection();
  return (
    <PartnerAuthShell
      mode="signup"
      title="Partner Signup"
      subtitle="Register the partner institute and submit the required verification documents. We only create the pending account after the complete application is received."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/partner/login" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <PartnerSignupForm />
    </PartnerAuthShell>
  );
}
