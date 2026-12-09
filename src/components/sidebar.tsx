"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Home,
  FileText,
  FilePlus,
  Users,
  GraduationCap,
  BookOpen,
  Search,
  ClipboardList,
  Network,
  Percent,
  Wallet,
  ShieldCheck,
  BarChart3,
  ClipboardCheck,
  Star,
  Folder,
  MessageSquare,
  CreditCard,
  User,
  Settings,
  Globe, PanelLeftClose, PanelLeftOpen,
  Building2,
  MessageCircle,
  Megaphone,
  Newspaper,
  type LucideIcon,
} from "lucide-react";
import type { Section } from "@/lib/permissions";
import { ROLE_LABELS } from "@/lib/constants";
import type { Role } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";
import { useLang } from "@/components/providers";
import { myShortCoursesHref } from "@/lib/short-course-workflow";

const ICONS: Record<string, LucideIcon> = {
  home: Home,
  megaphone: Megaphone,
  newspaper: Newspaper,
  file: FileText,
  filePlus: FilePlus,
  users: Users,
  graduation: GraduationCap,
  book: BookOpen,
  search: Search,
  clipboard: ClipboardList,
  network: Network,
  percent: Percent,
  wallet: Wallet,
  shield: ShieldCheck,
  chart: BarChart3,
  form: ClipboardCheck,
  star: Star,
  folder: Folder,
  message: MessageSquare,
  credit: CreditCard,
  user: User,
  settings: Settings,
  globe: Globe,
  building: Building2,
};

const studentShortcuts = [
  { key: "home", label: "Home" },
  { key: "programs", label: "Programs" },
  { key: "my-applications", label: "Applications" },
  { key: "short-courses", label: "Learning" },
  { key: "messages", label: "Messages" },
];

const adminShortcuts = [
  { key: "home", label: "Home" },
  { key: "application", label: "Applications" },
  { key: "users", label: "Users" },
  { key: "messages", label: "Messages" },
];

export function WorkspaceQuickNav({ sections, role }: { sections: Section[]; role: Role }) {
  const pathname = usePathname();
  const { t } = useLang();

  const shortcuts = role === "PLATFORM_STAFF" ? sections : role === "STUDENT" ? studentShortcuts : adminShortcuts.map((item) => {
    if (item.key !== "users") return item;
    if ((role === "MANAGER" || role === "AGENCY")) return { key: "users", label: "People" };
    if (role === "COUNSELOR") return { key: "documents", label: "Documents" };
    return item;
  });
  const label = role === "STUDENT" ? "Student shortcuts" : role === "SUPER_ADMIN" ? "Admin shortcuts" : role === "PLATFORM_STAFF" ? "Staff shortcuts" : (role === "MANAGER" || role === "AGENCY") ? "Agency owner shortcuts" : "Consultant shortcuts";
  return <nav className="student-quick-nav lg:hidden" aria-label={label}>
    {shortcuts.map(({ key, label }) => {
      const section = sections.find((item) => item.key === key);
      if (!section) return null;
      const Icon = ICONS[section.icon] ?? FileText;
      const active = pathname === section.href || pathname.startsWith(`${section.href}/`) || (key === "my-applications" && pathname === "/apply");
      return <Link key={key} href={role === "STUDENT" && key === "short-courses" ? myShortCoursesHref : section.href} aria-current={active ? "page" : undefined}>
        <Icon aria-hidden="true" />
        <span>{t(label)}</span>
      </Link>;
    })}
  </nav>;
}

