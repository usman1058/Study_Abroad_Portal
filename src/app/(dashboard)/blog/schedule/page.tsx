import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { BlogSchedulePlanner } from "@/components/blog-schedule-planner";
import { BlogWorkspaceNav } from "@/components/blog-workspace-nav";

export const metadata = { title: "Blog schedule" };

export default async function BlogSchedulePage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/home");
  const [drafts, scheduled] = await Promise.all([
    prisma.blogPost.findMany({ where: { status: "DRAFT" }, orderBy: { updatedAt: "desc" }, take: 100, select: { id: true, title: true, slug: true, updatedAt: true } }),
    prisma.blogPost.findMany({ where: { status: "SCHEDULED" }, orderBy: { scheduledAt: "asc" }, take: 100, select: { id: true, title: true, slug: true, scheduledAt: true } }),
  ]);
  return <div className="mx-auto max-w-6xl space-y-6 pb-8">
    <BlogWorkspaceNav active="/blog/schedule" />
    <header className="rounded-2xl border border-indigo-200/70 bg-gradient-to-r from-white via-blue-50/80 to-violet-100/70 p-5 shadow-sm dark:border-indigo-900/60 dark:from-navy-900 dark:via-blue-950/40 dark:to-violet-950/40 sm:p-7">
      <p className="flex items-center gap-2 text-sm font-semibold text-brand-700 dark:text-brand-300"><CalendarClock className="h-4 w-4" /> Publishing calendar</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Plan your publishing calendar</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">Schedule existing drafts or create new articles from your own ideas and AI suggestions in one place. Choose dates and multiple daily publishing times using your browser’s local time zone. The current Vercel cron runs once daily at 00:15 UTC, so posts are released on the next worker run after their scheduled time rather than at the exact minute. Minute-level publishing requires a more frequent scheduler.</p>
    </header>
    <BlogSchedulePlanner drafts={drafts.map((post) => ({ ...post, updatedAt: post.updatedAt.toISOString() }))} scheduled={scheduled.map((post) => ({ ...post, scheduledAt: post.scheduledAt?.toISOString() ?? null }))} />
  </div>;
}
