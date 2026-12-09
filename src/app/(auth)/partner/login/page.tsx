import { PortalAuthLink } from "@/components/portal-auth-link";
import { PortalAuthFrame } from "@/components/portal-auth-frame";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Partner Login" };

type SearchParams = Promise<{ next?: string | string[]; reset?: string | string[]; mfa?: string | string[] }>;

export default async function PartnerLoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const notice = params.reset ? "Your password was updated. Sign in with the new one." : params.mfa === "setup" ? "Sign in with your Super Admin credentials to restart two-factor setup." : undefined;

  return (
    <PortalAuthFrame audience="partner"
      mode="login"
      title="Partner Login"
      subtitle="Sign in to your institution or partner workspace. Use an account approved by CheckMyUni."
      footer={
        <>
          No account yet?{" "}
          <PortalAuthLink href="/partner/signup">
            Request a partner account
          </PortalAuthLink>
        </>
      }
    >
      <LoginForm audience="partner" nextPath={next ?? "/home"} notice={notice} />
    </PortalAuthFrame>
  );
}
