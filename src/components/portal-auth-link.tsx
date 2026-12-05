"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

export function PortalAuthLink({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();

  return (
    <Link href={href} prefetch={true} onNavigate={(event) => {
      if (!document.startViewTransition || !window.matchMedia("(min-width: 821px) and (prefers-reduced-motion: no-preference)").matches) return;

      const root = document.documentElement;
      event.preventDefault();
      if (root.hasAttribute("data-portal-auth-switch")) return;
      root.setAttribute("data-portal-auth-switch", "");

      const destination = new URL(href, window.location.href).pathname;
      const transition = document.startViewTransition(() => new Promise<void>((resolve) => {
        const observer = new MutationObserver(() => {
          if (document.querySelector(`[data-auth-route="${destination}"]`)) finish();
        });
        const timer = window.setTimeout(() => {
          transition.skipTransition();
          finish();
        }, 1600);
        function finish() {
          observer.disconnect();
          window.clearTimeout(timer);
          resolve();
        }
        observer.observe(document.body, { childList: true, subtree: true });
        router.push(href);
      }));

      void transition.finished.finally(() => root.removeAttribute("data-portal-auth-switch")).catch(() => {});
    }}>
      {children}
    </Link>
  );
}
