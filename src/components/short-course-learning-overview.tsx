import Link from "next/link";
import { ArrowRight, CalendarDays, Video, WalletCards } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatInTimeZone } from "@/lib/time-zones";
import { courseEnrollmentStep } from "@/lib/short-course-workflow";

export async function ShortCourseLearningOverview({ studentId }: { studentId: string }) {
  const now = new Date();
  const [sessions, attentionCount, reviewCount] = await Promise.all([
    prisma.shortCourseSession.findMany({
      where: { endsAt: { gt: now }, shortCourse: { enrollments: { some: { studentId, status: "enrolled" } } } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      take: 4,
      select: { id: true, title: true, startsAt: true, timeZone: true, meetingLink: true, shortCourse: { select: { id: true, title: true, meetingLink: true } } },
    }),
    prisma.shortCourseEnrollment.count({ where: { studentId, OR: [
      { status: { in: ["pending_payment", "rejected"] } },
      { status: "interested", shortCourse: { status: "active" } },
    ] } }),
    prisma.shortCourseEnrollment.count({ where: { studentId, status: "pending_approval" } }),
  ]);

  return <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,0.36fr)]">
    <section aria-labelledby="learning-agenda" className="portal-surface p-5 sm:p-6">
      <div className="flex items-center gap-3"><span className="course-icon"><CalendarDays size={20} aria-hidden="true" /></span><h2 id="learning-agenda" className="text-xl font-semibold">Upcoming classes</h2></div>
      {sessions.length ? <ol className="mt-2 divide-y divide-line">
        {sessions.map((session) => {
          const meeting = session.meetingLink || session.shortCourse.meetingLink;
          const live = session.startsAt <= now;
          return <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <Link href={courseEnrollmentStep(session.shortCourse.id, "enrolled").href} className="course-title-link block break-words font-semibold">{session.title}</Link>
              <p className="break-words text-sm text-ink-muted">{session.shortCourse.title} · <time dateTime={session.startsAt.toISOString()}>{formatInTimeZone(session.startsAt, session.timeZone)}</time> ({session.timeZone})</p>
            </div>
            {meeting && <a href={meeting} target="_blank" rel="noreferrer" className="portal-secondary"><Video size={16} aria-hidden="true" />{live ? "Join live class" : "Join class"}<span className="sr-only"> — {session.title} (opens in a new tab)</span></a>}
          </li>;
        })}
      </ol> : <p className="mt-4 text-sm text-ink-muted">Your upcoming classes will appear here once you’re enrolled and class dates are posted.</p>}
    </section>
    <section aria-labelledby="learning-enrollment" className="portal-surface p-5 sm:p-6">
      <div className="flex items-center gap-3"><span className="course-icon"><WalletCards size={20} aria-hidden="true" /></span><h2 id="learning-enrollment" className="text-xl font-semibold">Enrollment</h2></div>
      <div className="mt-3 grid gap-1">
        {attentionCount > 0 && <Link href="/short-courses?view=mine&progress=attention#course-results-title" className="course-title-link flex min-h-11 items-center justify-between gap-3 font-semibold">Action needed ({attentionCount}) <ArrowRight size={16} aria-hidden="true" /></Link>}
        {reviewCount > 0 && <Link href="/short-courses?view=mine&progress=review#course-results-title" className="course-title-link flex min-h-11 items-center justify-between gap-3 font-semibold">Receipts in review ({reviewCount}) <ArrowRight size={16} aria-hidden="true" /></Link>}
        {!attentionCount && !reviewCount && <p className="text-sm text-ink-muted">You have no pending enrollment steps.</p>}
      </div>
    </section>
  </div>;
}
