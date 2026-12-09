"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as Drawer from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import type { Role } from "@/generated/prisma/client";
import type { Section } from "@/lib/permissions";
import { Sidebar, WorkspaceQuickNav } from "@/components/sidebar";
import { Topbar } from "@/components/topbar";
import { TemporaryPasswordChange } from "@/components/temporary-password-change";
import { PortalFooter } from "@/components/portal-footer";
import { PortalCurrencyProvider } from "@/components/currency-provider";
import "./student-workspace.css";
import "./admin-workspace.css";

export function DashboardShell({ children, sections, role, userName, userEmail, preferredCurrency, mustChangePassword = false }: {
  children: ReactNode;
  sections: Section[];
  role: Role;
  userName: string;
  userEmail: string;
  preferredCurrency: string;
  mustChangePassword?: boolean;
}) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigationTrigger = useRef<HTMLButtonElement>(null);
  const studentWorkspace = role === "STUDENT";
  const adminWorkspace = role === "SUPER_ADMIN";
  const staffWorkspace = ["AGENCY", "MANAGER", "COUNSELOR", "PLATFORM_STAFF"].includes(role);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setNavigationOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  return (
    <PortalCurrencyProvider initialCurrency={preferredCurrency}>
    <div data-student-workspace={studentWorkspace ? "shell" : undefined} data-admin-workspace={adminWorkspace ? "shell" : undefined} data-staff-workspace={staffWorkspace ? "shell" : undefined} className="min-h-svh bg-canvas dark:bg-navy-950">
      <Sidebar sections={sections} role={role} userName={userName} collapsed={sidebarCollapsed} onToggleCollapsed={() => setSidebarCollapsed((collapsed) => !collapsed)} />
      <Drawer.Root open={navigationOpen} onOpenChange={setNavigationOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="portal-scrim fixed inset-0 z-[80] bg-navy-950/55" />
          <Drawer.Content id="mobile-workspace-nav" data-student-workspace={studentWorkspace ? "drawer" : undefined} data-admin-workspace={adminWorkspace ? "drawer" : undefined} data-staff-workspace={staffWorkspace ? "drawer" : undefined} aria-describedby={undefined} className="portal-drawer fixed inset-y-0 left-0 z-[81] w-[min(20rem,calc(100vw-2rem))] bg-white dark:bg-navy-900"
            onCloseAutoFocus={(event) => { event.preventDefault(); navigationTrigger.current?.focus(); }}>
            <Drawer.Title className="sr-only">Workspace navigation</Drawer.Title>
            <Drawer.Close className="absolute right-3 top-3 z-10 min-h-11 rounded-lg px-3 text-sm font-semibold text-ink-muted hover:bg-canvas-subtle dark:hover:bg-navy-800">Close</Drawer.Close>
            <Sidebar sections={sections} role={role} userName={userName} mobile onClose={() => setNavigationOpen(false)} />
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
      <div className={cn("flex min-h-svh min-w-0 flex-col transition-[padding] duration-200", sidebarCollapsed ? "lg:pl-16" : "lg:pl-60")}>
        <a href="#workspace-content" className="portal-skip-link">Skip to workspace content</a>
        <Topbar role={role} userName={userName} userEmail={userEmail} preferredCurrency={preferredCurrency} navigationTrigger={navigationTrigger} navigationOpen={navigationOpen} onOpenNavigation={() => setNavigationOpen(true)} />
        <main id="workspace-content" tabIndex={-1} className="portal-main mx-auto w-full max-w-[90rem] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        <PortalFooter />
      </div>
      {(studentWorkspace || adminWorkspace || staffWorkspace) && <WorkspaceQuickNav sections={sections} role={role} />}
      {mustChangePassword && <TemporaryPasswordChange email={userEmail} audience={studentWorkspace ? "student" : "partner"} homeHref={sections.find(({ key }) => key === "home")?.href ?? "/home"} />}
    </div>
    </PortalCurrencyProvider>
  );
}
