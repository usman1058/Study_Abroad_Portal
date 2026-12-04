"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { ArrowUpRight, ChevronDown, CircleHelp, Compass, MapPin, Menu, MessageCircle, Route, X } from "lucide-react";

type Destination = { country: string; slug: string; programCount: number };

const primaryLinks = [
  { href: "/applications", label: "Programs" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/blog", label: "Guides" },
];
const helpLinks = [
  { href: "/how-it-works", label: "How it works", description: "From choosing a program to applying", icon: Route },
  { href: "/faq", label: "Frequently asked questions", description: "Answers about studying abroad", icon: CircleHelp },
  { href: "/contact", label: "Contact an advisor", description: "Talk through your next step", icon: MessageCircle },
];
const destinationLink = { href: "/destinations", label: "Destinations" };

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
    <header ref={header} className="site-header sticky top-0 z-40">
      <div className="site-container site-header-row">
        <Link href="/" aria-label="CheckMyUni home" className="site-header-logo">
          <Image src="/checkmyuni-logo-green.svg" alt="" width={476} height={354} priority unoptimized className="h-full w-full object-contain" />
        </Link>
        <nav aria-label="Main navigation" className="site-nav-bar">
          {link(primaryLinks[0])}
          <details name="desktop-navigation" className="site-nav-menu group relative" onKeyDown={closeWithEscape}>
            <summary className="site-nav-link cursor-pointer" data-active={current("/destinations") || undefined}>
              Destinations <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="site-nav-menu-panel site-nav-destinations">
              <Link href="/destinations" aria-current={pathname === "/destinations" ? "page" : undefined} className="site-nav-panel-feature">
                <Compass aria-hidden="true" className="h-6 w-6" />
                <span><strong>All destinations</strong><small>Compare countries and study options</small></span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              {destinations.length > 0 && (
                <ul aria-label="Destinations by country" className="grid max-h-64 gap-0.5 overflow-y-auto pt-1">
                  {destinations.map(({ slug, country, programCount }) => (
                    <li key={slug}><Link href={`/destinations/${encodeURIComponent(slug)}`} aria-current={pathname === `/destinations/${encodeURIComponent(slug)}` ? "page" : undefined} className="site-nav-link flex justify-between">
                      <span className="flex items-center gap-2"><MapPin aria-hidden="true" className="h-4 w-4" />{country}</span>
                      <span className="site-nav-count">{programCount} {programCount === 1 ? "program" : "programs"}</span>
                    </Link></li>
                  ))}
                </ul>
              )}
            </div>
          </details>
          {primaryLinks.slice(1).map(link)}
          <details name="desktop-navigation" className="site-nav-menu group relative" onKeyDown={closeWithEscape}>
            <summary className="site-nav-link cursor-pointer" data-active={helpLinks.some(({ href }) => current(href)) || undefined}>
              Help <ChevronDown aria-hidden className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="site-nav-menu-panel site-nav-help">
              {helpLinks.map(({ href, label, description, icon: Icon }) => (
                <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className="site-nav-link site-nav-help-link">
                  <span className="site-nav-icon"><Icon aria-hidden="true" className="h-4 w-4" /></span>
                  <span>{label}<small>{description}</small></span>
                </Link>
              ))}
            </div>
          </details>
        </nav>
        <div className="flex items-center gap-2 justify-self-end">
          <Link href={signInHref} className="site-nav-signin">Sign in <span><ArrowUpRight aria-hidden="true" className="h-4 w-4" /></span></Link>
          <details className="site-nav-menu relative lg:hidden" onKeyDown={closeWithEscape}>
            <summary className="site-nav-link site-nav-toggle cursor-pointer">
              <Menu aria-hidden="true" className="site-nav-open-icon h-5 w-5" />
              <X aria-hidden="true" className="site-nav-close-icon h-5 w-5" /> Menu
            </summary>
            <nav aria-label="Mobile navigation" className="site-nav-menu-panel site-nav-mobile-panel">
              <div><p>Explore</p>{[primaryLinks[0], destinationLink, ...primaryLinks.slice(1)].map(link)}</div>
              <div><p>Help and support</p>{[...helpLinks, { href: "/partners", label: "Partner access" }].map(link)}</div>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
