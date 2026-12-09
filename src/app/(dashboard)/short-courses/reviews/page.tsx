import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { studentScopeWhere } from "@/lib/permissions";
import { ReceiptReview } from "@/components/receipt-review";
import { CourseSectionHeader } from "@/components/short-course-workspace-nav";
import { formatCurrency, formatDate, fullName, toNum } from "@/lib/utils";
import { FileCheck2 } from "lucide-react";
import { Pagination } from "@/components/pagination";
import { shortCourseReceiptHref } from "@/lib/short-course-workflow";

export const metadata = { title: "Short-course receipt review" };

export default async function ShortCourseReceiptReviewsPage({ searchParams }: { searchParams: Promise<{ course?: string; enrollment?: string; page?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role === "STUDENT") redirect("/short-courses");
  const params = await searchParams;
  const isAdmin = user.role === "SUPER_ADMIN";
  const courseId = typeof params.course === "string" ? params.course.slice(0, 64) : undefined;
  const enrollmentId = typeof params.enrollment === "string" ? params.enrollment.slice(0, 64) : undefined;
  const where = { status: "pending_approval" as const, student: studentScopeWhere(user), ...(courseId && { shortCourseId: courseId }), ...(enrollmentId && { id: enrollmentId }) };
  const pageSize = 20;
  const total = await prisma.shortCourseEnrollment.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(pageCount, Math.max(1, Number.parseInt(params.page ?? "", 10) || 1));
  const rows = await prisma.shortCourseEnrollment.findMany({
      where,
      include: {
        student: { select: { id: true, firstName: true, lastName: true, email: true } },
        shortCourse: { select: { id: true, title: true, fee: true } },
      },
      orderBy: [{ enrolledAt: "asc" }, { id: "asc" }],
      take: pageSize,
      skip: (page - 1) * pageSize,
  });
  return <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
    <CourseSectionHeader back={isAdmin ? "admin" : "catalog"} eyebrow="Short courses" title="Payment receipts" description="Check each receipt against the course fee. Approval opens the classroom. A rejected receipt can be replaced by the student." />
    <section aria-labelledby="receipt-queue" className="portal-surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas-subtle p-4 sm:p-5">
        <h2 id="receipt-queue" className="text-lg font-semibold">{total} {total === 1 ? "receipt" : "receipts"} awaiting review</h2>
        {(courseId || enrollmentId) && <div className="flex flex-wrap gap-2">{isAdmin && courseId && <Link href={`/short-courses/${encodeURIComponent(courseId)}/classroom`} className="portal-secondary">Course dashboard</Link>}<Link href="/short-courses/reviews" className="portal-secondary">All course receipts</Link></div>}
      </div>
      {rows.length ? <div className="divide-y divide-line px-4 sm:px-5">{rows.map((review) => {
        const name = fullName(review.student);
        return <article key={review.id} className="grid gap-4 py-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] xl:items-center sm:py-5">
          <div className="flex min-w-0 items-start gap-3"><span className="course-icon"><FileCheck2 size={20} aria-hidden="true" /></span><div className="min-w-0"><h3 className="break-words font-semibold">{name}</h3><p className="break-all text-sm text-ink-muted">{review.student.email}</p><p className="mt-1 text-xs text-ink-muted">Enrollment requested {formatDate(review.enrolledAt)}</p></div></div>
          <div className="min-w-0"><Link href={`/short-courses/${review.shortCourse.id}${isAdmin ? "/classroom" : ""}`} className="course-title-link break-words text-sm font-semibold">{review.shortCourse.title}</Link><p className="mt-1 text-sm text-ink-muted">Course fee {toNum(review.shortCourse.fee) > 0 ? `${formatCurrency(toNum(review.shortCourse.fee), "MYR")} MYR` : "set by the provider"}</p><p className="mt-1 break-all text-xs text-ink-muted">Enrollment {review.id}</p></div>
          <div className="flex flex-wrap items-center gap-2"><a href={shortCourseReceiptHref(review.shortCourse.id, review.id)} target="_blank" rel="noreferrer" className="portal-secondary">Open receipt<span className="sr-only"> (opens in a new tab)</span></a><ReceiptReview enrollmentId={review.id} studentName={name} /></div>
        </article>;
      })}</div> : <div className="px-5 py-12 text-center"><FileCheck2 className="mx-auto h-8 w-8 text-ink-muted" aria-hidden="true" /><h3 className="mt-3 font-semibold">Inbox is clear</h3><p className="mt-1 text-sm text-ink-muted">New receipt uploads will appear here for review.</p></div>}
      {pageCount > 1 && <div className="border-t border-line p-4"><Pagination page={page} pageCount={pageCount} total={total} pageSize={pageSize} basePath="/short-courses/reviews" query={{ course: courseId }} label="Receipt review pages" numbered /></div>}
    </section>
  </div>;
}
