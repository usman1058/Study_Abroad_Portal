import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { BlogWorkspaceNav } from "@/components/blog-workspace-nav";
import { BlogAiPlanner } from "@/components/blog-ai-planner";

export const metadata = { title: "AI publishing planner" };
export default async function BlogAiPlannerPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/home");
  return <div className="mx-auto max-w-6xl space-y-6 pb-8">
    <BlogWorkspaceNav active="/blog/ai" />
    <header data-admin-page-heading className="portal-surface p-6">
      <h1 className="text-3xl font-bold tracking-tight">Plan articles with AI</h1>
      <p className="mt-2 text-sm text-ink-muted">Choose topics and dates, then generate drafts for review in Articles.</p>
    </header>
    <BlogAiPlanner />
  </div>;
}
