import { redirect } from "next/navigation";
import { ShortlistAddRedirect } from "@/components/shortlist-add-redirect";
import { currentUser } from "@/lib/session";
import { programSelection } from "@/lib/student-entry";

export const metadata = { title: "Save program to shortlist" };

export default async function ShortlistAddPage({ searchParams }: { searchParams: Promise<{ programId?: string | string[] }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "STUDENT") redirect("/home");
  const { programId } = await searchParams;
  const selectedProgram = programSelection(programId);
  if (!selectedProgram) redirect("/programs");
  return <main className="px-4"><ShortlistAddRedirect programId={selectedProgram} /></main>;
}
