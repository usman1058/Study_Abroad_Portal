import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  GraduationCap,
  LifeBuoy,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  Users,
  WalletCards,
} from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { studentScopeWhere, isAgencyOwner } from "@/lib/permissions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { APPLICATION_STAGES, ROLE_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ApplicationStage } from "@/generated/prisma/client";
import { DashboardAdRail } from "@/components/dashboard-ad-rail";
import { StaffDashboard } from "@/components/staff-dashboard";
import { CASE_QUEUES, ACTIVE_APPLICATION_STAGES, caseQueueFilter, getCaseQueue } from "@/lib/admissions-work";
import { consultantWorkload } from "@/lib/staff-workload";

export const metadata = { title: "Home" };

const INACTIVE_STAGES: ApplicationStage[] = ["DRAFT", "ENROLLED", "REJECTED", "WITHDRAWN"];

export default async function HomePage({ searchParams }: { searchParams: Promise<{ queue?: string; team?: string }> }) {
  const user = await currentUser();
  if (!user || user.role === "STUDENT") redirect("/");

  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const trendMonths = Array.from({ length: 6 }, (_, index) => {
    const start = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return { start, end: new Date(now.getFullYear(), now.getMonth() - (4 - index), 1), label: start.toLocaleString("en", { month: "short" }) };
  });
  const studentScope = studentScopeWhere(user);
  const admin = user.role === "SUPER_ADMIN";
  const redesignedStaff = isAgencyOwner(user.role) || user.role === "COUNSELOR";
  const canManageUsers = user.role === "SUPER_ADMIN" || isAgencyOwner(user.role);
  const canSeeReports = user.role === "SUPER_ADMIN" || isAgencyOwner(user.role);

  const [leadsThisWeek, appsInProgress, pendingDocs, visaApps, recentApps, unreadNotifs, totalStudents, activePrograms, courseEnrollments, revenueByCurrencyRows, advertisements, stageStats] = await Promise.all([
    prisma.user.count({ where: { ...studentScope, createdAt: { gte: weekAgo } } }),
    prisma.application.count({ where: { stage: { notIn: INACTIVE_STAGES }, student: studentScope } }),
    prisma.document.count({ where: { status: "PENDING", owner: { role: "STUDENT", ...studentScope } } }),
    prisma.application.count({ where: { stage: "VISA", student: studentScope } }),
    prisma.application.findMany({
      where: { student: studentScope }, take: 6, orderBy: { updatedAt: "desc" },
      include: { student: { select: { id: true, firstName: true, lastName: true } }, program: { select: { name: true, university: { select: { name: true } } } } },
    }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    admin || redesignedStaff ? prisma.user.count({ where: studentScope }) : 0,
    admin ? prisma.program.count({ where: { university: { isActive: true } } }) : 0,
    admin ? prisma.shortCourseEnrollment.count({ where: { status: { in: ["enrolled", "completed"] } } }) : 0,
    admin ? prisma.transaction.groupBy({ by: ["currency"], where: { type: "SERVICE_FEE" }, _sum: { amount: true }, orderBy: { currency: "asc" } }) : [],
    prisma.dashboardAdvertisement.findMany({
      where: user.role === "SUPER_ADMIN" ? {} : { active: true, AND: [{ OR: [{ targetRoles: { isEmpty: true } }, { targetRoles: { has: user.role } }] }, { OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }] },
      select: { id: true, title: true, body: true, imageUrl: true, linkUrl: true, ctaLabel: true, active: true, targetRoles: true, sortOrder: true, startsAt: true, endsAt: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.application.groupBy({ by: ["stage"], where: { student: studentScope }, _count: { _all: true } }),
  ]);

  const trendCounts = await Promise.all(trendMonths.map((month) => prisma.application.count({ where: { student: studentScope, createdAt: { gte: month.start, lt: month.end } } })));
  const revenueSummary = revenueByCurrencyRows.map((row) => formatCurrency(Number(row._sum.amount ?? 0), row.currency)).join(" · ") || "None recorded";
  const stageCount = new Map(stageStats.map((item) => [item.stage, item._count._all]));
  const pipeline = ["DRAFT", "SUBMITTED", "UNDER_REVIEW", "OFFER", "VISA", "ENROLLED"] as ApplicationStage[];
  const pipelineMax = Math.max(1, ...pipeline.map((stage) => stageCount.get(stage) ?? 0));
  const trend = trendMonths.map((month, index) => ({ label: month.label, value: trendCounts[index] }));

  const quickActions = [
    { href: "/application", label: "Review applications", detail: "Pipeline and decisions", icon: ClipboardList },
    { href: "/documents", label: "Verify documents", detail: `${pendingDocs} pending review`, icon: ShieldCheck },
    { href: "/messages", label: "Open messages", detail: "Student and partner conversations", icon: MessageSquare },
    ...(canManageUsers ? [{ href: "/users", label: "Manage students", detail: "Accounts and assignments", icon: Users }] : []),
    ...(canSeeReports ? [{ href: "/reports", label: "Open reports", detail: "Export and performance", icon: BarChart3 }] : []),
    { href: "/short-courses", label: "Short courses", detail: "Course catalog", icon: BookOpen },
  ];

  const showUpdatesPanel = advertisements.length > 0;

  const recentActivity = recentApps.length === 0 ? <EmptyState text="Applications will appear here as soon as students start applying." href="/application" label="Open applications" /> : (
    <ul className="divide-y divide-line dark:divide-navy-700">{recentApps.map((application) => (
      <li key={application.id}>
        <Link className="flex min-w-0 flex-wrap items-center gap-2 rounded-lg p-3 hover:bg-canvas-subtle sm:gap-3" href={`/application/${application.id}`}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200"><GraduationCap aria-hidden="true" className="size-4" /></span>
          <div className="min-w-0 flex-1 basis-28"><p className="text-sm font-semibold">{application.student.firstName} {application.student.lastName}</p><p className="text-xs text-ink-muted">{application.program.name} · {application.program.university.name}</p></div>
          <div className="min-w-0 sm:ml-auto sm:text-right"><Badge tone={application.stage === "REJECTED" ? "red" : application.stage === "OFFER" || application.stage === "ENROLLED" ? "green" : "brand"}>{APPLICATION_STAGES.find(({ value }) => value === application.stage)?.label ?? application.stage}</Badge><p className="mt-1 text-xs text-ink-muted"><time dateTime={application.updatedAt.toISOString()}>{formatDate(application.updatedAt)}</time></p></div>
        </Link>
      </li>
    ))}</ul>
  );

  if (isAgencyOwner(user.role) || user.role === "COUNSELOR") {
    const { queue, team } = await searchParams;
    const manager = isAgencyOwner(user.role);
    const selectedQueue = getCaseQueue(queue) ?? CASE_QUEUES[0];
    const [reviewQueue, consultants, queueCounts, unassigned] = await Promise.all([
      prisma.application.findMany({
        where: { student: studentScope, ...caseQueueFilter(selectedQueue.key, now) },
        orderBy: selectedQueue.key === "new"
          ? [{ submittedAt: "asc" }, { createdAt: "asc" }, { id: "asc" }]
          : [{ updatedAt: "asc" }, { id: "asc" }],
        take: 6,
        select: {
          id: true, stage: true, submittedAt: true, createdAt: true, updatedAt: true,
          student: { select: { id: true, firstName: true, lastName: true } },
          program: { select: { name: true } },
          _count: { select: { documents: { where: { status: "REJECTED" } } } },
        },
      }),
      manager ? consultantWorkload(now, user.id) : [],
      Promise.all(CASE_QUEUES.map(async ({ key }) => [key, await prisma.application.count({
        where: { student: studentScope, ...caseQueueFilter(key, now) },
      })] as const)),
      manager ? prisma.application.count({ where: {
        student: { ...studentScope, assignedCounselorId: null },
        stage: { in: [...ACTIVE_APPLICATION_STAGES] },
      } }) : 0,
    ]);
    return <StaffDashboard
      role={manager ? "AGENCY" : "COUNSELOR"}
      studentCount={totalStudents}
      newStudents={leadsThisWeek}
      activeApplications={appsInProgress}
      pendingDocuments={pendingDocs}
      stageCounts={stageCount}
      reviewQueue={reviewQueue}
      consultants={consultants}
      teamFilter={team === "follow-up" || team === "active" ? team : "all"}
      queue={selectedQueue}
      queueCounts={new Map(queueCounts)}
      unassigned={unassigned}
      recentActivity={recentActivity}
      trend={<TrendChart points={trend} />}
      announcements={showUpdatesPanel && <DashboardAdRail id="dashboard-advertisements" ads={advertisements} variant="hero" />}
    />;
  }

  if (admin) return (
    <div className="admin-home space-y-6 sm:space-y-8">
      <header className="admin-home-hero">
        <div>
          <p className="admin-home-kicker">Admin workspace</p>
          <h1>Admissions overview</h1>
          <p className="admin-home-subtitle">Review incoming applications, check outstanding work, and manage the catalog from one place.</p>
          <Link href="/application" className="admin-hero-action">Open applications <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <div className="admin-home-date"><CalendarDays aria-hidden="true" className="size-5" /><time dateTime={now.toISOString().slice(0, 10)}>{formatDate(now, { dateStyle: "long" })}</time></div>
      </header>

      <nav className="admin-section-nav" aria-label="Jump to dashboard sections">
        <a href="#dashboard-metrics-heading">Key metrics</a><a href="#admin-support-tickets">Support tickets</a><a href="#attention-heading">Needs attention</a><a href="#pipeline-heading">Application stages</a><a href="#admin-tools">Workspace tools</a>
      </nav>

      <section aria-labelledby="dashboard-metrics-heading" className="space-y-3">
        <h2 id="dashboard-metrics-heading" tabIndex={-1} className="text-xl font-semibold">Key metrics</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <MetricCard label="Applications in progress" value={appsInProgress} hint="Submitted and awaiting a final outcome" icon={ClipboardList} tone="brand" href="/application" />
          <MetricCard label="Pending documents" value={pendingDocs} hint="Awaiting verification" icon={FileCheck2} tone="amber" href="/documents?docs=pending" />
          <MetricCard label="New student accounts" value={leadsThisWeek} hint="Created in the last 7 days" icon={Users} tone="brand" href="/users" />
          <MetricCard label="Visa-stage cases" value={visaApps} hint="Applications at the visa stage" icon={GraduationCap} tone="brand" href="/application?stage=VISA" />
        </div>
      </section>

      <AdminSupportQueue />

      <div className="admin-dashboard-grid">
        <Card>
          <CardHeader><h2 className="text-lg font-semibold">Application activity</h2><CardDescription>New applications by month</CardDescription></CardHeader>
          <CardContent><TrendChart points={trend} /></CardContent>
        </Card>
        <Card>
          <CardHeader><h2 id="attention-heading" tabIndex={-1} className="text-lg font-semibold">Needs attention</h2></CardHeader>
          <CardContent className="grid gap-1.5">
            <Link href="/documents?docs=pending" className="admin-queue-link"><FileCheck2 aria-hidden="true" className="size-4" /><span>Documents to verify</span><strong>{pendingDocs}</strong></Link>
            <Link href="/application?stage=VISA" className="admin-queue-link"><GraduationCap aria-hidden="true" className="size-4" /><span>Visa-stage cases</span><strong>{visaApps}</strong></Link>
            <Link href="/messages" className="admin-queue-link"><MessageSquare aria-hidden="true" className="size-4" /><span>Open messages</span><ArrowRight aria-hidden="true" className="size-4" /></Link>
            <p className="mt-2 text-sm text-ink-muted">{unreadNotifs === 0 ? "No unread notifications." : `${unreadNotifs} unread notification${unreadNotifs === 1 ? "" : "s"}. Open the bell in the top bar to review.`}</p>
          </CardContent>
        </Card>
      </div>

      <div className="admin-dashboard-grid">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader><h2 className="text-lg font-semibold">Recent application activity</h2><CardDescription>Latest updates across student cases</CardDescription></CardHeader>
            <CardContent>{recentActivity}</CardContent>
          </Card>
          <Card>
            <CardHeader><h2 id="admin-tools" tabIndex={-1} className="text-lg font-semibold">Workspace tools</h2></CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">{quickActions.map(({href,label,detail,icon:Icon}) => (
              <Link key={href} href={href} className="admin-tool-link"><Icon aria-hidden="true" className="size-4 shrink-0" /><span><strong>{label}</strong><span className="block text-xs text-ink-muted">{detail}</span></span><ArrowUpRight aria-hidden="true" className="ml-auto size-4 shrink-0" /></Link>
            ))}</CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader><h2 id="pipeline-heading" tabIndex={-1} className="text-lg font-semibold">Application stages</h2></CardHeader>
          <CardContent><ul className="space-y-1">{APPLICATION_STAGES.map(({label,value}) => (
            <li key={value}><Link href={`/application?stage=${value}`} className="admin-stage-link"><span>{label}</span><strong>{stageCount.get(value) ?? 0}</strong></Link></li>
          ))}</ul></CardContent>
        </Card>
      </div>

      <div className="admin-dashboard-grid">
        <section aria-labelledby="admin-metrics-heading" className="space-y-3">
          <h2 id="admin-metrics-heading" className="text-xl font-semibold">Administration snapshot</h2>
          <div className="grid grid-cols-2 gap-3">
            <MetricCard label="Total students" value={totalStudents} hint="All student accounts" icon={Users} tone="brand" href="/users" />
            <MetricCard label="Published catalog programs" value={activePrograms} hint="Programs at active institutions" icon={GraduationCap} tone="brand" href="/programs" />
            <MetricCard label="Course enrollments" value={courseEnrollments} hint="Enrolled or completed" icon={BookOpen} tone="brand" href="/short-courses" />
            <MetricCard label="Recorded service fees" value={revenueSummary} hint="Service-fee transactions, by currency" icon={WalletCards} tone="amber" href="/transaction" />
          </div>
        </section>
        <DashboardAdRail id="dashboard-advertisements" ads={advertisements} canManage variant="hero" />
      </div>
    </div>
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5 dark:border-navy-700">
        <div>
          <p className="text-sm text-ink-muted">{ROLE_LABELS[user.role]} workspace</p>
          <h1 className="mt-1">Admissions overview</h1>
        </div>
        <Link href="/application" className="portal-primary">Open applications <ArrowRight aria-hidden className="h-4 w-4" /></Link>
      </header>

      <section aria-labelledby="needs-attention" className="rounded-xl border border-line bg-white p-5 dark:border-navy-700 dark:bg-navy-900">
        <h2 id="needs-attention" className="text-xl font-semibold">Needs attention</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          <li><Link className="portal-secondary w-full justify-between" href="/documents">Documents to review <strong>{pendingDocs}</strong></Link></li>
          <li><Link className="portal-secondary w-full justify-between" href="/application">Visa-stage cases <strong>{visaApps}</strong></Link></li>
          <li><Link className="portal-secondary w-full justify-between" href="/messages">Messages <ArrowRight aria-hidden className="h-4 w-4" /></Link></li>
        </ul>
      </section>

      <section aria-label="Dashboard overview" className="space-y-5">
        <div className="min-w-0 space-y-5">
          <section aria-labelledby="dashboard-metrics-heading" className="space-y-3">
            <h2 id="dashboard-metrics-heading" className="text-lg font-bold tracking-tight">At a glance</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <MetricCard label="Applications in progress" value={appsInProgress} hint="Across your accessible students" icon={ClipboardList} tone="brand" href="/application" />
              <MetricCard label="Pending documents" value={pendingDocs} hint="Needs verification" icon={FileCheck2} tone="amber" href="/documents" />
              <MetricCard label="New student accounts" value={leadsThisWeek} hint="Created in the last 7 days" icon={Users} tone="indigo" href={canManageUsers ? "/users" : null} />
              <MetricCard label="Visa-stage cases" value={visaApps} hint="Ready for attention" icon={GraduationCap} tone="violet" href="/application" />
            </div>
          </section>
        </div>
      </section>

      <div className="space-y-7">
          <section aria-labelledby="admissions-overview-heading" className="space-y-3">
          <h2 id="admissions-overview-heading" className="text-lg font-bold tracking-tight">Admissions overview</h2>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <Card className="overflow-hidden">
              <CardHeader className="flex flex-row items-start justify-between gap-3"><div><CardTitle>Application activity</CardTitle><CardDescription>New applications over the last six months</CardDescription></div><span className="rounded-lg bg-brand-50 p-2 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200"><TrendingUp className="h-4 w-4" /></span></CardHeader>
              <CardContent><TrendChart points={trend} /><Link href="/application" className="mt-4 inline-flex min-h-6 items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">View application pipeline <ArrowRight className="h-4 w-4" /></Link></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Pipeline health</CardTitle><CardDescription>Where your active cases are now</CardDescription></CardHeader>
              <CardContent className="space-y-3">{pipeline.map((stage) => <PipelineRow key={stage} label={stage.replace(/_/g, " ")} value={stageCount.get(stage) ?? 0} max={pipelineMax} />)}<Link href="/application" className="mt-2 inline-flex min-h-6 items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">Manage pipeline <ArrowRight className="h-4 w-4" /></Link></CardContent>
            </Card>
          </div>
          </section>

          <section aria-labelledby="portfolio-activity-heading" className="space-y-3">
          <h2 id="portfolio-activity-heading" className="text-lg font-bold tracking-tight">Portfolio activity</h2>
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between"><div><CardTitle>Recent application activity</CardTitle><CardDescription>Latest updates across your portfolio</CardDescription></div><Link href="/application" className="inline-flex min-h-6 items-center text-sm font-semibold text-brand-600 hover:underline">View all</Link></CardHeader>
              <CardContent>{recentActivity}</CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Workspace tools</CardTitle><CardDescription>Common actions for today</CardDescription></CardHeader>
              <CardContent className="grid grid-cols-1 gap-2">{quickActions.map((action) => <Link key={action.href} href={action.href} className="group flex min-h-14 min-w-0 items-center gap-3 rounded-xl border border-line p-3 transition hover:border-brand-300 hover:bg-brand-50/50 dark:border-navy-700 dark:hover:border-brand-700 dark:hover:bg-brand-900/15"><span className="shrink-0 rounded-lg bg-canvas-subtle p-2 text-ink-muted transition group-hover:bg-brand-100 group-hover:text-brand-700 dark:bg-navy-800 dark:text-slate-300 dark:group-hover:bg-brand-900/40 dark:group-hover:text-brand-200"><action.icon className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold leading-5">{action.label}</span><span className="block truncate text-xs text-ink-muted">{action.detail}</span></span><ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-brand-600" /></Link>)}</CardContent>
            </Card>
          </div>
          </section>

      </div>
      {showUpdatesPanel && <aside aria-label="Featured updates" className="min-w-0"><DashboardAdRail id="dashboard-advertisements" ads={advertisements} variant="hero" /></aside>}
    </div>
  );
}

function MetricCard({ label, value, hint, icon: Icon, tone, href }: { label: string; value: string | number; hint: string; icon: typeof Users; tone: "brand" | "amber" | "indigo" | "violet"; href: string | null }) {
  const colors = { brand: "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200", amber: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200", indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-200", violet: "bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-200" };
  const content = <Card data-metric={label} className="h-full transition hover:border-brand-300 hover:shadow-sm motion-safe:hover:-translate-y-0.5"><CardContent className="flex flex-col items-start gap-2 p-3 sm:flex-row sm:justify-between sm:gap-3 sm:p-5"><div className="min-w-0"><p className="text-xs font-medium leading-4 text-ink-muted">{label}</p><p className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{value}</p><p className="mt-1 text-xs leading-4 text-ink-muted">{hint}</p></div><span className={`shrink-0 rounded-xl p-2 sm:p-2.5 ${colors[tone]}`}><Icon aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" /></span></CardContent></Card>;
  return href ? <Link href={href}>{content}</Link> : content;
}

function PipelineRow({ label, value, max }: { label: string; value: number; max: number }) {
  return <div><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="font-medium text-ink-muted dark:text-slate-300">{label}</span><span className="font-semibold">{value}</span></div><meter aria-hidden min={0} max={max} value={value} className="portal-meter" /></div>;
}

function TrendChart({ points }: { points: { label: string; value: number }[] }) {
  const peak = Math.max(0, ...points.map(({ value }) => value));
  const scale = Math.max(peak, 1);
  return <figure>
    <ul className="admin-trend" aria-label="New applications in the last six months">
      {points.map(({label,value}) => {
        const height = value / scale * 96;
        return <li key={label}><span className="admin-trend-count">{value}<span className="sr-only"> applications in </span></span>
          <svg viewBox="0 0 30 96" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y={96-height} width="30" height={height} rx="3" fill="currentColor" /></svg>
          <span className="admin-trend-month">{label}</span></li>;
      })}
    </ul>
    <figcaption className="mt-3 text-sm text-ink-muted">{peak > 0 ? `Monthly peak: ${peak} ${peak === 1 ? "application" : "applications"}.` : "No applications were created in this period."}</figcaption>
  </figure>;
}

function EmptyState({ text, href, label }: { text: string; href: string; label: string }) {
  return <div className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center dark:border-navy-700"><CheckCircle2 className="mx-auto h-6 w-6 text-slate-400" /><p className="mx-auto mt-2 max-w-xs text-sm text-ink-muted">{text}</p><Link href={href} className="mt-3 inline-flex text-sm font-semibold text-brand-600 hover:underline">{label}</Link></div>;
}

async function AdminSupportQueue() {
  const [counts, tickets] = await Promise.all([
    prisma.supportTicket.groupBy({
      by: ["status"], where: { status: { in: ["open", "waiting"] } }, _count: { _all: true },
    }),
    prisma.supportTicket.findMany({
      where: { status: { in: ["open", "waiting"] } },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }, { id: "desc" }], take: 5,
      select: { id: true, subject: true, category: true, status: true, updatedAt: true },
    }),
  ]);
  const countFor = (status: string) => counts.find((entry) => entry.status === status)?._count._all ?? 0;

  return <section aria-labelledby="admin-support-tickets">
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="admin-support-tickets" tabIndex={-1} className="flex items-center gap-2 text-lg font-semibold">
            <LifeBuoy aria-hidden="true" className="size-5 text-brand-700 dark:text-brand-200" /> Support tickets
          </h2>
          <Link href="/support" className="portal-secondary">Open support queue <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 lg:grid-cols-[minmax(12rem,1fr)_minmax(0,2fr)]">
        <div className="grid content-start gap-2 sm:grid-cols-2 lg:grid-cols-1">
          <Link href="/support?status=open" className="admin-queue-link"><span>New or needs a reply</span><strong>{countFor("open")}</strong></Link>
          <Link href="/support?status=waiting" className="admin-queue-link"><span>Pending requester reply</span><strong>{countFor("waiting")}</strong></Link>
        </div>
        {tickets.length > 0 ? <ul className="min-w-0 divide-y divide-line">
          {tickets.map((ticket) => <li key={ticket.id}>
            <Link href={`/support?ticket=${encodeURIComponent(ticket.id)}#ticket-detail`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2 hover:bg-canvas-subtle">
              <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{ticket.subject}</strong>
                <span className="text-xs text-ink-muted">{ticket.category} · {formatDate(ticket.updatedAt)}</span>
              </span>
              <Badge tone={ticket.status === "open" ? "brand" : "amber"}>{ticket.status === "open" ? "Needs reply" : "Waiting for requester"}</Badge>
            </Link>
          </li>)}
        </ul> : <p className="self-center text-sm text-ink-muted">No new or pending tickets.</p>}
      </CardContent>
    </Card>
  </section>;
}
