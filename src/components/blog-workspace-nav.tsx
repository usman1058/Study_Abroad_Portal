import Link from "next/link";
import { CalendarClock, Newspaper, Settings2, Sparkles } from "lucide-react";

const links = [
  { href: "/blog", label: "Articles", icon: Newspaper },
  { href: "/blog/schedule", label: "Publishing calendar", icon: CalendarClock },
  { href: "/blog/ai", label: "AI planner", icon: Sparkles },
  { href: "/blog/settings", label: "AI settings", icon: Settings2 },
];

export function BlogWorkspaceNav({ active }: { active: string }) {
  return <nav aria-label="Blog workspace" className="flex flex-wrap gap-2 rounded-2xl border border-line bg-white p-2 shadow-sm dark:border-navy-700 dark:bg-navy-900">
    {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={active === href ? "page" : undefined} className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${active === href ? "bg-brand-700 text-white shadow-sm" : "text-ink-muted hover:bg-canvas-subtle hover:text-ink dark:hover:bg-navy-800"}`}><Icon className="h-4 w-4" aria-hidden="true" />{label}</Link>)}
  </nav>;
}
