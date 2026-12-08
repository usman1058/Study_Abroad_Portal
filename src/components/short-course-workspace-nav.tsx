import Link from "next/link";
import { BookOpen, CalendarDays, GraduationCap, LayoutDashboard, Users, FileText } from "lucide-react";
import { courseEnrollmentStep } from "@/lib/short-course-workflow";

const items = [
  { key: "overview", label: "Course overview", suffix: "", icon: LayoutDashboard },
  { key: "classroom", label: "Classroom", suffix: "/classroom", icon: GraduationCap },
  { key: "sessions", label: "Schedule", suffix: "/classroom/sessions", icon: CalendarDays },
  { key: "materials", label: "Materials", suffix: "/classroom/materials", icon: BookOpen },
  { key: "edit", label: "Course setup", suffix: "/edit", icon: FileText, adminOnly: true },
  { key: "students", label: "Students", suffix: "/classroom/students", icon: Users, adminOnly: true },
] as const;

export function ShortCourseWorkspaceNav({ courseId, active, isAdmin, hasAccess = false, canPreviewSchedule = false }: {
  courseId: string; active: string; isAdmin: boolean; hasAccess?: boolean; canPreviewSchedule?: boolean;
}) {
  return (
    <nav aria-label="Short course sections" className="flex flex-wrap gap-2 rounded-xl border border-line bg-white p-2 dark:border-navy-700 dark:bg-navy-900">
      {items.filter((item) => isAdmin || (!("adminOnly" in item) && (
        item.key === "overview" || hasAccess || (item.key === "sessions" && canPreviewSchedule)
      ))).map((item) => {
        const Icon = item.icon;
        const selected = active === item.key;
        return (
          <Link key={item.key} href={`/short-courses/${courseId}${item.suffix}`} aria-current={selected ? "page" : undefined}
            className={`inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition ${selected ? "bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-100" : "text-ink-muted hover:bg-canvas-subtle hover:text-ink dark:hover:bg-navy-800 dark:hover:text-white"}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />{item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function CourseSectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header data-student-page-heading className="course-heading">
    <div>
      <p className="course-kicker">{eyebrow}</p>
      <h1 className="mt-2 max-w-3xl">{title}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted sm:text-base">{description}</p>
    </div>
  </header>;
}

export function EmptyClassroom({ title, description }: { title: string; description: string }) {
  return <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-12 text-center dark:border-navy-700 dark:bg-navy-900">
    <span className="course-icon mx-auto"><FileText className="h-5 w-5" aria-hidden="true" /></span>
    <h2 className="mt-4 text-lg font-bold">{title}</h2><p className="mx-auto mt-1 max-w-lg text-sm leading-6 text-ink-muted">{description}</p>
  </div>;
}

export function CourseAccessNotice({ courseId, status, description }: { courseId: string; status?: string; description: string }) {
  const step = courseEnrollmentStep(courseId, status);
  return <section className="portal-surface flex flex-wrap items-center justify-between gap-4 p-5">
    <div><h2 className="font-semibold">Classroom access</h2><p className="mt-1 text-sm text-ink-muted">{description}</p></div>
    <Link href={step.href} className="portal-primary">{step.label}</Link>
  </section>;
}
