"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, CircleHelp, Compass, GraduationCap, Handshake, Info, MapPin, Menu, MessageCircle, Route, X } from "lucide-react";

type Destination = { country: string; slug: string; programCount: number };

const primaryLinks = [
  { href: "/applications", label: "Programs" },
  { href: "/short-courses", label: "Short courses" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/blog", label: "Guides" },
];
const helpLinks = [
  { href: "/how-it-works", label: "How it works", description: "From choosing a program to applying", icon: Route },
  { href: "/faq", label: "Frequently asked questions", description: "Answers about studying abroad", icon: CircleHelp },
  { href: "/contact", label: "Contact an advisor", description: "Talk through your next step", icon: MessageCircle },
];
const companyLinks = [
  { href: "/about", label: "About CheckMyUni", description: "Who we are and how we help", icon: Info },
  { href: "/partners", label: "Partner with us", description: "For institutions and education agencies", icon: Handshake },
  { href: "/get-started", label: "Get started", description: "Choose a student or partner account", icon: GraduationCap },
];
const destinationLink = { href: "/destinations", label: "Destinations" };

function closeWithEscape(event: KeyboardEvent<HTMLElement>) {
  if (event.key !== "Escape" || !(event.currentTarget instanceof HTMLDetailsElement) || !event.currentTarget.open) return;
  event.preventDefault();
  event.currentTarget.open = false;
  event.currentTarget.querySelector("summary")?.focus();
}

function DesktopDisclosure({ label, active, children }: { label: string; active: boolean; children: ReactNode }) {
  const hoveredOpen = useRef<HTMLDetailsElement | null>(null);
  const dismiss = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(dismiss.current), []);

  function openOnHover(event: ReactPointerEvent<HTMLDetailsElement>) {
    if (event.pointerType !== "mouse" || !window.matchMedia("(any-hover: hover)").matches) return;
    clearTimeout(dismiss.current);
    const details = event.currentTarget;
    if (!details.open) {
      details.open = true;
      hoveredOpen.current = details;
    }
  }

  function closeAfterLeaving(event: ReactPointerEvent<HTMLDetailsElement>) {
    const details = event.currentTarget;
    if (event.pointerType !== "mouse" || hoveredOpen.current !== details) return;
    clearTimeout(dismiss.current);
    dismiss.current = setTimeout(() => {
      if (hoveredOpen.current === details && !details.contains(document.activeElement)) {
        details.open = false;
        hoveredOpen.current = null;
      }
    }, 150);
  }

  function pinOnClick(event: MouseEvent<HTMLElement>) {
    const details = hoveredOpen.current;
    clearTimeout(dismiss.current);
    hoveredOpen.current = null;
    if (event.detail > 0 && details?.open) event.preventDefault();
  }

  function closeAfterFocus(event: FocusEvent<HTMLDetailsElement>) {
    const details = event.currentTarget;
    if (!details.contains(event.relatedTarget) && !details.matches(":hover")) details.open = false;
  }

  return <details name="desktop-navigation" className="site-nav-menu site-nav-hover group relative" onPointerEnter={openOnHover} onPointerLeave={closeAfterLeaving} onBlur={closeAfterFocus} onKeyDown={closeWithEscape}>
    <summary className="site-nav-link cursor-pointer" data-active={active || undefined} onClick={pinOnClick}>
      {label} <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
    </summary>
    {children}
  </details>;
}

export function DestinationLinks({ destinations }: { destinations: Destination[] }) {
  const pathname = usePathname();
  if (!destinations.length) return null;

  return <ul aria-label="Destinations by country" className="grid max-h-64 gap-0.5 overflow-y-auto pt-1">
    {destinations.map(({ slug, country, programCount }) => {
      const href = `/destinations/${encodeURIComponent(slug)}`;
      return <li key={slug}><Link href={href} aria-current={pathname === href ? "page" : undefined} className="site-nav-link flex justify-between">
        <span className="flex items-center gap-2"><MapPin aria-hidden="true" className="h-4 w-4" />{country}</span>
        <span className="site-nav-count">{programCount} {programCount === 1 ? "program" : "programs"}</span>
      </Link></li>;
    })}
  </ul>;
}

export function SiteHeader({ destinationLinks, signInHref }: { destinationLinks: ReactNode; signInHref: string }) {
  const pathname = usePathname();
  const header = useRef<HTMLElement>(null);
  const lastPathname = useRef(pathname);

  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    header.current?.querySelectorAll("details[open]").forEach((details) => details.removeAttribute("open"));
  }, [pathname]);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      header.current?.querySelectorAll("details[open]").forEach((details) => {
        if (!details.contains(event.target as Node)) details.removeAttribute("open");
      });
    };
    const closeHoverWithEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        header.current?.querySelectorAll(".site-nav-hover[open]").forEach((details) => details.removeAttribute("open"));
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeHoverWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeHoverWithEscape);
    };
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
          <DesktopDisclosure label="Destinations" active={current("/destinations")}>
            <div className="site-nav-menu-panel site-nav-destinations">
              <Link href="/destinations" aria-current={pathname === "/destinations" ? "page" : undefined} className="site-nav-panel-feature">
                <Compass aria-hidden="true" className="h-6 w-6" />
                <span><strong>All destinations</strong><small>Compare countries and study options</small></span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              {destinationLinks}
            </div>
          </DesktopDisclosure>
          {primaryLinks.slice(1).map(link)}
          <DesktopDisclosure label="Help" active={helpLinks.some(({ href }) => current(href))}>
            <div className="site-nav-menu-panel site-nav-help">
              {helpLinks.map(({ href, label, description, icon: Icon }) => (
                <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className="site-nav-link site-nav-help-link">
                  <span className="site-nav-icon"><Icon aria-hidden="true" className="h-4 w-4" /></span>
                  <span>{label}<small>{description}</small></span>
                </Link>
              ))}
            </div>
          </DesktopDisclosure>
          <DesktopDisclosure label="About us" active={companyLinks.some(({ href }) => current(href))}>
            <div className="site-nav-menu-panel site-nav-help">
              {companyLinks.map(({ href, label, description, icon: Icon }) => (
                <Link key={href} href={href} aria-current={current(href) ? "page" : undefined} className="site-nav-link site-nav-help-link">
                  <span className="site-nav-icon"><Icon aria-hidden="true" className="h-4 w-4" /></span>
                  <span>{label}<small>{description}</small></span>
                </Link>
              ))}
            </div>
          </DesktopDisclosure>
        </nav>
        <div className="site-header-actions">
          <Link href={signInHref} className="site-nav-signin">Sign in<span><ArrowUpRight aria-hidden="true" className="h-4 w-4" /></span></Link>
          <details className="site-nav-menu relative lg:hidden" onKeyDown={closeWithEscape}>
            <summary className="site-nav-link site-nav-toggle cursor-pointer" aria-label="Menu">
              <Menu aria-hidden="true" className="site-nav-open-icon h-5 w-5" />
              <X aria-hidden="true" className="site-nav-close-icon h-5 w-5" /> <span className="site-nav-toggle-label">Menu</span>
            </summary>
            <nav aria-label="Mobile navigation" className="site-nav-menu-panel site-nav-mobile-panel">
              <div><p>Explore</p>{[primaryLinks[0], destinationLink, ...primaryLinks.slice(1)].map(link)}</div>
              <div><p>Help and support</p>{helpLinks.map(link)}</div>
              <div><p>About us</p>{companyLinks.map(link)}</div>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
