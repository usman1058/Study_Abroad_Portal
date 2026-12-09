import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getShortCourse } from "@/lib/queries";
import { ShortCourseStudio, type ShortCourseSessionInfo } from "@/components/short-course-studio";
import { ShortCourseWorkspaceNav, CourseAccessNotice, CourseSectionHeader, EmptyClassroom } from "@/components/short-course-workspace-nav";
import { AddCourseToCalendar } from "@/components/add-course-to-calendar";
import { CourseSessionCalendar } from "@/components/course-session-calendar";
import { canEnterClassroom } from "@/lib/short-course-workflow";
import { CourseScheduleRefresh } from "@/components/course-schedule-refresh";

export const metadata = { title: "Class schedule" };

export default async function ShortCourseSessionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect("/");
  const course = await getShortCourse(id);
  if (!course) notFound();
  const isAdmin = user.role === "SUPER_ADMIN";
  const enrollment = user.role === "STUDENT" ? await prisma.shortCourseEnrollment.findUnique({ where: { studentId_shortCourseId: { studentId: user.id, shortCourseId: id } }, select: { status: true } }) : null;
  if (course.status !== "active" && !isAdmin && !enrollment) notFound();
  if (!isAdmin && user.role !== "STUDENT") redirect(`/short-courses/${id}`);
  const hasClassAccess = canEnterClassroom(enrollment?.status);
  const sessionRows = await prisma.shortCourseSession.findMany({ where: { shortCourseId: id }, orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    select: { id: true, title: true, startsAt: true, endsAt: true, timeZone: true, meetingLink: isAdmin || hasClassAccess },
  });
  const sessions: ShortCourseSessionInfo[] = sessionRows.map((session) => ({ id: session.id, title: session.title, startsAt: session.startsAt.toISOString(), endsAt: session.endsAt.toISOString(), timeZone: session.timeZone, meetingLink: isAdmin ? session.meetingLink : hasClassAccess ? session.meetingLink || course.meetingLink : null }));
  const now = Date.now();
  return <div className="mx-auto max-w-7xl space-y-5 sm:space-y-6">
    <CourseSectionHeader back={isAdmin ? "admin" : hasClassAccess ? "student" : "catalog"} eyebrow={course.title} title="Class schedule" description={isAdmin ? "Set class times and meeting links, then review the schedule students will see." : "See upcoming and past classes in their scheduled time zones."} />
    <ShortCourseWorkspaceNav courseId={id} active="sessions" isAdmin={isAdmin} hasAccess={hasClassAccess} canPreviewSchedule />
    {isAdmin ? <><ShortCourseStudio courseId={id} sessions={sessions} materials={[]} view="sessions" hasCourseMeetingLink={Boolean(course.meetingLink)} />{sessions.length > 0 && <CourseSessionCalendar sessions={sessions} canJoin referenceTime={now} />}</> : <>
      {hasClassAccess && <CourseScheduleRefresh windows={sessions.map(({ startsAt, endsAt }) => ({ startsAt, endsAt }))} />}
      {!hasClassAccess && <CourseAccessNotice courseId={id} status={enrollment?.status} description="Meeting links become available after enrollment confirmation." />}
      {hasClassAccess && sessions.length > 0 && <div className="flex flex-wrap justify-end"><AddCourseToCalendar title={course.title} provider={course.provider} sessions={sessions} /></div>}
      {sessions.length ? <CourseSessionCalendar sessions={sessions} canJoin={hasClassAccess} referenceTime={now} /> : <EmptyClassroom title="No class dates yet" description="Your course team will publish the class schedule here when dates are confirmed." />}
    </>}
  </div>;
}
