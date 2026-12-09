import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, Clock3, GraduationCap, MonitorPlay, Search, WalletCards } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { listShortCourses } from "@/lib/queries";
import { studentScopeWhere } from "@/lib/permissions";
import { Pagination } from "@/components/pagination";
import { FeeDisplay } from "@/components/currency";
import { Badge } from "@/components/ui/badge";
import { ResponsiveFilterPanel } from "@/components/responsive-filter-panel";
import { SHORT_COURSE_CATEGORIES } from "@/lib/constants";
import { formatDate, humanize } from "@/lib/utils";
import { courseEnrollmentStep, myShortCoursesHref, trackedCourseStatuses } from "@/lib/short-course-workflow";
import { ShortCourseLearningOverview } from "@/components/short-course-learning-overview";

export const metadata = { title: "Short courses" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const catalogHref = "/short-courses";
const pageSizes = [6, 12, 24, 48];
const progressFilters = [
  { value: "attention", label: "Action needed", statuses: ["pending_payment", "rejected", "interested"] },
  { value: "review", label: "Under review", statuses: ["pending_approval"] },
  { value: "learning", label: "Enrolled", statuses: ["enrolled"] },
  { value: "completed", label: "Completed", statuses: ["completed"] },
];

export default async function ShortCoursesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await currentUser();
  if (!user) redirect("/");

  const raw = await searchParams;
  const param = (key: string) => typeof raw[key] === "string" ? raw[key] : undefined;
  const isStudent = user.role === "STUDENT";
  const isAdmin = user.role === "SUPER_ADMIN";
  const mine = isStudent && param("view") === "mine";
  const progress = mine ? progressFilters.find((filter) => filter.value === param("progress")) : undefined;
  const category = SHORT_COURSE_CATEGORIES.find((item) => item === param("category"));
  const q = param("q")?.trim().slice(0, 120) ?? "";
  const deliveryMode = ["online", "in-person", "hybrid"].find((item) => item === param("delivery"));
  const paymentType = (["FREE", "PAID", "OTHER"] as const).find((item) => item === param("payment"));
  const status = isAdmin ? (["draft", "active"] as const).find((item) => item === param("status")) : undefined;
  const requestedSize = Number(param("perPage"));
  const pageSize = pageSizes.includes(requestedSize) ? requestedSize : 6;
  const requestedPage = Math.max(1, Math.min(100_000, Number.parseInt(param("page") ?? "", 10) || 1));
  const options = {
    category, q, deliveryMode, paymentType, status, includeInactive: isAdmin, take: pageSize,
    ...(mine ? { studentId: user.id, enrollmentStatuses: progress?.statuses ?? trackedCourseStatuses } : {}),
  };
  const [results, myEnrollments, pendingReceipts, adminStats] = await Promise.all([
    listShortCourses({ ...options, skip: (requestedPage - 1) * pageSize }),
    isStudent ? prisma.shortCourseEnrollment.findMany({
      where: { studentId: user.id, status: { in: trackedCourseStatuses } },
      select: { shortCourseId: true, status: true },
    }) : [],
    isStudent ? 0 : prisma.shortCourseEnrollment.count({ where: { status: "pending_approval", student: studentScopeWhere(user) } }),
    isAdmin ? Promise.all([
      prisma.shortCourse.count({ where: { status: "active" } }),
      prisma.shortCourse.count({ where: { status: "draft" } }),
      prisma.shortCourseEnrollment.count({ where: { status: { in: ["enrolled", "completed"] } } }),
    ]) : [],
  ]);

  const pageCount = Math.max(1, Math.ceil(results.total / pageSize));
  const page = Math.min(pageCount, requestedPage);
  const courses = page === requestedPage ? results.courses : (await listShortCourses({ ...options, skip: (page - 1) * pageSize })).courses;
  const enrollments = new Map(myEnrollments.map(({ shortCourseId, status: enrollmentStatus }) => [shortCourseId, enrollmentStatus]));
  const activeFilters = [category, deliveryMode, paymentType, status, progress].filter(Boolean).length;
  const resetHref = mine ? myShortCoursesHref : catalogHref;

  return <div className="course-workspace mx-auto max-w-7xl space-y-6">
    <header data-student-page-heading className="course-hub-heading">
      <div className="min-w-0">
        <p className="course-kicker"><GraduationCap size={17} aria-hidden="true" /> Short courses</p>
        <h1 className="mt-2">{isAdmin ? "Manage courses" : !isStudent ? "Course enrollments" : mine ? "My learning" : "Course catalog"}</h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">{isAdmin
          ? "Create a course, prepare its classroom, and open enrollment when it’s ready."
          : !isStudent ? "Review submitted receipts for your students and look up published courses."
            : mine ? "Join your next class, open your course materials, or check your enrollment."
            : "Find a short course by topic, format, or fee."}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {isAdmin && <Link href="/short-courses/new" className="portal-primary">+ Create course</Link>}
        {!isStudent && <Link href="/short-courses/reviews" className="portal-secondary"><WalletCards size={17} aria-hidden="true" /> Review receipts ({pendingReceipts})</Link>}
      </div>
    </header>

    {isStudent && <nav aria-label="Course catalog views" className="course-tabs">
      <Link href={myShortCoursesHref} aria-current={mine ? "page" : undefined}>My learning <span>{myEnrollments.length}</span></Link>
      <Link href={catalogHref} aria-current={!mine ? "page" : undefined}>Browse courses</Link>
    </nav>}

    {mine && !progress && <ShortCourseLearningOverview studentId={user.id} />}

    {isAdmin && <nav className="course-tabs" aria-label="Course visibility">
      <Link href={catalogHref} aria-current={!status ? "page" : undefined}>All courses</Link>
      <Link href={`${catalogHref}?status=draft`} aria-current={status === "draft" ? "page" : undefined}>Drafts <span>{adminStats[1]}</span></Link>
      <Link href={`${catalogHref}?status=active`} aria-current={status === "active" ? "page" : undefined}>Published <span>{adminStats[0]}</span></Link>
      <span className="self-center px-3 text-sm text-ink-muted">{adminStats[2]} confirmed enrollments</span>
    </nav>}

    <form action={catalogHref} method="get" role="search" aria-label="Search short courses" className="portal-surface space-y-4 p-4 sm:p-5">
      {mine && <input type="hidden" name="view" value="mine" />}
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 flex-1 basis-44 gap-1.5 text-sm font-semibold">
          Course title, provider or topic
          <input name="q" type="search" maxLength={120} defaultValue={q} placeholder="e.g. IELTS preparation" className="course-field" />
        </label>
        <button type="submit" className="portal-primary"><Search size={16} aria-hidden="true" /> Search</button>
      </div>
      <ResponsiveFilterPanel title="Course filters" activeCount={activeFilters}>
        <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="course-filter">Category<select name="category" defaultValue={category ?? ""} className="course-field"><option value="">All categories</option>{SHORT_COURSE_CATEGORIES.map((item) => <option key={item} value={item}>{humanize(item)}</option>)}</select></label>
          <label className="course-filter">Delivery<select name="delivery" defaultValue={deliveryMode ?? ""} className="course-field"><option value="">All formats</option><option value="online">Online</option><option value="in-person">In person</option><option value="hybrid">Hybrid</option></select></label>
          <label className="course-filter">Fee type<select name="payment" defaultValue={paymentType ?? ""} className="course-field"><option value="">Any fee</option><option value="FREE">Free</option><option value="PAID">Paid</option><option value="OTHER">Other arrangements</option></select></label>
          {mine && <label className="course-filter">Enrollment status<select name="progress" defaultValue={progress?.value ?? ""} className="course-field"><option value="">All statuses</option>{progressFilters.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>}
          {isAdmin && <label className="course-filter">Visibility<select name="status" defaultValue={status ?? ""} className="course-field"><option value="">All statuses</option><option value="active">Published</option><option value="draft">Draft</option></select></label>}
          <label className="course-filter">Courses per page<select name="perPage" defaultValue={String(pageSize)} className="course-field">{pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}</select></label>
          <div className="flex flex-wrap gap-2"><button type="submit" className="portal-secondary">Apply filters</button>{(activeFilters > 0 || q || pageSize !== 6) && <Link href={resetHref} className="portal-secondary">Clear search and filters</Link>}</div>
        </div>
      </ResponsiveFilterPanel>
    </form>

    <section aria-labelledby="course-results-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="course-results-title" className="text-xl font-semibold">{isAdmin ? "Course workspace" : mine ? "Your courses" : "Explore courses"}</h2>
        <p className="text-sm text-ink-muted">{results.total} {results.total === 1 ? "course" : "courses"}</p>
      </div>

      {courses.length && isAdmin ? <ul className="portal-surface divide-y divide-line px-4 sm:px-6">
        {courses.map((course) => {
          const href = `${catalogHref}/${course.id}`;
          return <li key={course.id} data-short-course-id={course.id} className="grid items-center gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link href={href + "/classroom"} className="course-title-link break-words text-lg font-semibold">{course.title}</Link><Badge tone={course.status === "active" ? "green" : "slate"}>{course.status === "active" ? "Published" : "Draft"}</Badge></div>
              <p className="mt-1 break-words text-sm text-ink-muted">{course.provider} · {humanize(course.category)} · {humanize(course.deliveryMode)}</p>
            </div>
            <div className="flex flex-wrap gap-2"><Link href={href} className="portal-secondary" aria-label={`Preview ${course.title}`}>Preview listing</Link><Link href={href + "/classroom"} className="portal-primary" aria-label={`Manage ${course.title}`}>Manage course <ArrowRight size={16} aria-hidden="true" /></Link></div>
          </li>;
        })}
      </ul> : courses.length ? <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {courses.map((course) => {
          const href = catalogHref + "/" + course.id;
          const step = courseEnrollmentStep(course.id, enrollments.get(course.id));
          const first = course.startDates.map((date) => new Date(date)).filter((date) => date.getTime() >= Date.now()).sort((a, b) => a.getTime() - b.getTime())[0];
          return <article key={course.id} data-short-course-id={course.id} className="course-card portal-surface">
            <div className="course-card-intro">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="course-kicker"><BookOpen size={16} aria-hidden="true" /> {humanize(course.category)}</span>
                {step.status && <Badge tone={step.tone}>{step.status}</Badge>}
              </div>
              <h3 className="mt-3 break-words text-xl font-semibold"><Link href={href} className="course-title-link">{course.title}</Link></h3>
              <p className="mt-1 text-sm text-ink-muted">{course.provider}</p>
            </div>
            <div className="flex flex-1 flex-col gap-4 p-5">
              <p className="line-clamp-3 text-sm leading-6 text-ink-muted">{course.description || "Explore this course for more information."}</p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3 text-sm">
                <div><dt className="course-fact"><Clock3 size={14} aria-hidden="true" /> Duration</dt><dd className="mt-1 font-semibold">{course.duration}</dd></div>
                <div><dt className="course-fact"><MonitorPlay size={14} aria-hidden="true" /> Delivery</dt><dd className="mt-1 font-semibold">{humanize(course.deliveryMode)}</dd></div>
                <div><dt className="course-fact">Next start</dt><dd className="mt-1 font-semibold">{first ? formatDate(first) : "To be confirmed"}</dd></div>
                <div><dt className="course-fact">Course fee</dt><dd className="mt-1 font-semibold">{course.paymentType === "FREE" ? "Free" : course.fee > 0 ? <FeeDisplay amount={course.fee} /> : "Ask the provider"}</dd></div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-4">
                {isStudent && step.status && !(course.status !== "active" && enrollments.get(course.id) === "interested") ? <Link href={step.href} className="portal-primary">{step.label} <ArrowRight size={15} aria-hidden="true" /></Link>
                  : <Link href={href} className="portal-primary">View course <ArrowRight size={15} aria-hidden="true" /></Link>}
              </div>
            </div>
          </article>;
        })}
      </div> : <div className="portal-surface space-y-3 p-6 text-center sm:p-10">
        <h3 className="text-lg font-semibold">{activeFilters || q ? "No courses match your search" : mine ? "No enrollments yet" : "No courses are available"}</h3>
        <p className="text-sm text-ink-muted">{activeFilters || q ? "Try a different keyword or clear your filters." : isAdmin ? "Create a draft to start building your first course." : mine ? "Browse the catalog to find a course you’d like to start." : "Check back for new courses."}</p>
        {(mine || activeFilters > 0 || q) && <Link href={activeFilters || q ? resetHref : catalogHref} className="portal-secondary">{activeFilters || q ? "Clear search and filters" : "Browse courses"}</Link>}
      </div>}

      {pageCount > 1 && <Pagination page={page} pageCount={pageCount} total={results.total} pageSize={pageSize} basePath={catalogHref} query={{ q, category, delivery: deliveryMode, payment: paymentType, status, perPage: String(pageSize), view: mine ? "mine" : undefined, progress: progress?.value }} label="Short course pages" numbered />}
    </section>
  </div>;
}
