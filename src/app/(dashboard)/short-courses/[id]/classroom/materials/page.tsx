import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getShortCourse } from "@/lib/queries";
import { Download, FileText } from "lucide-react";
import { ShortCourseStudio } from "@/components/short-course-studio";
import { CourseAccessNotice, ShortCourseWorkspaceNav, CourseSectionHeader, EmptyClassroom } from "@/components/short-course-workspace-nav";
import { canEnterClassroom } from "@/lib/short-course-workflow";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Learning materials" };

function formatBytes(bytes: number) {
  return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

export default async function ShortCourseMaterialsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const course = await getShortCourse(id);
  if (!course) notFound();
  const isAdmin = user.role === "SUPER_ADMIN";
  const enrollment = user.role === "STUDENT" ? await prisma.shortCourseEnrollment.findUnique({
    where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
    select: { status: true },
  }) : null;
  if (course.status !== "active" && !isAdmin && !enrollment) notFound();
  if (!isAdmin && user.role !== "STUDENT") redirect("/short-courses/" + encodeURIComponent(id));
  const hasAccess = canEnterClassroom(enrollment?.status);
  const rows = isAdmin || hasAccess ? await prisma.shortCourseMaterial.findMany({
    where: { shortCourseId: id, ...(isAdmin ? {} : { published: true }) },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, title: true, description: true, fileName: true, contentType: true, fileSize: true, published: true, createdAt: true },
  }) : [];

  return <div className="mx-auto max-w-7xl space-y-5">
    <CourseSectionHeader eyebrow="Classroom" title={course.title + " materials"}
      description={isAdmin ? "Keep resources in draft while you prepare them, then publish them for enrolled students." : "Find and download the files shared by your course team."} />
    <ShortCourseWorkspaceNav courseId={id} active="materials" isAdmin={isAdmin} hasAccess={hasAccess} canPreviewSchedule />
    {isAdmin ? <ShortCourseStudio courseId={id} sessions={[]} materials={rows.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }))} view="materials" />
      : !hasAccess ? <CourseAccessNotice courseId={id} status={enrollment?.status} description="Materials unlock after your enrollment is confirmed." />
      : rows.length ? <section aria-labelledby="course-resources" className="space-y-3">
        <h2 id="course-resources" className="text-xl font-semibold">Learning resources <span className="ml-1 text-sm text-ink-muted">({rows.length})</span></h2>
        <ul className="grid gap-3 xl:grid-cols-2">{rows.map((item) => <li key={item.id} className="portal-surface flex min-w-0 flex-col items-start gap-3 p-4 sm:flex-row sm:p-5">
          <span className="course-icon"><FileText size={20} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <h3 className="break-words font-semibold">{item.title}</h3>
            <p className="mt-1 text-sm text-ink-muted">{item.fileName} · {formatBytes(item.fileSize)}</p>
            <p className="mt-1 text-xs text-ink-muted">Added {formatDate(item.createdAt)}</p>
            {item.description && <p className="mt-2 text-sm leading-6 text-ink-muted">{item.description}</p>}
            <a href={"/api/short-courses/" + encodeURIComponent(id) + "/materials/" + encodeURIComponent(item.id)} aria-label={"Download " + item.title} className="portal-secondary mt-3"><Download size={16} aria-hidden="true" /> Download</a>
          </div>
        </li>)}</ul>
      </section> : <EmptyClassroom title="No materials published yet" description="New study files will appear here when your course team publishes them." />}
  </div>;
}
