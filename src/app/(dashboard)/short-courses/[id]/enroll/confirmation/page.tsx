import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CreditCard, FileCheck2, MessageSquare } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { FeeDisplay } from "@/components/currency";
import { UploadReceipt } from "@/components/upload-receipt";
import { Badge } from "@/components/ui/badge";
import { CourseSectionHeader } from "@/components/short-course-workspace-nav";
import { CancelCourseEnrollment } from "@/components/cancel-course-enrollment";
import { canCancelCourse, canEnterClassroom, courseEnrollmentStep, myShortCoursesHref, shortCourseReceiptHref } from "@/lib/short-course-workflow";
import { toNum } from "@/lib/utils";

export const metadata = { title: "Enrollment status" };

export default async function ShortCourseEnrollmentConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const base = "/short-courses/" + encodeURIComponent(id);
  if (user.role !== "STUDENT") redirect(base);
  const enrollment = await prisma.shortCourseEnrollment.findUnique({
    where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } },
    include: { shortCourse: { select: { title: true, provider: true, fee: true, paymentType: true, bankDetails: true } } },
  });
  if (!enrollment || ["interested", "withdrawn"].includes(enrollment.status)) redirect(base + "/enroll");

  const { shortCourse: course, status } = enrollment;
  const step = courseEnrollmentStep(id, status);
  const paymentDue = status === "pending_payment" || status === "rejected";
  const approved = canEnterClassroom(status);
  const paid = course.paymentType !== "FREE";
  const fee = toNum(course.fee);
  const steps = paid ? ["Request", "Receipt", "Review", "Classroom"] : ["Request", "Classroom"];
  const current = approved ? steps.length - 1 : status === "pending_approval" ? 2 : 1;
  const title = status === "completed" ? "Course completed" : approved ? "Your place is approved" : status === "pending_approval"
    ? "Your receipt is being reviewed" : status === "rejected" ? "Your receipt needs an update" : "Your request was received";
  const description = status === "completed" ? "Your enrollment record and classroom resources remain available."
    : approved ? "Open the classroom to find your schedule and course materials."
      : status === "pending_approval" ? "You can check your status here while staff review the receipt."
        : status === "rejected" ? "Upload a replacement receipt to send it back for review."
          : "Your request is saved. Follow the payment instructions to confirm your place.";

  return <div className="mx-auto max-w-5xl space-y-5">
    <nav aria-label="Back to courses" className="flex flex-wrap gap-2"><Link className="portal-secondary" href={base}>Course overview</Link><Link className="portal-secondary" href={myShortCoursesHref}>My learning</Link></nav>
    <CourseSectionHeader eyebrow={course.title} title={title} description={description} />

    <ol aria-label="Enrollment progress" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {steps.map((label, index) => <li key={label} aria-current={index === current ? "step" : undefined} className={"portal-surface p-3 text-sm " + (index === current ? "border-brand-500 font-semibold" : "text-ink-muted")}>
        <span className="mr-2 tabular-nums">{index + 1}.</span>{label}{index < current && <span className="sr-only">, complete</span>}
      </li>)}
    </ol>

    <div className="student-workflow-grid">
      <div className="min-w-0 space-y-4">
        {paymentDue && <section aria-labelledby="course-payment" className="portal-surface space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-3"><span className="course-icon"><CreditCard size={20} aria-hidden="true" /></span><h2 id="course-payment" className="text-xl font-semibold">Payment and receipt</h2></div>
          <dl className="rounded-lg bg-canvas-subtle p-4">
            <dt className="text-sm text-ink-muted">Course fee</dt><dd className="mt-1 text-lg font-semibold">{fee > 0 ? <FeeDisplay amount={fee} /> : "Ask the provider"}</dd>
          </dl>
          <div><h3 className="font-semibold">Payment instructions</h3>
            {course.bankDetails?.trim()
              ? <p className="mt-2 whitespace-pre-wrap rounded-lg border border-line p-4 text-sm leading-6">{course.bankDetails}</p>
              : <div className="mt-2 rounded-lg bg-canvas-subtle p-4 text-sm leading-6"><p>Payment instructions are unavailable. Ask support to confirm how to pay before sending money.</p><Link href="/messages" className="portal-secondary mt-3"><MessageSquare size={16} aria-hidden="true" /> Contact support</Link></div>}
          </div>
          <div className="border-t border-line pt-4">
            <h3 className="mb-2 font-semibold">{status === "rejected" ? "Upload a replacement receipt" : "Upload your payment receipt"}</h3>
            <p className="mb-3 text-sm text-ink-muted">After paying, upload a screenshot or photo of your receipt. Staff will review it to confirm classroom access.</p>
            <UploadReceipt shortCourseId={id} />
          </div>
        </section>}

        {status === "pending_approval" && <section className="portal-surface space-y-3 p-5">
          <h2 className="text-lg font-semibold">Receipt submitted</h2><p className="text-sm leading-6 text-ink-muted">Staff will send their decision to <strong className="break-all">{user.email}</strong>. You can return to My learning to check the status.</p>
          {enrollment.receiptUrl && <a href={shortCourseReceiptHref(id, enrollment.id)} target="_blank" rel="noreferrer" className="portal-secondary"><FileCheck2 size={16} aria-hidden="true" /> View receipt <span className="sr-only">(opens in a new tab)</span></a>}
        </section>}

        {approved && <section className="portal-surface flex flex-wrap items-center justify-between gap-4 p-5">
          <div><h2 className="text-lg font-semibold">Classroom access</h2><p className="mt-1 text-sm text-ink-muted">Open your schedule and published learning materials.</p></div>
          <Link href={step.href} className="portal-primary">{step.label} <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>}

        {canCancelCourse(status) && <CancelCourseEnrollment courseId={id} enrolled={status === "enrolled"} />}
      </div>

      <aside className="student-workflow-aside" aria-label="Enrollment summary">
        <h2 className="text-lg font-semibold">Enrollment summary</h2>
        <div><p className="font-semibold">{course.title}</p><p className="text-sm text-ink-muted">{course.provider}</p></div>
        {step.status && <div><Badge tone={step.tone}>{step.status}</Badge></div>}
        <p className="border-t border-line pt-3 text-xs text-ink-muted">Reference <span className="block break-all font-mono">{enrollment.id}</span></p>
      </aside>
    </div>
  </div>;
}
