import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CalendarClock, FileEdit, Newspaper, Plus, Search, Settings2, Sparkles } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BlogWorkspaceNav } from "@/components/blog-workspace-nav";

export const metadata = { title: "Blog studio" };
const statuses = ["ALL", "DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const;
const labels: Record<string, string> = { DRAFT: "Draft", SCHEDULED: "Scheduled", PUBLISHED: "Published", ARCHIVED: "Archived", STUDY_GUIDE: "Study guide", SCHOLARSHIP: "Scholarship", PROGRAM: "Program", SHORT_COURSE: "Short course", NEWS: "News" };
const tones: Record<string, "slate" | "info" | "green" | "amber"> = { DRAFT: "slate", SCHEDULED: "info", PUBLISHED: "green", ARCHIVED: "slate" };

export default async function BlogStudioPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/home");
  const { q: rawQ = "", status: rawStatus = "ALL" } = await searchParams;
  const q = rawQ.trim().slice(0, 100);
  const status = statuses.includes(rawStatus as (typeof statuses)[number]) ? rawStatus : "ALL";
  const where = { ...(status !== "ALL" ? { status: status as Exclude<(typeof statuses)[number], "ALL"> } : {}), ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { slug: { contains: q, mode: "insensitive" as const } }] } : {}) };
  const [posts, grouped] = await Promise.all([
    prisma.blogPost.findMany({ where, orderBy: [{ status: "asc" }, { updatedAt: "desc" }], take: 100, select: { id: true, title: true, slug: true, category: true, status: true, featured: true, scheduledAt: true, publishedAt: true, updatedAt: true } }),
    prisma.blogPost.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const counts = Object.fromEntries(grouped.map((item) => [item.status, item._count._all]));
  const total = grouped.reduce((sum, item) => sum + item._count._all, 0);
  function href(nextStatus: string) { const params = new URLSearchParams(); if (q) params.set("q", q); if (nextStatus !== "ALL") params.set("status", nextStatus); return `/blog${params.size ? `?${params}` : ""}`; }

  return <div className="space-y-6 pb-8">
    <BlogWorkspaceNav active="/blog" />
    <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-indigo-200/70 bg-gradient-to-r from-white via-blue-50/80 to-violet-100/70 p-5 shadow-sm dark:border-indigo-900/60 dark:from-navy-900 dark:via-blue-950/40 dark:to-violet-950/40 sm:p-7">
      <div><p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 dark:text-brand-300"><Newspaper className="h-4 w-4" /> Editorial workspace</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Blog studio</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Create useful study-abroad guides, turn verified catalog details into a draft, and publish or schedule when it’s ready.</p></div>
      <div className="flex flex-wrap gap-2"><Link href="/blog/schedule" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700 dark:bg-navy-900 dark:hover:bg-navy-800"><CalendarClock className="h-4 w-4" /> Schedule calendar</Link><Link href="/blog/ai" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 text-sm font-semibold text-violet-800 hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-200"><Sparkles className="h-4 w-4" /> AI publishing planner</Link><Link href="/blog/settings" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700 dark:bg-navy-900 dark:hover:bg-navy-800"><Settings2 className="h-4 w-4" /> AI settings</Link><Link href="/blog/new" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 px-4 text-sm font-semibold text-white shadow-sm hover:brightness-110"><Plus className="h-4 w-4" /> New article</Link></div>
    </header>

    <section aria-label="Blog totals" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["All articles", total, Newspaper], ["Published", counts.PUBLISHED ?? 0, ArrowUpRight], ["Scheduled", counts.SCHEDULED ?? 0, CalendarClock], ["Drafts", counts.DRAFT ?? 0, FileEdit]].map(([label, value, Icon]) => { const IconComponent = Icon as typeof Newspaper; return <Card key={String(label)} className="border-indigo-100 bg-gradient-to-br from-white to-blue-50/70 dark:border-navy-700 dark:from-navy-900 dark:to-indigo-950/30"><CardContent className="flex items-center gap-4 p-4"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-violet-100 text-indigo-800 dark:from-blue-950 dark:to-violet-950 dark:text-indigo-200"><IconComponent className="h-5 w-5" /></span><div><p className="text-sm text-ink-muted">{String(label)}</p><p className="text-2xl font-bold">{String(value)}</p></div></CardContent></Card>; })}
    </section>

    <Card className="overflow-hidden"><CardContent className="p-0">
      <div className="border-b border-line p-4 dark:border-navy-700 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Your articles</h2><p className="mt-1 text-sm text-ink-muted">Up to 100 most recently updated posts.</p></div><form className="flex w-full max-w-sm gap-2" role="search"><label className="sr-only" htmlFor="blog-search">Search articles</label><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" /><input id="blog-search" name="q" defaultValue={q} placeholder="Search title or URL" className="h-10 w-full rounded-xl border border-line-strong bg-white pl-9 pr-3 text-sm dark:border-navy-700 dark:bg-navy-900" />{status !== "ALL" && <input type="hidden" name="status" value={status} />}</div><button className="rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white dark:bg-brand-700">Search</button></form></div>
        <nav aria-label="Filter articles by status" className="mt-4 flex gap-2 overflow-x-auto pb-1">{statuses.map((item) => <Link key={item} href={href(item)} aria-current={status === item ? "page" : undefined} className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold ${status === item ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200" : "text-ink-muted hover:bg-canvas-subtle dark:hover:bg-navy-800"}`}>{item === "ALL" ? "All" : labels[item]}{item !== "ALL" && <span className="text-xs opacity-70">{counts[item] ?? 0}</span>}</Link>)}</nav>
      </div>
      {posts.length ? <div className="divide-y divide-line dark:divide-navy-700">{posts.map((post) => <article key={post.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Badge tone={tones[post.status] ?? "slate"}>{labels[post.status]}</Badge><span className="rounded-md bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-800 dark:bg-violet-950/50 dark:text-violet-200">{labels[post.category]}</span>{post.featured && <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">Featured</span>}</div><h3 className="mt-2 truncate text-base font-bold">{post.title}</h3><p className="mt-1 break-all text-xs text-ink-muted">/{post.slug}{post.status === "SCHEDULED" && post.scheduledAt ? ` · ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(post.scheduledAt)}` : post.publishedAt ? ` · ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(post.publishedAt)}` : ""}</p></div><div className="flex shrink-0 gap-2"><Link href={`/blog/${post.id}/edit`} className="inline-flex min-h-9 items-center rounded-lg border border-line-strong px-3 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700 dark:hover:bg-navy-800">Edit</Link>{post.status === "PUBLISHED" && <a href={`https://checkmyuni.com/blog/${post.slug}`} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-300 dark:hover:bg-brand-950">View <ArrowUpRight className="h-4 w-4" /></a>}</div></article>)}</div> : <div className="px-5 py-14 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-violet-100 text-indigo-800 dark:from-blue-950 dark:to-violet-950 dark:text-indigo-200"><Newspaper className="h-5 w-5" /></span><h3 className="mt-4 text-lg font-bold">{q || status !== "ALL" ? "No articles match those filters" : "Your publishing desk is ready"}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">{q || status !== "ALL" ? "Try a different search or choose another status." : "Create your first guide, feature an available scholarship, or prepare a short-course article."}</p>{!total && <Link href="/blog/new" className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-blue-700 to-violet-700 px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Start a blog post</Link>}</div>}
    </CardContent></Card>
  </div>;
}
