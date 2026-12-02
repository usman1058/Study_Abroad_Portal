"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, Menu } from "lucide-react";
import { portalUrl } from "@/lib/portal";
import type { PublicDestination } from "@/lib/portal";

const navigation = [
  { href: "/applications", label: "Study programs" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

type NavigationDestination = Pick<PublicDestination, "country" | "slug" | "programCount">;

export function SiteHeader({ destinations }: { destinations: NavigationDestination[] }) {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (menuRef.current) menuRef.current.open = false;
  }, [pathname]);
  return <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-[0_3px_14px_rgba(17,37,74,.06)]">
    <div className="site-container flex h-[4.25rem] items-center justify-between gap-3 sm:h-[4.5rem]">
      <div className="flex min-w-0 items-center gap-5">
        <Link href="/" aria-label="CheckMyUni home" className="inline-flex h-14 w-[4.75rem] shrink-0 items-center overflow-hidden rounded-md focus-visible:outline-offset-4">
          <Image src="/checkmyuni-full-logo.png" alt="CheckMyUni" width={128} height={95} priority unoptimized className="block h-full w-full object-contain" />
        </Link>
        <nav aria-label="Main navigation" className="hidden min-w-0 items-center gap-0.5 lg:flex">
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.href === "/applications" && pathname.startsWith("/destinations"));
            const linkClass = `site-nav-link inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-[0.925rem] font-semibold transition hover:bg-slate-50 hover:text-blue-dark ${active ? "is-active bg-blue-soft/70 text-blue-dark" : "text-slate-600"}`;
            if (item.href !== "/applications") return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={linkClass}>{item.label}</Link>;
            return <div key={item.href} className="site-nav-country-group group relative">
              <Link href={item.href} aria-current={active ? "page" : undefined} className={linkClass}>{item.label}<ChevronDown aria-hidden="true" className="ml-1 h-4 w-4 text-slate-400 transition group-hover:rotate-180 group-focus-within:rotate-180" /></Link>
              <div className="site-nav-country-panel invisible absolute left-0 top-full z-50 w-[min(38rem,calc(100vw_-_2.5rem))] translate-y-1 pt-3 opacity-0 transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_22px_55px_rgba(17,31,65,.18)] sm:p-6">
                  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-base font-extrabold text-navy">Explore by country</p><p className="mt-1 text-sm text-slate-500">Choose a destination to see its universities and programs.</p></div><Link href="/destinations" className="inline-flex items-center gap-1 text-sm font-bold text-blue-dark hover:text-violet">All destinations <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div>
                  {destinations.length ? <ul className="mt-4 grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">{destinations.map((destination) => <li key={destination.slug}><Link href={`/destinations/${encodeURIComponent(destination.slug)}`} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 text-sm font-bold text-slate-700 transition hover:border-blue/25 hover:bg-blue-soft hover:text-blue-dark"><span className="truncate">{destination.country}</span><span className="shrink-0 text-xs font-semibold text-slate-400">{destination.programCount}</span></Link></li>)}</ul> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Country listings are temporarily unavailable.</p>}
                </div>
              </div>
            </div>;
          })}
        </nav>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-2">
        <Link href={portalUrl("/")} aria-label="Open your CheckMyUni portal" className="hidden min-h-10 items-center gap-2 rounded-lg bg-blue-dark px-4 text-sm font-bold text-white transition hover:bg-navy sm:inline-flex">Portal <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        <details ref={menuRef} className="site-nav-menu relative lg:hidden">
          <summary aria-label="Toggle navigation menu" className="flex h-10 cursor-pointer list-none items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-navy transition hover:border-blue/40 hover:bg-blue-soft focus-visible:outline-none [&::-webkit-details-marker]:hidden"><Menu aria-hidden="true" className="h-5 w-5" /><span className="sr-only">Menu</span></summary>
          <nav aria-label="Mobile navigation" className="site-nav-menu-panel absolute right-0 top-12 z-50 flex w-[min(20rem,calc(100vw_-_2rem))] flex-col gap-1 rounded-xl border border-slate-200 bg-white p-3 shadow-[0_16px_40px_rgba(17,31,65,.16)]">
            {navigation.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const isCurrent = active || (item.href === "/applications" && pathname.startsWith("/destinations"));
              return <Link key={item.href} href={item.href} aria-current={isCurrent ? "page" : undefined} className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold transition hover:bg-blue-soft hover:text-blue ${isCurrent ? "bg-blue-soft text-blue" : "text-slate-700"}`}>{item.label}</Link>;
            })}
            <details className="site-nav-mobile-countries rounded-xl border border-slate-100 bg-slate-50/70">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 text-sm font-bold text-navy [&::-webkit-details-marker]:hidden"><span>Browse programs by country</span><ChevronDown aria-hidden="true" className="h-4 w-4 text-slate-500" /></summary>
              <div className="grid max-h-52 gap-1 overflow-y-auto px-2 pb-2">
                {destinations.map((destination) => <Link key={destination.slug} href={`/destinations/${encodeURIComponent(destination.slug)}`} className="flex min-h-10 items-center justify-between rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-blue-soft hover:text-blue-dark"><span>{destination.country}</span><ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>)}
                <Link href="/destinations" className="flex min-h-10 items-center rounded-lg px-3 text-sm font-bold text-blue-dark hover:bg-blue-soft">View all destinations</Link>
              </div>
            </details>
            <Link href={portalUrl("/")} className="btn-primary mt-2 min-h-11 rounded-lg text-sm" aria-label="Open your CheckMyUni portal">Open portal <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
