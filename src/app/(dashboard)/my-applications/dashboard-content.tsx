import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { DashboardAdRail } from "@/components/dashboard-ad-rail";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, ArrowUpRight, Bookmark, CalendarDays, Compass, FileCheck2, GraduationCap, MessageSquare, ClipboardList } from "lucide-react";
import { formatDate, humanize } from "@/lib/utils";
import { APPLICATION_STAGE_ORDER, TERMINAL_STAGES } from "@/lib/constants";
import { courseEnrollmentStep, myShortCoursesHref, trackedCourseStatuses } from "@/lib/short-course-workflow";
import { formatInTimeZone } from "@/lib/time-zones";

export async function StudentDashboardContent() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "STUDENT") redirect("/home");

  const now = new Date();
  const courseFilter = { studentId: user.id, status: { in: trackedCourseStatuses } };
  const [courseEnrollments, courseCount, courseAction, nextClass, availableCourses, advertisements, totalDocs, pendingDocs, rejectedDocs, unreadMessages, applications] = await Promise.all([
    prisma.shortCourseEnrollment.findMany({
      where: courseFilter,
      orderBy: { enrolledAt: "desc" },
      take: 4,
      include: { shortCourse: { select: { id: true, title: true, provider: true, duration: true, deliveryMode: true } } },
    }),
    prisma.shortCourseEnrollment.count({ where: courseFilter }),
    prisma.shortCourseEnrollment.findFirst({
      where: { studentId: user.id, status: { in: ["rejected", "pending_payment"] } },
      orderBy: [{ status: "desc" }, { enrolledAt: "desc" }],
      select: { shortCourseId: true, status: true, shortCourse: { select: { title: true } } },
    }),
    prisma.shortCourseSession.findFirst({
      where: { endsAt: { gt: now }, shortCourse: { enrollments: { some: { studentId: user.id, status: "enrolled" } } } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      select: { title: true, startsAt: true, timeZone: true, shortCourseId: true, shortCourse: { select: { title: true } } },
    }),
    prisma.shortCourse.findMany({
      where: { status: "active" },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, title: true, provider: true, duration: true, deliveryMode: true },
    }),
    prisma.dashboardAdvertisement.findMany({
      where: { active: true, AND: [{ OR: [{ targetRoles: { isEmpty: true } }, { targetRoles: { has: "STUDENT" } }] }, { OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }] },
      select: { id: true, title: true, body: true, imageUrl: true, linkUrl: true, ctaLabel: true, active: true, targetRoles: true, sortOrder: true, startsAt: true, endsAt: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
    prisma.document.count({ where: { ownerId: user.id } }),
    prisma.document.count({ where: { ownerId: user.id, status: "PENDING" } }),
    prisma.document.count({ where: { ownerId: user.id, status: "REJECTED" } }),
    prisma.message.count({ where: { recipientId: user.id, readAt: null } }),
    prisma.application.findMany({ where: { studentId: user.id }, select: { id: true, stage: true, createdAt: true, updatedAt: true, program: { select: { name: true } } }, orderBy: { updatedAt: "desc" } }),
  ]);

  const appStages = APPLICATION_STAGE_ORDER.map((stage) => ({ stage, count: applications.filter((app) => app.stage === stage).length }));
  const maxStageCount = Math.max(1, ...appStages.map((item) => item.count));
  const monthLabels = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    return { label: new Intl.DateTimeFormat("en", { month: "short" }).format(date), year: date.getFullYear(), month: date.getMonth() };
  });
  const monthlyApplications = monthLabels.map((item) => applications.filter((app) => app.createdAt.getFullYear() === item.year && app.createdAt.getMonth() === item.month).length);
  const maxMonthly = Math.max(1, ...monthlyApplications);

  const draft = applications.find((application) => application.stage === "DRAFT");
  const current = applications.find((application) => application.stage !== "DRAFT" && !TERMINAL_STAGES.includes(application.stage));
  const latest = applications.find((application) => application.stage !== "DRAFT");
  const courseStep = courseAction ? courseEnrollmentStep(courseAction.shortCourseId, courseAction.status) : null;
  const nextAction = rejectedDocs
    ? { label: "Replace a document", detail: `${rejectedDocs} document${rejectedDocs === 1 ? " needs" : "s need"} to be uploaded again.`, href: "/documents?docs=rejected#document-list" }
    : courseAction && courseStep
      ? { label: courseStep.label, detail: courseAction.shortCourse.title, href: courseStep.href }
    : draft
      ? { label: "Continue your application", detail: draft.program.name, href: `/apply?draft=${encodeURIComponent(draft.id)}` }
      : current
        ? { label: "Track your application", detail: `Current stage · ${humanize(current.stage)}`, href: `/my-applications/${encodeURIComponent(current.id)}` }
        : nextClass
          ? { label: "Open classroom", detail: nextClass.shortCourse.title, href: courseEnrollmentStep(nextClass.shortCourseId, "enrolled").href }
          : { label: "Find a program", detail: "Explore universities and entry requirements to start an application.", href: "/programs" };

  const overview = [
    { href: "/my-applications", title: "Applications", count: applications.length, icon: ClipboardList },
    { href: "/documents?docs=pending#document-list", title: "Documents in review", count: pendingDocs, icon: FileCheck2 },
    { href: "/messages", title: "Unread messages", count: unreadMessages, icon: MessageSquare },
    { href: myShortCoursesHref, title: "My short courses", count: courseCount, icon: GraduationCap },
  ];
  const tasks = [
    { href: rejectedDocs ? "/documents?docs=rejected#document-list" : totalDocs ? "/documents#document-list" : "/documents#upload-document", title: "Check documents", detail: rejectedDocs ? "Review documents that need replacing" : totalDocs ? "Check your uploads and review status" : "Upload your first document", icon: FileCheck2 },
    { href: "/my-shortlist", title: "Open your shortlist", detail: "Compare the programs you saved", icon: Bookmark },
    { href: "/scholarships", title: "Explore scholarships", detail: "Look for funding for your studies", icon: Compass },
  ];

  return <div className="student-home space-y-6">
    <div className="student-masthead">
      <header className="student-welcome" data-student-page-heading>
        <Compass className="student-welcome-compass" aria-hidden="true" />
        <p className="student-welcome-label">Your study journey</p>
        <h1>Welcome, {user.name.trim().split(/\s+/)[0]}</h1>
        <section aria-labelledby="student-next-step" className="student-next-step">
          <div className="min-w-0">
            <h2 id="student-next-step">Next step</h2>
            <p>{nextAction.detail}</p>
          </div>
          <Link href={nextAction.href} className="student-next-link">{nextAction.label}<ArrowRight aria-hidden="true" className="size-4 shrink-0" /></Link>
        </section>
      </header>
      <DashboardAdRail ads={advertisements} variant="student" />
    </div>

    <nav aria-label="Jump to dashboard sections" className="student-context-links">
      <a href="#student-statistics">Dashboard stats</a>
      <a href="#student-application-progress">Application activity</a>
      <a href="#student-course-list">My courses</a>
      <Link href="/messages">Message support</Link>
    </nav>

    <section id="student-statistics" data-student-target aria-labelledby="student-statistics-title" className="space-y-3">
      <h2 id="student-statistics-title" className="text-xl font-semibold">Dashboard stats</h2>
      <div className="student-overview">
      {overview.map(({ href, title, count, icon: Icon }) => (
        <Link key={href} href={href}>
          <Icon aria-hidden="true" className="size-5 shrink-0 text-brand-700 dark:text-brand-200" />
          <span className="grid min-w-0 flex-1 gap-1"><span className="text-xl font-semibold leading-none tabular-nums">{count}</span><span className="text-xs font-medium text-ink-muted sm:text-sm">{title}</span></span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" />
        </Link>
      ))}
      </div>
    </section>

    <section aria-labelledby="student-course-list">
      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div>
            <h2 id="student-course-list" data-student-target className="text-lg font-semibold">My course list</h2>
            <p className="mt-1 text-sm text-ink-muted">{courseEnrollments.length ? "Open a classroom or check what’s needed to finish your enrollment." : "Explore short courses available to join."}</p>
          </div>
          <Link href={courseEnrollments.length ? myShortCoursesHref : "/short-courses"} className="portal-secondary">{courseEnrollments.length ? "View My learning" : "Browse courses"}</Link>
        </CardHeader>
        <CardContent className="space-y-3 pt-3">
          {nextClass && <Link href={courseEnrollmentStep(nextClass.shortCourseId, "enrolled").href} className="student-learning-next student-lift">
            <span className="course-icon"><CalendarDays size={20} aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="course-kicker">{nextClass.startsAt <= now ? "In progress" : "Next class"}</span>
              <span className="block font-semibold">{nextClass.title} · {nextClass.shortCourse.title}</span>
              <span className="block text-sm text-ink-muted"><time dateTime={nextClass.startsAt.toISOString()}>{formatInTimeZone(nextClass.startsAt, nextClass.timeZone)}</time> · {nextClass.timeZone}</span>
            </span><ArrowRight size={17} className="shrink-0" aria-hidden="true" />
          </Link>}
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {courseEnrollments.map(({ id, status, shortCourse: course }) => {
            const step = courseEnrollmentStep(course.id, status);
            return <Link key={id} href={step.href} className="student-lift min-w-0 rounded-lg border border-line p-4 hover:border-brand-400 hover:bg-canvas-subtle">
              {step.status && <Badge tone={step.tone}>{step.status}</Badge>}
              <p className="mt-2 text-sm font-semibold">{course.title}</p>
              <p className="mt-1 text-xs text-ink-muted">{course.provider}</p>
              <span className="mt-3 flex items-center gap-2 text-sm font-semibold text-brand-700 dark:text-brand-200">{step.label}<ArrowRight size={14} className="shrink-0" aria-hidden="true" /></span>
            </Link>;
          })}
          {!courseEnrollments.length && availableCourses.map((course) => (
            <Link key={course.id} href={`/short-courses/${course.id}`} className="student-lift min-w-0 rounded-lg border border-line p-4 hover:border-brand-400 hover:bg-canvas-subtle">
              <p className="text-sm font-semibold">{course.title}</p>
              <p className="mt-1 text-xs text-ink-muted">{course.provider}</p>
              <p className="mt-2 text-xs text-ink-muted">{course.duration} · {humanize(course.deliveryMode)}</p>
            </Link>
          ))}
          {!courseEnrollments.length && !availableCourses.length && <p className="text-sm text-ink-muted">There are no short courses open for enrollment right now.</p>}
          </div>
        </CardContent>
      </Card>
    </section>

    <section aria-label="Applications and quick tasks" className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Latest application</h2></CardHeader>
        <CardContent>
          {latest ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-canvas-subtle p-4">
              <div className="min-w-0">
                <p className="mb-2 font-semibold">{latest.program.name}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={latest.stage === "REJECTED" || latest.stage === "WITHDRAWN" ? "red" : latest.stage === "ENROLLED" ? "green" : "brand"}>{humanize(latest.stage)}</Badge>
                  <p className="text-xs text-ink-muted">Updated {formatDate(latest.updatedAt)}</p>
                </div>
              </div>
              <Link href={`/my-applications/${encodeURIComponent(latest.id)}`} className="portal-secondary">Track application</Link>
            </div>
          ) : draft ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-canvas-subtle p-4">
              <div className="min-w-0">
                <p className="mb-2 font-semibold">{draft.program.name}</p>
                <Badge tone="slate">Draft</Badge>
              </div>
              <Link href={`/apply?draft=${encodeURIComponent(draft.id)}`} className="portal-secondary">Open draft</Link>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-line-strong p-4">
              <p className="text-sm text-ink-muted">Your applications will appear here once you start one.</p>
              <Link href="/my-shortlist" className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline dark:text-brand-200">Choose from your shortlist</Link>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Quick tasks</h2></CardHeader>
        <CardContent className="pt-2">
          {tasks.map(({ href, title, detail, icon: Icon }) => (
            <Link key={href} href={href} className="group flex min-h-12 min-w-0 items-center gap-3 rounded-lg p-2 hover:bg-canvas-subtle">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-brand-700 dark:text-brand-200" />
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-ink-muted">{detail}</span></span>
              <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </section>

    <section id="student-application-progress" data-student-target aria-label="Application progress overview" className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Application progress</h2></CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {appStages.map(({ stage, count }) => (
              <li key={stage} className="grid grid-cols-[minmax(5.5rem,auto)_minmax(2rem,1fr)_2ch] items-center gap-3 text-sm">
                <span>{humanize(stage)}</span>
                <meter aria-hidden="true" className="portal-meter" value={count} max={maxStageCount} />
                <span className="text-right font-semibold tabular-nums">{count}</span>
              </li>
            ))}
          </ul>
          <Link href="/my-applications" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 hover:underline dark:text-brand-200">View applications</Link>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><h2 className="text-lg font-semibold">Applications over time</h2><p className="mt-1 text-sm text-ink-muted">New applications in the last six months.</p></CardHeader>
        <CardContent>
          <div className="grid grid-cols-6 gap-2" role="img" aria-label="Bar chart showing new applications by month" aria-describedby="student-application-months">
            <span id="student-application-months" className="sr-only">{monthLabels.map(({ label }, index) => `${label} ${monthlyApplications[index]}`).join(", ")}</span>
            {monthLabels.map(({ label, year, month }, index) => {
              const count = monthlyApplications[index];
              const barHeight = count / maxMonthly * 64;
              return <div key={`${year}-${month}`} className="min-w-0 text-center text-xs text-ink-muted" aria-hidden="true">
                <span className="font-semibold tabular-nums">{count}</span>
                <div className="mt-1 flex justify-center border-b border-line">
                  <svg className="h-16 w-2/3 max-w-10 fill-brand-500 dark:fill-brand-200" viewBox="0 0 32 64" preserveAspectRatio="none">
                    <rect x="0" y={64 - barHeight} width="32" height={barHeight} rx="3" />
                  </svg>
                </div>
                <span className="mt-2 block">{label}</span>
              </div>;
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  </div>;
}
