import { PortalAuthLink } from "@/components/portal-auth-link";
import { connection } from "next/server";
import { PortalAuthFrame } from "@/components/portal-auth-frame";
import { PartnerSignupForm } from "@/components/partner-signup-form";

export const metadata = { title: "Partner Signup" };

export default async function PartnerSignupPage() {
  await connection();
  return (
    <PortalAuthFrame audience="partner"
      mode="signup"
      title="Partner Signup"
      subtitle="Submit your organization’s details and verification documents to request portal access."
      footer={
        <>
          Already have an account?{" "}
          <PortalAuthLink href="/partner/login">
            Sign in
          </PortalAuthLink>
        </>
      }
    >
      <PartnerSignupForm />
    </PortalAuthFrame>
  );
}
