import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, BookOpen, CalendarDays, Download, FileText, Users, Video, WalletCards } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getShortCourse } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";
import { CourseAccessNotice, CourseSectionHeader, ShortCourseWorkspaceNav } from "@/components/short-course-workspace-nav";
import { canEnterClassroom, courseEnrollmentStep } from "@/lib/short-course-workflow";
import { formatInTimeZone } from "@/lib/time-zones";
import { CourseScheduleRefresh } from "@/components/course-schedule-refresh";

export const metadata = { title: "Course classroom" };

export default async function CourseClassroomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const course = await getShortCourse(id);
  if (!course) notFound();
  const base = "/short-courses/" + encodeURIComponent(id);
  const isAdmin = user.role === "SUPER_ADMIN";
  const enrollment = user.role === "STUDENT" ? await prisma.shortCourseEnrollment.findUnique({
    where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } }, select: { status: true },
  }) : null;
  if (course.status !== "active" && !isAdmin && !enrollment) notFound();
  if (!isAdmin && user.role !== "STUDENT") redirect(base);
  const hasAccess = canEnterClassroom(enrollment?.status);
  const header = <CourseSectionHeader back={isAdmin ? "admin" : hasAccess ? "student" : "catalog"} eyebrow={isAdmin ? "Course dashboard" : "Your classroom"} title={course.title}
    description={course.provider} />;

  if (!isAdmin && !hasAccess) return <div className="mx-auto max-w-7xl space-y-5">
    {header}
    <ShortCourseWorkspaceNav courseId={id} active="classroom" isAdmin={false} canPreviewSchedule />
    <CourseAccessNotice courseId={id} status={enrollment?.status} description="Classroom access opens after enrollment is confirmed." />
  </div>;

  const now = new Date();
  const sessionWhere = { shortCourseId: id, endsAt: { gt: now } };
  const [next, upcomingCount, materials, materialCount, roster, missingLinks] = await Promise.all([
    prisma.shortCourseSession.findFirst({ where: sessionWhere, orderBy: [{ startsAt: "asc" }, { id: "asc" }], select: { title: true, startsAt: true, endsAt: true, timeZone: true, meetingLink: true } }),
    prisma.shortCourseSession.count({ where: sessionWhere }),
    isAdmin ? [] : prisma.shortCourseMaterial.findMany({ where: { shortCourseId: id, published: true }, orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: 3, select: { id: true, title: true, fileName: true, topic: true } }),
    prisma.shortCourseMaterial.count({ where: { shortCourseId: id, ...(isAdmin ? {} : { published: true }) } }),
    isAdmin ? prisma.shortCourseEnrollment.groupBy({ by: ["status"], where: { shortCourseId: id, status: { in: ["enrolled", "completed", "pending_approval"] } }, _count: { _all: true } }) : [],
    isAdmin && !course.meetingLink && course.deliveryMode.toLowerCase() !== "in-person"
      ? prisma.shortCourseSession.count({ where: { ...sessionWhere, meetingLink: null } }) : 0,
  ]);

  if (isAdmin) {
    const published = course.status === "active";
    const awaitingReview = roster.find((row) => row.status === "pending_approval")?._count._all ?? 0;
    const confirmed = roster.reduce((sum, row) => sum + (row.status === "pending_approval" ? 0 : row._count._all), 0);
    const tools = [
      { href: `${base}/classroom/sessions`, title: "Class schedule", action: "Manage schedule", description: upcomingCount ? `${upcomingCount} upcoming or in-progress ${upcomingCount === 1 ? "class" : "classes"}${missingLinks ? ` · ${missingLinks} ${missingLinks === 1 ? "link" : "links"} pending` : ""}` : "Add your first class date and meeting link.", icon: CalendarDays },
      { href: `${base}/classroom/materials`, title: "Learning materials", action: "Manage materials", description: materialCount ? `${materialCount} ${materialCount === 1 ? "file" : "files"} across drafts and published materials` : "Upload the first study file for this course.", icon: BookOpen },
      { href: `${base}/classroom/students`, title: "Student roster", action: "View students", description: `${confirmed} confirmed ${confirmed === 1 ? "student" : "students"}`, icon: Users },
      { href: `/short-courses/reviews?course=${encodeURIComponent(id)}`, title: "Payment receipts", action: "Review receipts", description: awaitingReview ? `${awaitingReview} ${awaitingReview === 1 ? "receipt" : "receipts"} awaiting review` : "No receipts awaiting review.", icon: WalletCards },
    ];

    return <div className="mx-auto max-w-7xl space-y-5">
      {header}
      <ShortCourseWorkspaceNav courseId={id} active="classroom" isAdmin />
      <section aria-labelledby="course-enrollment-visibility" className="course-status-panel">
        <span className="course-icon"><FileText size={21} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1 basis-52">
          <div className="flex flex-wrap items-center gap-2"><h2 id="course-enrollment-visibility" className="text-lg font-semibold">Course listing</h2><Badge tone={published ? "green" : "slate"}>{published ? "Published" : "Draft"}</Badge></div>
          <p className="mt-1 text-sm text-ink-muted">{published ? "Students can find this course in the catalog and enroll." : "Prepare the classroom, then publish the listing to open enrollment."}</p>
        </div>
        <div className="flex flex-wrap gap-2"><Link href={base} className="portal-secondary">Preview listing</Link><Link href={`${base}/edit`} className="portal-primary">{published ? "Edit course details" : "Edit details and publish"}</Link></div>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        {tools.map(({ href, title, action, description, icon: Icon }) => <section className="portal-surface course-admin-tool flex flex-col items-start gap-3 p-5 sm:p-6" key={title}>
          <span className="course-icon"><Icon size={20} aria-hidden="true" /></span>
          <div className="flex-1"><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1 text-sm text-ink-muted">{description}</p></div>
          <Link href={href} className="portal-secondary">{action} <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>)}
      </div>
    </div>;
  }

  const live = next && next.startsAt <= now;
  const meetingLink = next?.meetingLink || course.meetingLink;
  const step = courseEnrollmentStep(id, enrollment?.status);
  return <div className="mx-auto max-w-7xl space-y-5">
    {header}
    {next && <CourseScheduleRefresh windows={[{ startsAt: next.startsAt.toISOString(), endsAt: next.endsAt.toISOString() }]} />}
    <ShortCourseWorkspaceNav courseId={id} active="classroom" isAdmin={false} hasAccess />

    <div className="student-workflow-grid">
      <section className="portal-surface course-next-class space-y-4 p-5 sm:p-7" aria-labelledby="classroom-next">
        <div className="flex flex-wrap items-center gap-3">
          <span className="course-icon"><Video size={20} aria-hidden="true" /></span>
          <h2 id="classroom-next" className="text-xl font-semibold">{live ? "Class in progress" : "Next class"}</h2>
          {live && <Badge tone="green">Live now</Badge>}
        </div>
        {next ? <div className="space-y-1">
          <p className="font-semibold">{next.title}</p>
          <p className="text-sm text-ink-muted"><time dateTime={next.startsAt.toISOString()}>{formatInTimeZone(next.startsAt, next.timeZone)}</time> · {next.timeZone}</p>
          {!meetingLink && <p className="text-sm text-ink-muted">A meeting link has yet to be posted.</p>}
        </div> : <p className="text-sm text-ink-muted">There are no upcoming sessions on the schedule.</p>}
        <div className="flex flex-wrap gap-2">
          {meetingLink && <a href={meetingLink} target="_blank" rel="noreferrer" className="portal-primary">{next ? live ? "Join live class" : "Join next class" : "Open course meeting"} <span className="sr-only">(opens in a new tab)</span></a>}
          <Link href={base + "/classroom/sessions"} className="portal-secondary">View schedule</Link>
        </div>
      </section>

      <aside className="student-workflow-aside" aria-label="Your enrollment">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Your enrollment</h2>{step.status && <Badge tone={step.tone}>{step.status}</Badge>}</div>
        <p className="text-sm text-ink-muted">{upcomingCount} upcoming {upcomingCount === 1 ? "class" : "classes"} · {materialCount} published {materialCount === 1 ? "resource" : "resources"}</p>
        {enrollment?.status === "enrolled" && <Link href={`${base}/enroll/confirmation`} className="portal-secondary">Manage enrollment</Link>}
      </aside>
    </div>

    <section className="portal-surface p-5 sm:p-7" aria-labelledby="recent-course-materials">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="recent-course-materials" className="text-xl font-semibold">Latest learning materials</h2><Link href={`${base}/classroom/materials`} className="portal-secondary">All materials <ArrowRight size={16} aria-hidden="true" /></Link></div>
      {materials.length ? <ul className="mt-3 divide-y divide-line">{materials.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0"><p className="break-words font-semibold">{item.title}</p><p className="break-words text-sm text-ink-muted">{item.topic ? `${item.topic} · ` : ""}{item.fileName}</p></div>
        <a className="portal-secondary" href={"/api/short-courses/" + encodeURIComponent(id) + "/materials/" + encodeURIComponent(item.id)} aria-label={"Download " + item.title}><Download size={16} aria-hidden="true" /> Download</a>
      </li>)}</ul> : <p className="mt-2 text-sm text-ink-muted">Files will appear here when your course team publishes them.</p>}
    </section>
  </div>;
}
