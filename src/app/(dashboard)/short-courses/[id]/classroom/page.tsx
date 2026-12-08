import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, BookOpen, CalendarDays, Download, Users, Video } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getShortCourse } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";
import { CourseAccessNotice, CourseSectionHeader, ShortCourseWorkspaceNav } from "@/components/short-course-workspace-nav";
import { canEnterClassroom, courseEnrollmentStep, myShortCoursesHref } from "@/lib/short-course-workflow";
import { formatInTimeZone } from "@/lib/time-zones";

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
  const header = <CourseSectionHeader eyebrow={isAdmin ? "Classroom management" : "Your classroom"} title={course.title}
    description={isAdmin ? "Manage the schedule, publish study materials, and track your students’ enrollment." : "Find your next class and the latest resources from your course team."} />;

  if (!isAdmin && !hasAccess) return <div className="mx-auto max-w-7xl space-y-5">
    {header}
    <ShortCourseWorkspaceNav courseId={id} active="classroom" isAdmin={false} canPreviewSchedule />
    <CourseAccessNotice courseId={id} status={enrollment?.status} description="Classroom access opens after enrollment is confirmed." />
  </div>;

  const now = new Date();
  const sessionWhere = { shortCourseId: id, endsAt: { gt: now } };
  const [next, upcomingCount, materials, materialCount, rosterCount] = await Promise.all([
    prisma.shortCourseSession.findFirst({ where: sessionWhere, orderBy: [{ startsAt: "asc" }, { id: "asc" }], select: { title: true, startsAt: true, timeZone: true, meetingLink: true } }),
    prisma.shortCourseSession.count({ where: sessionWhere }),
    prisma.shortCourseMaterial.findMany({ where: { shortCourseId: id, published: true }, orderBy: { createdAt: "desc" }, take: 3, select: { id: true, title: true, fileName: true } }),
    prisma.shortCourseMaterial.count({ where: { shortCourseId: id, ...(isAdmin ? {} : { published: true }) } }),
    isAdmin ? prisma.shortCourseEnrollment.count({ where: { shortCourseId: id } }) : 0,
  ]);
  const live = next && next.startsAt <= now;
  const meetingLink = next?.meetingLink || course.meetingLink;
  const step = courseEnrollmentStep(id, enrollment?.status);
  const sections = [
    { href: base + "/classroom/sessions", label: "Class schedule", count: upcomingCount, detail: "Upcoming or in progress", icon: CalendarDays },
    { href: base + "/classroom/materials", label: "Learning materials", count: materialCount, detail: isAdmin ? "Draft and published resources" : "Published resources", icon: BookOpen },
    ...(isAdmin ? [{ href: base + "/classroom/students", label: "Student roster", count: rosterCount, detail: "Enrollment records", icon: Users }] : []),
  ];

  return <div className="mx-auto max-w-7xl space-y-5">
    {!isAdmin && <Link href={myShortCoursesHref} className="portal-secondary">Back to My learning</Link>}
    {header}
    <ShortCourseWorkspaceNav courseId={id} active="classroom" isAdmin={isAdmin} hasAccess={hasAccess} />

    <div className="student-workflow-grid">
      <section className="portal-surface space-y-4 p-5 sm:p-7" aria-labelledby="classroom-next">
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

      <aside className="student-workflow-aside" aria-label="Classroom shortcuts">
        {step.status && <div><Badge tone={step.tone}>{step.status}</Badge></div>}
        {sections.map(({ href, label, count, detail, icon: Icon }) => <Link key={href} href={href} className="student-lift group flex items-center gap-3 rounded-lg border border-line p-3 hover:border-brand-500 hover:bg-canvas-subtle">
          <Icon className="shrink-0" size={19} aria-hidden="true" />
          <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="block text-sm text-ink-muted">{count} · {detail}</span></span>
          <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
        </Link>)}
      </aside>
    </div>

    <section className="portal-surface p-5 sm:p-7" aria-labelledby="recent-course-materials">
      <h2 id="recent-course-materials" className="text-xl font-semibold">Recently published materials</h2>
      {materials.length ? <ul className="mt-3 divide-y divide-line">{materials.map((item) => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0"><p className="font-semibold">{item.title}</p><p className="text-sm text-ink-muted">{item.fileName}</p></div>
        <a className="portal-secondary" href={"/api/short-courses/" + encodeURIComponent(id) + "/materials/" + encodeURIComponent(item.id)} aria-label={"Download " + item.title}><Download size={16} aria-hidden="true" /> Download</a>
      </li>)}</ul> : <p className="mt-2 text-sm text-ink-muted">{isAdmin ? "Publish a resource from Learning materials to make it available to learners." : "Your course team has yet to publish learning materials."}</p>}
    </section>
  </div>;
}
