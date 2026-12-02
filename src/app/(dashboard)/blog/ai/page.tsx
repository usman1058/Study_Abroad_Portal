import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { BlogAiPlanner } from "@/components/blog-ai-planner";
import { BlogWorkspaceNav } from "@/components/blog-workspace-nav";

export const metadata = { title: "AI publishing planner" };
export default async function BlogAiPlannerPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/home");
  return <div className="space-y-5"><div className="mx-auto max-w-5xl"><BlogWorkspaceNav active="/blog/ai" /></div><BlogAiPlanner /></div>;
}