export function Sidebar({
  sections,
  role,
  userName,
  mobile = false,
  onClose,
  collapsed = false,
  onToggleCollapsed,
}: { sections: Section[]; role: Role; userName: string; mobile?: boolean; onClose?: () => void; collapsed?: boolean; onToggleCollapsed?: () => void }) {
  const pathname = usePathname();
  const { t } = useLang();
  const [whatsappNumber, setWhatsappNumber] = useState("");
  useEffect(() => {
    let active = true;
    const refreshWhatsApp = () => {
      fetch("/api/portal-settings", { cache: "no-store" })
        .then((response) => response.json())
        .then((json) => {
          if (active) setWhatsappNumber((json?.data?.whatsappNumber ?? "").replace(/\D/g, ""));
        })
        .catch(() => { if (active) setWhatsappNumber(""); });
    };
    refreshWhatsApp();
    window.addEventListener("focus", refreshWhatsApp);
    window.addEventListener("portal-contact-settings-updated", refreshWhatsApp);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshWhatsApp);
      window.removeEventListener("portal-contact-settings-updated", refreshWhatsApp);
    };
  }, []);


  const staff = ["AGENCY", "MANAGER", "COUNSELOR"].includes(role);
  const groups = (role === "STUDENT" ? [
    { label: "", keys: ["home"] },
    { label: "Applications", keys: ["my-applications", "apply", "documents", "my-shortlist"] },
    { label: "Explore", keys: ["programs", "scholarships", "short-courses"] },
    { label: "Help and account", keys: ["messages", "support", "profile", "settings"] },
  ] : [
    { label: "", keys: ["home"] },
    { label: "Cases", keys: ["application", ...(staff ? ["users"] : []), "documents", "messages", "support", "visitor-form"] },
    { label: "Catalog", keys: ["programs", "universities", "scholarships", "short-courses", "search", "my-shortlist"] },
    { label: "Finance", keys: ["payments", "transaction", "partner-commissions", "reports"] },
    { label: staff ? "Account" : "Administration", keys: [...(staff ? [] : ["users", "staff-management"]), "blog", "advertisements", "profile", "settings"] },
  ]).map(({ label, keys }) => ({
    label,
    items: keys.flatMap((key) => sections.filter((section) => section.key === key)),
  })).filter(({ items }) => items.length > 0);

  return (
    <>
      <aside aria-label="Main navigation" className={cn(
        "flex flex-col border-r border-line bg-white dark:border-navy-800 dark:bg-navy-900",
        mobile ? "h-full" : "fixed inset-y-0 left-0 z-40 hidden lg:flex",
        !mobile && (collapsed ? "lg:w-16" : "lg:w-60")
      )}>
      <div className="relative flex h-16 shrink-0 items-center border-b border-line dark:border-navy-800"><Link href={sections.find(({ key }) => key === "home")?.href ?? "/home"} onClick={onClose} aria-label="CheckMyUni workspace home" className={cn("flex h-full flex-1 items-center px-4 hover:bg-canvas-subtle dark:hover:bg-navy-800", collapsed && "lg:justify-center lg:px-0")}>
        <Image src="/checkmyuni-full-logo.png" alt="" aria-hidden="true" width={76} height={57} priority unoptimized className={cn("h-auto w-[4.75rem] shrink-0 dark:rounded-md dark:bg-[#f8f6ee] dark:p-1", collapsed && "lg:w-12")} />
      </Link>{onToggleCollapsed && <button type="button" onClick={onToggleCollapsed} className="absolute -right-3 top-5 hidden h-6 w-6 items-center justify-center rounded-full border border-line-strong bg-white text-navy-700 shadow-sm hover:bg-brand-50 hover:text-brand-800 dark:border-navy-600 dark:bg-navy-800 dark:text-navy-200 dark:hover:bg-navy-700 dark:hover:text-white lg:flex" aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>{collapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}</button>}</div>

      <nav aria-label="Workspace sections" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-2">
        {groups.map(({ label, items }) => (
          <div key={label || "home"} className="space-y-0.5">
            {label && <h2 className={cn("px-3 pb-1 pt-1 text-xs font-semibold text-ink-muted", collapsed && "lg:sr-only")}>{t(label)}</h2>}
            {items.map((section) => {
          const Icon = ICONS[section.icon] ?? FileText;
          const active = pathname === section.href || pathname.startsWith(`${section.href}/`);
          const label = staff && section.key === "users" ? ((role === "MANAGER" || role === "AGENCY") ? "People" : "My students") : section.label;
          return (
            <Link
              key={section.key}
              href={role === "STUDENT" && section.key === "short-courses" ? myShortCoursesHref : section.href}
              onClick={onClose}
              aria-current={active ? "page" : undefined}
              aria-label={t(label)}
              title={collapsed ? t(label) : undefined}
              className={cn(
                "flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                collapsed && "lg:justify-center lg:px-2",
                active
                  ? "bg-brand-100 font-semibold text-brand-800 dark:bg-brand-900 dark:text-brand-100"
                  : "text-navy-700 hover:bg-brand-50 hover:text-brand-900 dark:text-navy-200 dark:hover:bg-white/10 dark:hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className={cn("truncate", collapsed && "lg:hidden")}>{t(label)}</span>
            </Link>
          );
            })}
          </div>
        ))}
      </nav>

      <div className={cn("border-t border-line p-3 dark:border-navy-800", collapsed && "lg:px-2")}>
        {role !== "STUDENT" && whatsappNumber && (
          <a
            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent("CheckMyUni Portal")}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn("mb-2 flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 hover:text-emerald-950 dark:text-emerald-300 dark:hover:bg-white/5 dark:hover:text-emerald-200", collapsed && "lg:justify-center lg:px-2")}
            aria-label={t("WhatsApp quick launch")}
          >
            <MessageCircle className="h-4 w-4" />
            <span className={cn(collapsed && "lg:hidden")}>{t("WhatsApp quick launch")}</span>
          </a>
        )}
        <div className={cn("flex items-center gap-2 rounded-xl bg-canvas-subtle px-3 py-2.5 text-ink dark:bg-navy-800 dark:text-white", collapsed && "lg:justify-center lg:px-2")}>
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">
            {userName?.[0]?.toUpperCase() ?? "?"}
          </span>
          <span className={cn("truncate text-xs font-medium", collapsed && "lg:hidden")}>
            {userName} · {t(ROLE_LABELS[role])}
          </span>
        </div>
      </div>
      </aside>
    </>
  );
}
