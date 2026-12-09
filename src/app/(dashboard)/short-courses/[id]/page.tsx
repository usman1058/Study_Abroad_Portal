import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Download, FileText, Video, WalletCards } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getShortCourse } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";
import { FeeDisplay } from "@/components/currency";
import { ShortCourseWorkspaceNav } from "@/components/short-course-workspace-nav";
import { ShortCourseDescription } from "@/components/short-course-description";
import { canEnterClassroom, courseEnrollmentStep, myShortCoursesHref } from "@/lib/short-course-workflow";
import { formatDate, humanize } from "@/lib/utils";
import { formatInTimeZone } from "@/lib/time-zones";

export const metadata = { title: "Course overview" };

export default async function ShortCourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const course = await getShortCourse(id);
  if (!course) notFound();
  const isAdmin = user.role === "SUPER_ADMIN";
  const isStudent = user.role === "STUDENT";
  const enrollment = isStudent ? await prisma.shortCourseEnrollment.findUnique({
    where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
    select: { status: true },
  }) : null;
  if (course.status !== "active" && !isAdmin && !enrollment) notFound();
  const upcoming = await prisma.shortCourseSession.findMany({
    where: { shortCourseId: id, endsAt: { gt: new Date() } },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }], take: 3,
    select: { id: true, title: true, startsAt: true, timeZone: true },
  });

  const base = "/short-courses/" + encodeURIComponent(id);
  const hasAccess = canEnterClassroom(enrollment?.status);
  const step = courseEnrollmentStep(id, enrollment?.status);
  const canStart = course.status === "active";
  const canFollowStep = canStart || (step.status && enrollment?.status !== "interested");
  const first = course.startDates.map((date) => new Date(date)).filter((date) => date.getTime() >= Date.now()).sort((a, b) => a.getTime() - b.getTime())[0];
  const facts = [
    { label: "Duration", value: course.duration, icon: CalendarDays },
    { label: "Delivery", value: humanize(course.deliveryMode), icon: Video },
    { label: "Next start", value: first ? formatDate(first) : "To be confirmed", icon: CalendarDays },
    { label: "Course fee", value: course.paymentType === "FREE" ? "Free" : course.fee > 0 ? <FeeDisplay amount={course.fee} /> : "Ask the provider", icon: WalletCards },
  ];
  const instructions = enrollment?.status === "completed" ? "You can revisit your schedule and published course materials."
    : hasAccess ? "Open the classroom for your schedule and published learning materials."
    : enrollment?.status === "pending_approval" ? "Staff are reviewing your submitted receipt."
    : enrollment?.status === "pending_payment" ? "Open your enrollment to see the payment instructions and upload your receipt."
    : enrollment?.status === "rejected" ? "Review your enrollment and submit a replacement receipt."
    : !canStart ? "Enrollment is currently closed for this course."
    : course.paymentType === "FREE" ? "Confirm your student details to get classroom access." : "Review your enrollment and payment steps before confirming.";

  return <div className="course-workspace mx-auto max-w-7xl space-y-5">
    <nav aria-label="Back to courses" className="flex flex-wrap gap-3">
      <Link href="/short-courses" className="portal-secondary"><ArrowLeft size={16} aria-hidden="true" /> {isAdmin ? "Manage courses" : "Browse courses"}</Link>
      {isStudent && <Link href={myShortCoursesHref} className="portal-secondary">My learning</Link>}
    </nav>

    <header data-student-page-heading className="course-detail-hero">
      <div className="course-detail-title">
        <p className="course-kicker"><BookOpen size={16} aria-hidden="true" />{isAdmin ? "Listing preview · " : ""}{humanize(course.category)}</p>
        <h1 className="mt-3">{course.title}</h1>
        <p className="mt-3 break-words text-sm text-ink-muted">{course.provider}</p>
      </div>
      <dl className="course-detail-facts">
        {facts.map(({ label, value, icon: Icon }) => <div key={label} className="min-w-0">
          <dt className="course-fact"><Icon size={15} aria-hidden="true" /> {label}</dt><dd className="mt-1 break-words font-semibold">{value}</dd>
        </div>)}
      </dl>
    </header>
    {(isAdmin || isStudent) && <ShortCourseWorkspaceNav courseId={id} active="overview" isAdmin={isAdmin} hasAccess={hasAccess} canPreviewSchedule={isStudent && canStart} />}

    <div className="student-workflow-grid">
      {(isAdmin || isStudent) && <aside aria-label={isAdmin ? "Course management" : "Your enrollment"} className="student-workflow-aside lg:col-start-2 lg:row-start-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">{isAdmin ? "Manage this course" : "Your enrollment"}</h2>
          {step.status && <Badge tone={step.tone}>{step.status}</Badge>}
          {isAdmin && <Badge tone={canStart ? "green" : "slate"}>{canStart ? "Published" : "Draft"}</Badge>}
        </div>
        {isAdmin ? <>
          <p className="text-sm leading-6 text-ink-muted">Open the classroom to schedule sessions, publish materials, or manage the student roster.</p>
          <Link href={base + "/classroom"} className="portal-primary">Open classroom dashboard <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link href={base + "/edit"} className="portal-secondary">Edit course details</Link>
        </> : <>
          <p className="text-sm leading-6 text-ink-muted">{instructions}</p>
          {canFollowStep && <Link href={step.href} className="portal-primary">{step.label} <ArrowRight size={16} aria-hidden="true" /></Link>}
          {hasAccess && enrollment?.status === "enrolled" && <Link href={base + "/enroll/confirmation"} className="portal-secondary">Manage enrollment</Link>}
        </>}
      </aside>}

      <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1">
        <section id="about" aria-labelledby="course-about" className="portal-surface space-y-5 p-5 sm:p-7">
          <h2 id="course-about" className="text-xl font-semibold">About this course</h2>
          <ShortCourseDescription description={course.description || "The course team will add an overview here."} />
        </section>
        <section aria-labelledby="course-dates" className="portal-surface space-y-4 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="course-dates" className="text-xl font-semibold">Class dates</h2>{(isStudent || isAdmin) && <Link href={`${base}/classroom/sessions`} className="portal-secondary">Full schedule <ArrowRight size={16} aria-hidden="true" /></Link>}</div>
          {course.classSchedule && <p className="text-sm leading-6 text-ink-muted">{course.classSchedule}</p>}
          {upcoming.length ? <ol className="course-timeline">{upcoming.map((session) => <li key={session.id}>
            <CalendarDays size={18} aria-hidden="true" />
            <div className="min-w-0"><h3 className="break-words font-semibold">{session.title}</h3><p className="text-sm text-ink-muted"><time dateTime={session.startsAt.toISOString()}>{formatInTimeZone(session.startsAt, session.timeZone)}</time> · {session.timeZone}</p></div>
          </li>)}</ol> : <p className="text-sm text-ink-muted">Upcoming sessions will appear here once scheduled.</p>}
        </section>
        <section aria-labelledby="course-prerequisites" className="portal-surface space-y-2 p-5 sm:p-7">
          <h2 id="course-prerequisites" className="text-xl font-semibold">Prerequisites</h2>
          <ShortCourseDescription description={course.prerequisites || "No prerequisites listed."} />
        </section>
        <section aria-label="Course resources" className="flex flex-wrap gap-2">
          <a href={"/api/short-courses/" + encodeURIComponent(id) + "/pdf"} className="portal-secondary"><Download size={16} aria-hidden="true" /> Download course details</a>
          {course.linkedProgram && <Link href={"/programs/" + course.linkedProgram.id} className="portal-secondary"><BookOpen size={16} aria-hidden="true" /> View related program</Link>}
          {hasAccess && <Link href={base + "/classroom/materials"} className="portal-secondary"><FileText size={16} aria-hidden="true" /> Learning materials</Link>}
        </section>
      </div>
    </div>
  </div>;
}
