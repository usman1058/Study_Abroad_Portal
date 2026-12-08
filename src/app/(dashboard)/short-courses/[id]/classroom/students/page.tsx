import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getShortCourse } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";
import { formatDate, fullName } from "@/lib/utils";
import { ShortCourseWorkspaceNav, CourseSectionHeader, EmptyClassroom } from "@/components/short-course-workspace-nav";
import { courseEnrollmentStep, trackedCourseStatuses } from "@/lib/short-course-workflow";
import { MarkCourseCompleted } from "@/components/mark-course-completed";

export const metadata = { title: "Course students" };

export default async function ShortCourseStudentsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/short-courses/" + encodeURIComponent(id));
  const course = await getShortCourse(id);
  if (!course) notFound();
  const { status } = await searchParams;
  const statusFilter = trackedCourseStatuses.find((value) => value === status);
  const roster = await prisma.shortCourseEnrollment.findMany({
    where: { shortCourseId: id, status: statusFilter },
    orderBy: [{ enrolledAt: "desc" }, { id: "asc" }],
    select: { id: true, status: true, enrolledAt: true, student: { select: { id: true, firstName: true, lastName: true, email: true } } },
  });

  return <div className="mx-auto max-w-7xl space-y-5">
    <CourseSectionHeader eyebrow="Classroom management" title="Student roster" description={"Review enrollments and record course completion for " + course.title + "."} />
    <ShortCourseWorkspaceNav courseId={id} active="students" isAdmin />
    <form className="portal-surface flex flex-wrap items-end gap-3 p-4">
      <label className="course-filter basis-48">Enrollment status<select name="status" className="course-field" defaultValue={statusFilter ?? ""}>
        <option value="">All statuses</option>{trackedCourseStatuses.map((value) => <option key={value} value={value}>{courseEnrollmentStep(id, value).status}</option>)}
      </select></label>
      <button className="portal-primary">Filter roster</button><Link href={"/short-courses/reviews?course=" + encodeURIComponent(id)} className="portal-secondary">Review course receipts</Link>
    </form>
    <section className="space-y-3" aria-labelledby="course-roster">
      <h2 id="course-roster" className="text-lg font-semibold">{roster.length} {roster.length === 1 ? "student" : "students"}</h2>
      {roster.length ? <ul className="portal-surface divide-y divide-line px-4 sm:px-5">
        {roster.map((entry) => {
          const name = fullName(entry.student);
          const step = courseEnrollmentStep(id, entry.status);
          return <li key={entry.id} className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,.75fr)_minmax(0,.8fr)] lg:items-start">
            <div className="min-w-0"><Link className="font-semibold underline underline-offset-4" href={"/users/" + entry.student.id}>{name}</Link><p className="text-sm text-ink-muted">{entry.student.email}</p></div>
            <div>{step.status && <Badge tone={step.tone}>{step.status}</Badge>}<p className="mt-1 text-xs text-ink-muted">Joined {formatDate(entry.enrolledAt)}</p></div>
            {entry.status === "enrolled" && <MarkCourseCompleted enrollmentId={entry.id} studentName={name} />}
          </li>;
        })}
      </ul> : <EmptyClassroom title={statusFilter ? "No students with this status" : "No enrollments yet"} description={statusFilter ? "Choose another status to see more students." : "Students appear here as they enroll."} />}
    </section>
  </div>;
}
