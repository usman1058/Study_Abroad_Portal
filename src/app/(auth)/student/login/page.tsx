import { PortalAuthLink } from "@/components/portal-auth-link";
import { PortalAuthFrame } from "@/components/portal-auth-frame";
import { LoginForm } from "@/components/login-form";
import { programSelection } from "@/lib/student-entry";
import { ApplicationEntryContext } from "@/components/application-entry-context";

export const metadata = { title: "Student Login" };

type SearchParams = Promise<{ next?: string | string[]; reset?: string | string[] }>;

export default async function StudentLoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  let selectedProgramId: string | undefined;
  if (next?.startsWith("/apply?")) {
    const selections = new URLSearchParams(next.slice(next.indexOf("?") + 1)).getAll("programId");
    selectedProgramId = programSelection(selections.length === 1 ? selections[0] : undefined);
  }
  const signupHref = selectedProgramId ? `/student/signup?programId=${encodeURIComponent(selectedProgramId)}` : "/student/signup";
  const notice = params.reset ? "Your password was updated. Sign in with the new one." : undefined;

  return (
    <PortalAuthFrame audience="student" mode="login"
      title="Student Login"
      subtitle="Sign in to track your applications, shortlist and documents."
      footer={
        <>
          New here?{" "}
          <PortalAuthLink href={signupHref}>
            Create a free account
          </PortalAuthLink>
        </>
      }
    >
      <ApplicationEntryContext programId={selectedProgramId} />
      <LoginForm audience="student" nextPath={next ?? "/student-home"} notice={notice} showWorkspaceLoading />
    </PortalAuthFrame>
  );
}
