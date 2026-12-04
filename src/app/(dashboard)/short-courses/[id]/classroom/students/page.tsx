import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getShortCourse } from "@/lib/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, humanize } from "@/lib/utils";
import { ShortCourseWorkspaceNav, CourseSectionHeader, EmptyClassroom } from "@/components/short-course-workspace-nav";

export const metadata = { title: "Course students" };

const enrollmentStatuses = ["pending_payment", "pending_approval", "enrolled", "completed", "rejected"];

export default async function ShortCourseStudentsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect(`/short-courses/${id}`);
  const course = await getShortCourse(id);
  if (!course) notFound();
  const { status } = await searchParams;
  const statusFilter = status && enrollmentStatuses.includes(status) ? status : undefined;
  const roster = await prisma.shortCourseEnrollment.findMany({ where: { shortCourseId: id, status: statusFilter }, orderBy: { enrolledAt: "desc" }, select: { id: true, status: true, enrolledAt: true, student: { select: { id: true, firstName: true, lastName: true, email: true } } } });
  return <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
    <CourseSectionHeader eyebrow="Classroom · Admin" title="Student roster" description={`Enrollment progress and student contact records for ${course.title}.`} />
    <ShortCourseWorkspaceNav courseId={id} active="students" isAdmin />
    <form className="portal-surface flex flex-wrap items-end gap-3 p-4"><label className="grid gap-1 text-sm font-medium">Enrollment status<select name="status" defaultValue={statusFilter ?? ""} className="h-11 rounded-lg border border-line bg-white px-3 dark:bg-navy-900"><option value="">All statuses</option>{enrollmentStatuses.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}</select></label><button className="portal-primary">Filter roster</button><Link className="portal-secondary" href="/short-courses/reviews">Review receipts</Link></form>
    <Card className="border-line/80 shadow-sm dark:border-navy-700"><CardHeader><CardTitle>{roster.length} {roster.length === 1 ? "student" : "students"}</CardTitle><p className="text-sm text-ink-muted">Review payment, receipt, and enrollment status at a glance.</p></CardHeader><CardContent>
      {roster.length ? <><ul className="divide-y divide-line md:hidden">{roster.map((entry) => <li key={entry.id} className="space-y-2 py-3"><div className="flex flex-wrap items-center gap-2"><Link className="font-semibold underline" href={"/users/" + entry.student.id}>{entry.student.firstName} {entry.student.lastName}</Link><Badge>{humanize(entry.status)}</Badge></div><p className="break-all text-sm text-ink-muted">{entry.student.email}</p><p className="text-sm text-ink-muted">Joined {formatDate(entry.enrolledAt)}</p></li>)}</ul><div className="hidden overflow-x-auto rounded-xl border border-line dark:border-navy-700 md:block"><table className="w-full min-w-[680px] text-sm"><caption className="sr-only">Students enrolled in {course.title}</caption><thead className="bg-canvas-subtle text-left text-xs uppercase tracking-wide text-ink-muted dark:bg-navy-800"><tr><th scope="col" className="p-4">Student</th><th scope="col" className="p-4">Email</th><th scope="col" className="p-4">Enrollment</th><th scope="col" className="p-4">Joined</th><th scope="col" className="p-4">Profile</th></tr></thead><tbody className="divide-y divide-line dark:divide-navy-700">{roster.map((entry) => <tr key={entry.id} className="hover:bg-canvas-subtle/70 dark:hover:bg-navy-800/50"><td className="p-4 font-semibold">{entry.student.firstName} {entry.student.lastName}</td><td className="p-4 text-ink-muted">{entry.student.email}</td><td className="p-4"><Badge tone={entry.status === "enrolled" || entry.status === "completed" ? "green" : entry.status === "rejected" ? "red" : "amber"}>{humanize(entry.status)}</Badge></td><td className="p-4 text-ink-muted">{formatDate(entry.enrolledAt)}</td><td className="p-4"><Link href={`/users/${entry.student.id}`} className="font-semibold text-brand-700 underline-offset-2 hover:underline dark:text-brand-300">Open profile</Link></td></tr>)}</tbody></table></div></> : <EmptyClassroom title={statusFilter ? "No students with this status" : "No students enrolled yet"} description={statusFilter ? "Choose a different enrollment status to see more records." : "Student enrollment records will appear here as learners join the course."} />}
    </CardContent></Card>
  </div>;
}
