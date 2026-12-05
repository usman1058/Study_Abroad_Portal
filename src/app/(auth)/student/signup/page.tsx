import { PortalAuthLink } from "@/components/portal-auth-link";
import { connection } from "next/server";
import { PortalAuthFrame } from "@/components/portal-auth-frame";
import { SignupForm } from "@/components/signup-form";
import { programSelection, studentLoginPath } from "@/lib/student-entry";
import { ApplicationEntryContext } from "@/components/application-entry-context";

export const metadata = { title: "Student Signup" };

export default async function StudentSignupPage({ searchParams }: { searchParams: Promise<{ programId?: string | string[] }> }) {
  await connection();
  const params = await searchParams;
  const programId = programSelection(params.programId);
  return (
    <PortalAuthFrame audience="student" mode="signup"
      title="Student Signup"
      subtitle="Create an account to explore programs and track your applications."
      footer={
        <>
          Already registered?{" "}
          <PortalAuthLink href={studentLoginPath(programId)}>
            Sign in
          </PortalAuthLink>
        </>
      }
    >
      <ApplicationEntryContext programId={programId} />
      <SignupForm initialProgramId={programId} />
    </PortalAuthFrame>
  );
}
