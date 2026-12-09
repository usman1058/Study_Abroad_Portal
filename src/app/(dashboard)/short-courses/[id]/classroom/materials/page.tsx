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
    select: { id: true, title: true, description: true, topic: true, fileName: true, contentType: true, fileSize: true, published: true, createdAt: true },
  }) : [];
  const byTopic = Map.groupBy(rows, (item) => item.topic || null);
  const topics = [...byTopic.entries()].sort(([left], [right]) => {
    if (left === null) return 1;
    if (right === null) return -1;
    return left.localeCompare(right, "en", { numeric: true });
  });

  return <div className="mx-auto max-w-7xl space-y-5">
    <CourseSectionHeader back={isAdmin ? "admin" : hasAccess ? "student" : "catalog"} eyebrow={course.title} title="Materials"
      description={isAdmin ? "Upload study files, group them by topic, and publish them for enrolled students." : "Download the study files shared by your course team."} />
    <ShortCourseWorkspaceNav courseId={id} active="materials" isAdmin={isAdmin} hasAccess={hasAccess} canPreviewSchedule />
    {isAdmin ? <ShortCourseStudio courseId={id} sessions={[]} materials={rows.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() }))} view="materials" />
      : !hasAccess ? <CourseAccessNotice courseId={id} status={enrollment?.status} description="Materials unlock after your enrollment is confirmed." />
      : rows.length ? <div className="space-y-4">
        {topics.map(([topic, items], index) => <section key={topic ?? ""} aria-labelledby={`course-topic-${index}`} className="portal-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas-subtle px-4 py-3 sm:px-5"><h2 id={`course-topic-${index}`} className="break-words text-lg font-semibold">{topic ?? "General materials"}</h2><span className="text-sm text-ink-muted">{items.length} {items.length === 1 ? "file" : "files"}</span></div>
        <ul className="divide-y divide-line">{items.map((item) => <li key={item.id} className="flex min-w-0 flex-wrap items-start gap-3 p-4 sm:p-5">
          <span className="course-icon"><FileText size={20} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1 basis-40">
            <h3 className="break-words font-semibold">{item.title}</h3>
            <p className="mt-1 break-words text-sm text-ink-muted">{item.fileName} · {formatBytes(item.fileSize)}</p>
            <p className="mt-1 text-xs text-ink-muted">Added {formatDate(item.createdAt)}</p>
            {item.description && <p className="mt-2 text-sm leading-6 text-ink-muted">{item.description}</p>}
          </div>
          <a href={"/api/short-courses/" + encodeURIComponent(id) + "/materials/" + encodeURIComponent(item.id)} aria-label={"Download " + item.title} className="portal-secondary"><Download size={16} aria-hidden="true" /> Download</a>
        </li>)}</ul>
      </section>)}
      </div> : <EmptyClassroom title="No materials published yet" description="New study files will appear here when your course team publishes them." />}
  </div>;
}
