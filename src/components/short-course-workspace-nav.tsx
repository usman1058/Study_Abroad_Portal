import Link from "next/link";
import { BookOpen, CalendarDays, GraduationCap, LayoutDashboard, Users, FileText } from "lucide-react";

const items = [
  { key: "overview", label: "Course overview", suffix: "", icon: LayoutDashboard },
  { key: "classroom", label: "Classroom", suffix: "/classroom", icon: GraduationCap },
  { key: "sessions", label: "Schedule", suffix: "/classroom/sessions", icon: CalendarDays },
  { key: "materials", label: "Materials", suffix: "/classroom/materials", icon: BookOpen },
  { key: "edit", label: "Course setup", suffix: "/edit", icon: FileText, adminOnly: true },
  { key: "students", label: "Students", suffix: "/classroom/students", icon: Users, adminOnly: true },
] as const;

export function ShortCourseWorkspaceNav({ courseId, active, isAdmin }: { courseId: string; active: string; isAdmin: boolean }) {
  return (
    <nav aria-label="Short course sections" className="flex flex-wrap gap-2 rounded-xl border border-line bg-white p-2 dark:border-navy-700 dark:bg-navy-900">
      {items.filter((item) => !("adminOnly" in item) || !item.adminOnly || isAdmin).map((item) => {
        const Icon = item.icon;
        const selected = active === item.key;
        return (
          <Link key={item.key} href={`/short-courses/${courseId}${item.suffix}`} aria-current={selected ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${selected ? "bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-100" : "text-ink-muted hover:bg-canvas-subtle hover:text-ink dark:hover:bg-navy-800 dark:hover:text-white"}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />{item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function CourseSectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <header data-student-page-heading className="rounded-xl border border-line bg-white px-5 py-6 dark:border-navy-700 dark:bg-navy-900 sm:px-7">
    <p className="text-sm font-semibold text-brand-700 dark:text-brand-200">{eyebrow}</p>
    <h1 className="mt-2 max-w-3xl text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted sm:text-base">{description}</p>
  </header>;
}

export function EmptyClassroom({ title, description }: { title: string; description: string }) {
  return <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-12 text-center dark:border-navy-700 dark:bg-navy-900">
    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-200"><FileText className="h-5 w-5" aria-hidden="true" /></span>
    <h2 className="mt-4 text-lg font-bold">{title}</h2><p className="mx-auto mt-1 max-w-lg text-sm leading-6 text-ink-muted">{description}</p>
  </div>;
}
