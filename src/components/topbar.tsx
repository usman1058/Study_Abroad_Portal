"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Bell, Sun, Moon, LogOut, CheckCheck, ExternalLink, House, Menu } from "lucide-react";
import { useTheme, useLang } from "@/components/providers";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/constants";
import type { Role } from "@/generated/prisma/client";
import { CurrencySwitcher } from "@/components/currency";

export function Topbar({ role, userName, userEmail, preferredCurrency = "MYR", onOpenNavigation, navigationTrigger, navigationOpen }: { role: Role; userName: string; userEmail: string; preferredCurrency?: string; onOpenNavigation?: () => void; navigationTrigger?: Ref<HTMLButtonElement>; navigationOpen?: boolean }) {
  const studentWorkspace = role === "STUDENT";
  const adminWorkspace = role === "SUPER_ADMIN";
  const platformStaff = role === "PLATFORM_STAFF";
  const redesignedWorkspace = studentWorkspace || adminWorkspace || platformStaff || ["AGENCY", "MANAGER", "COUNSELOR"].includes(role);
  const workspaceTitle = {
    STUDENT: "Student workspace",
    SUPER_ADMIN: "Admin workspace",
    MANAGER: "Agency owner workspace",
    COUNSELOR: "Consultant workspace",
    AGENCY: "Agency owner workspace", PLATFORM_STAFF: "Platform staff",
  }[role];
  const { theme, toggle } = useTheme();
  const { t } = useLang();
  const [unread, setUnread] = useState(0);
  const [openMenu, setOpenMenu] = useState(false);
  const [openNotifications, setOpenNotifications] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsTrigger = useRef<HTMLButtonElement>(null);
  const [notifications, setNotifications] = useState<{ id: string; title: string; body?: string | null; readAt?: string | null; createdAt: string; data?: { href?: string } | null }[]>([]);

  function notificationHref(n: (typeof notifications)[number]) {
    if (n.data?.href?.startsWith("/") && !n.data.href.startsWith("//")) return n.data.href;
    const data = n.data as (typeof n.data & { applicationId?: string; documentId?: string; studentId?: string; ticketId?: string }) | null;
    if (data?.ticketId) return `/support?ticket=${encodeURIComponent(data.ticketId)}`;
    if (data?.applicationId) return role === "STUDENT" ? `/my-applications/${encodeURIComponent(data.applicationId)}` : `/application/${encodeURIComponent(data.applicationId)}`;
    if (data?.documentId) return `/documents?document=${encodeURIComponent(data.documentId)}`;
    if (data?.studentId) return `/users/${encodeURIComponent(data.studentId)}`;
    if (n.title.toLowerCase().includes("message")) return "/messages";
    if (n.title.toLowerCase().includes("partner")) return "/users?role=AGENCY";
    return role === "STUDENT" ? "/student-home" : "/home";
  }

  useEffect(() => {
    if (platformStaff) return;
    const controller = new AbortController();
    fetch("/api/notifications", { signal: controller.signal })
      .then((r) => r.json())
      .then((j) => { const items = j?.data?.data ?? []; setNotifications(items); setUnread(items.filter((n: { readAt?: string | null }) => !n.readAt).length); })
      .catch(() => {});
    return () => controller.abort();
  }, [platformStaff]);

  useEffect(() => {
    if (!openMenu) return;
    function dismissOnOutsidePointer(event: PointerEvent) {
      if (!profileMenuRef.current?.contains(event.target as Node)) setOpenMenu(false);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(false);
    }
    document.addEventListener("pointerdown", dismissOnOutsidePointer);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOnOutsidePointer);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [openMenu]);

  useEffect(() => {
    if (!redesignedWorkspace || !openNotifications) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenNotifications(false);
      notificationsTrigger.current?.focus();
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [redesignedWorkspace, openNotifications]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-white px-4 dark:border-navy-800 dark:bg-navy-900">
      <div className="flex min-w-0 items-center gap-1.5"><button ref={navigationTrigger} type="button" onClick={onOpenNavigation} className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas-subtle dark:text-slate-300 dark:hover:bg-navy-800 lg:hidden" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={navigationOpen} aria-controls={navigationOpen ? "mobile-workspace-nav" : undefined}><Menu className="h-5 w-5" /></button><Link
          href={role === "STUDENT" ? "/student-home" : platformStaff ? "/staff-workspace" : "/home"}
          className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          aria-label="Home"
        >
          <span className="truncate text-xs font-semibold text-navy-800 dark:text-white sm:text-sm">{workspaceTitle}</span>
        </Link></div>

      <div className="flex items-center gap-2">
        <div className="hidden h-10 items-center xl:flex"><CurrencySwitcher defaultCurrency={preferredCurrency} /></div>
        <button
          onClick={toggle}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas-subtle dark:text-slate-300 dark:hover:bg-navy-800"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        {!platformStaff && <div className="relative">
        <button ref={notificationsTrigger} type="button" onClick={() => setOpenNotifications((v) => !v)} className={cn("relative flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-canvas-subtle dark:text-slate-300 dark:hover:bg-navy-800", redesignedWorkspace && openNotifications && "z-[41]")} aria-label="Notifications" aria-expanded={openNotifications} aria-controls="notification-menu">
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
        {openNotifications && <>
          <div className="fixed inset-0 z-40" onClick={() => setOpenNotifications(false)} />
          <div id="notification-menu" className={cn("absolute right-0 z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-xl dark:border-navy-700 dark:bg-navy-900", redesignedWorkspace && "max-sm:fixed max-sm:inset-x-3 max-sm:top-16 max-sm:w-auto max-sm:max-w-none")}>
            <div className="flex items-center justify-between border-b border-line px-4 py-3 dark:border-navy-700"><div><p className="font-display font-semibold text-navy-900 dark:text-white">Notifications</p><p className="text-xs text-ink-muted">{unread ? `${unread} unread` : "You're all caught up"}</p></div>{unread > 0 && <button className="text-xs font-medium text-brand-600 hover:underline" onClick={async () => { await fetch("/api/notifications", { method: "PUT" }); setNotifications((items) => items.map((n) => ({ ...n, readAt: new Date().toISOString() }))); setUnread(0); }}>Mark all read</button>}</div>
            <div className="max-h-96 overflow-y-auto">{notifications.length === 0 ? <p className="p-6 text-center text-sm text-ink-muted">No notifications yet.</p> : notifications.slice(0, 8).map((n) => <Link key={n.id} href={notificationHref(n)} onClick={async () => { setOpenNotifications(false); if (!n.readAt) { await fetch(`/api/notifications/${n.id}`, { method: "PUT" }); setNotifications((items) => items.map((x) => x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x)); setUnread((v) => Math.max(0, v - 1)); } }} className={cn("flex items-start gap-3 border-b border-line px-4 py-3 text-left hover:bg-canvas dark:border-navy-800 dark:hover:bg-navy-800/60", !n.readAt && "bg-brand-50/60 dark:bg-brand-900/10")}><span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", n.readAt ? "bg-slate-300" : "bg-brand-600")} /><span className="min-w-0 flex-1"><span className="block text-sm font-medium">{n.title}</span>{n.body && <span className="mt-0.5 block text-xs text-ink-muted">{n.body}</span>}<span className="mt-1 block text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</span></span><ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" /></Link>)}</div>
            <Link href="/messages" onClick={() => setOpenNotifications(false)} className="flex items-center justify-center gap-2 p-3 text-xs font-medium text-brand-600 hover:bg-canvas dark:hover:bg-navy-800"><CheckCheck className="h-3.5 w-3.5" /> Open message center</Link>
          </div>
        </>}
        </div>}

        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            aria-label={redesignedWorkspace ? `${userName} account menu` : undefined}
            aria-expanded={openMenu}
            aria-controls="profile-menu"
            onClick={() => setOpenMenu((v) => !v)}
            className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-canvas-subtle dark:hover:bg-navy-800"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white dark:bg-navy-700">
              {userName?.[0]?.toUpperCase() ?? "?"}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-semibold leading-tight">{userName}</span>
              <span className="block text-xs leading-tight text-ink-muted">{t(ROLE_LABELS[role])}</span>
            </span>
          </button>
          {openMenu && (
              <div id="profile-menu" className="absolute right-0 z-50 mt-2 w-60 rounded-xl border border-line bg-white p-2 shadow-lg dark:border-navy-700 dark:bg-navy-900">
                <div className="mb-1 border-b border-line px-3 py-2 dark:border-navy-700">
                  <p className="text-sm font-semibold">{userName}</p>
                  <p className="truncate text-xs text-ink-muted">{userEmail}</p>
                  <span className={cn(
                    "mt-1.5 inline-block rounded-full px-2 py-0.5 text-xs font-semibold",
                    role === "STUDENT"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-200"
                      : "bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-100"
                  )}>
                    {t(ROLE_LABELS[role])}
                  </span>
                </div>
                {!platformStaff && <>
                <Link href="/profile" onClick={() => setOpenMenu(false)} className="block rounded-md px-3 py-2 text-sm hover:bg-canvas dark:hover:bg-navy-800">
                  {t("Profile")}
                </Link>
                <Link href="/settings" onClick={() => setOpenMenu(false)} className="block rounded-md px-3 py-2 text-sm hover:bg-canvas dark:hover:bg-navy-800">
                  {t("Settings")}
                </Link>
                </>}
                <a href="https://checkmyuni.com" onClick={() => setOpenMenu(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-canvas dark:hover:bg-navy-800">
                  <House className="h-4 w-4 text-ink-muted" aria-hidden="true" /> Main website
                </a>
                <button
                  onClick={() => signOut({ redirectTo: "/" })}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                >
                  <LogOut className="h-4 w-4" /> {t("Sign out")}
                </button>
              </div>
          )}
        </div>
      </div>
    </header>
  );
}
