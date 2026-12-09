import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/session";
import { getShortCourse } from "@/lib/queries";
import { ShortCourseWorkspaceNav } from "@/components/short-course-workspace-nav";
import { ShortCourseForm } from "@/components/short-course-form";
import { DeleteButton } from "@/components/delete-button";

export const metadata = { title: "Edit short course" };

export default async function EditShortCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/short-courses");
  const { id } = await params;
  const course = await getShortCourse(id);
  if (!course) notFound();
  return <div className="mx-auto max-w-4xl space-y-5">
    <nav aria-label="Breadcrumb" className="text-sm text-ink-muted"><Link href="/short-courses" className="course-title-link inline-flex min-h-11 items-center">Manage courses</Link><span aria-hidden="true"> / </span><Link href={`/short-courses/${course.id}/classroom`} className="course-title-link inline-flex min-h-11 items-center break-words">{course.title}</Link></nav>
    <ShortCourseWorkspaceNav courseId={id} active="edit" isAdmin />
    <ShortCourseForm standalone initial={{
      id: course.id, title: course.title, provider: course.provider, category: course.category,
      duration: course.duration, startDates: course.startDates, fee: String(course.fee),
      deliveryMode: course.deliveryMode, classSchedule: course.classSchedule, meetingLink: course.meetingLink,
      prerequisites: course.prerequisites, description: course.description, linkedProgramId: course.linkedProgram?.id,
      linkedProgramLabel: course.linkedProgram ? `${course.linkedProgram.university?.name ?? ""} — ${course.linkedProgram.name}` : undefined,
      paymentType: course.paymentType as "FREE" | "PAID" | "OTHER", bankDetails: course.bankDetails ?? "",
      status: course.status as "draft" | "active",
    }} />
    <section className="portal-surface flex flex-wrap items-start justify-between gap-4 p-5" aria-labelledby="course-delete-heading">
      <div>
        <h2 id="course-delete-heading" className="text-lg font-semibold">Delete course</h2>
        <p className="mt-1 text-sm text-ink-muted">Permanently removes the course, its classroom and its enrollment records.</p>
      </div>
      <DeleteButton endpoint={`/api/short-courses/${encodeURIComponent(id)}`} itemName={course.title} label="Delete course" afterDeleteHref="/short-courses" />
    </section>
  </div>;
}
