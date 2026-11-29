import Link from "next/link";
import { PartnerAuthShell } from "@/components/partner-auth-shell";
import { LoginForm } from "@/components/login-form";

export const metadata = { title: "Partner Login" };

type SearchParams = Promise<{ next?: string | string[]; reset?: string | string[]; mfa?: string | string[] }>;

export default async function PartnerLoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const notice = params.reset ? "Your password was updated. Sign in with the new one." : params.mfa === "setup" ? "Sign in with your Super Admin credentials to restart two-factor setup." : undefined;

  return (
    <PartnerAuthShell
      mode="login"
      title="Partner Login"
      subtitle="Sign in to your institution or partner workspace. Use an account approved by CheckMyUni."
      footer={
        <>
          No account yet?{" "}
          <Link href="/partner/signup" className="font-medium text-brand-600 hover:underline">
            Request an agency account
          </Link>
        </>
      }
    >
      <div className="mx-auto w-full max-w-md"><LoginForm nextPath={next ?? "/home"} notice={notice} /></div>
    </PartnerAuthShell>
  );
}
