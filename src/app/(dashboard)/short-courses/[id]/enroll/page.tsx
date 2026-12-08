import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CircleUserRound, ShieldCheck } from "lucide-react";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { FeeDisplay } from "@/components/currency";
import { ShortCourseEnrollmentSubmit } from "@/components/short-course-enrollment-submit";
import { CourseSectionHeader } from "@/components/short-course-workspace-nav";
import { humanize, toNum } from "@/lib/utils";

export const metadata = { title: "Enroll in a short course" };

export default async function ShortCourseEnrollPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const base = "/short-courses/" + encodeURIComponent(id);
  if (user.role !== "STUDENT") redirect(base);

  const [course, student, existing] = await Promise.all([
    prisma.shortCourse.findUnique({ where: { id }, select: { title: true, provider: true, fee: true, paymentType: true, status: true, duration: true, deliveryMode: true } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { firstName: true, lastName: true, email: true, phone: true, country: true } }),
    prisma.shortCourseEnrollment.findUnique({ where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } }, select: { status: true } }),
  ]);
  if (!course) notFound();
  if (existing && !["interested", "withdrawn"].includes(existing.status)) redirect(base + "/enroll/confirmation");
  if (course.status !== "active") notFound();
  if (!student) redirect("/");

  const paid = course.paymentType !== "FREE";
  const fee = toNum(course.fee);

  return <div className="mx-auto max-w-5xl space-y-5">
    <Link href={base} className="portal-secondary"><ArrowLeft size={16} aria-hidden="true" /> Back to course</Link>
    <CourseSectionHeader eyebrow="Short course enrollment" title={"Enroll in " + course.title} description="Review the details from your student profile and confirm your enrollment." />

    <div className="student-workflow-grid">
      <section className="portal-surface space-y-4 p-5 sm:p-7" aria-labelledby="enrollment-profile">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><span className="course-icon"><CircleUserRound size={20} aria-hidden="true" /></span><h2 id="enrollment-profile" className="text-xl font-semibold">Student details</h2></div>
          <Link href="/profile" className="portal-secondary">Edit profile</Link>
        </div>
        <dl className="grid gap-3 sm:grid-cols-2">
          {[
            { label: "Full name", value: (student.firstName + " " + student.lastName).trim() },
            { label: "Email", value: student.email },
            { label: "Phone", value: student.phone || "Not added" },
            { label: "Country", value: student.country || "Not added" },
          ].map(({ label, value }) => <div key={label} className="min-w-0 rounded-lg bg-canvas-subtle p-4">
            <dt className="text-xs font-semibold text-ink-muted">{label}</dt><dd className="mt-1 break-words font-semibold">{value}</dd>
          </div>)}
        </dl>
        <p className="flex items-start gap-2 text-sm text-ink-muted"><ShieldCheck size={17} className="mt-0.5 shrink-0" aria-hidden="true" /> Your enrollment uses the information already saved in your profile.</p>
      </section>

      <aside className="student-workflow-aside">
        <h2 className="text-xl font-semibold">Course summary</h2>
        <p className="text-sm text-ink-muted">{course.provider}</p>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3"><dt>Fee</dt><dd className="font-semibold">{paid ? fee > 0 ? <FeeDisplay amount={fee} /> : "Ask the provider" : "Free"}</dd></div>
          <div className="flex justify-between gap-3"><dt>Duration</dt><dd className="font-semibold">{course.duration}</dd></div>
          <div className="flex justify-between gap-3"><dt>Delivery</dt><dd className="font-semibold">{humanize(course.deliveryMode)}</dd></div>
        </dl>
        <p className="border-t border-line pt-3 text-sm leading-6 text-ink-muted">{paid
          ? "Next, you’ll see how to pay and submit a receipt. Classroom access opens after staff review."
          : "Confirming this free enrollment gives you classroom access straight away."}</p>
        <ShortCourseEnrollmentSubmit courseId={id} paid={paid} />
      </aside>
    </div>
  </div>;
}
