"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { ChevronDown, Menu } from "lucide-react";

type Destination = { country: string; slug: string; programCount: number };

const primaryLinks = [
  { href: "/applications", label: "Programs" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/blog", label: "Guides" },
];
const helpLinks = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/faq", label: "Frequently asked questions" },
  { href: "/contact", label: "Contact an advisor" },
];

function closeWithEscape(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Escape" || !(event.currentTarget instanceof HTMLDetailsElement) || !event.currentTarget.open) return;
  event.preventDefault();
  event.currentTarget.open = false;
  event.currentTarget.querySelector("summary")?.focus();
}

export function SiteHeader({ destinations, signInHref }: { destinations: Destination[]; signInHref: string }) {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    header.current?.querySelectorAll("details[open]").forEach((details) => details.removeAttribute("open"));
  }, [pathname]);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      header.current?.querySelectorAll("details[open]").forEach((details) => {
        if (!details.contains(event.target as Node)) details.removeAttribute("open");
      });
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const current = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const link = ({ href, label }: { href: string; label: string }) => (
    <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className="site-nav-link">{label}</Link>
  );

  return (
    <header ref={header} className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="site-container flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label="CheckMyUni home" className="flex h-14 w-20 shrink-0 items-center rounded-lg">
          <Image src="/checkmyuni-full-logo.png" alt="CheckMyUni" width={128} height={95} priority unoptimized className="h-full w-full object-contain" />
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {link(primaryLinks[0])}
          <details className="site-nav-menu group relative" onKeyDown={closeWithEscape}>
            <summary className="site-nav-link cursor-pointer" data-active={current("/destinations") || undefined}>
              Destinations <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="site-nav-menu-panel absolute left-0 top-full grid w-72 rounded-xl border border-line bg-white p-2 shadow-lg">
              {link({ href: "/destinations", label: "All destinations" })}
              {destinations.length > 0 && (
                <ul aria-label="Destinations by country" className="max-h-64 overflow-y-auto border-t border-line">
                  {destinations.map(({ slug, country, programCount }) => (
                    <li key={slug}><Link href={`/destinations/${encodeURIComponent(slug)}`} aria-current={pathname === `/destinations/${encodeURIComponent(slug)}` ? "page" : undefined} className="site-nav-link flex justify-between">
                      {country} <span className="text-sm text-muted">{programCount}</span>
                    </Link></li>
                  ))}
                </ul>
              )}
            </div>
          </details>
          {primaryLinks.slice(1).map(link)}
          <details className="site-nav-menu group relative" onKeyDown={closeWithEscape}>
            <summary className="site-nav-link cursor-pointer" data-active={helpLinks.some(({ href }) => current(href)) || undefined}>
              Help <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="site-nav-menu-panel absolute right-0 top-full grid w-64 rounded-xl border border-line bg-white p-2 shadow-lg">{helpLinks.map(link)}</div>
          </details>
        </nav>
        <div className="flex items-center gap-2">
          <Link href={signInHref} className="btn-secondary hidden sm:inline-flex">Sign in</Link>
          <details className="site-nav-menu relative lg:hidden" onKeyDown={closeWithEscape}>
            <summary aria-label="Toggle navigation menu" className="site-nav-link cursor-pointer border border-line">
              <Menu aria-hidden className="h-5 w-5" /> Menu
            </summary>
            <nav aria-label="Mobile navigation" className="site-nav-menu-panel absolute right-0 top-full grid max-h-[calc(100dvh-5rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-line bg-white p-2 shadow-lg">
              {[primaryLinks[0], { href: "/destinations", label: "Destinations" }, ...primaryLinks.slice(1), ...helpLinks, { href: "/partners", label: "Partner access" }].map(link)}
              <Link href={signInHref} className="btn-primary mt-2">Sign in</Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
