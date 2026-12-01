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
  return <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-[0_6px_24px_rgba(25,48,95,0.07)] backdrop-blur-xl">
    <div className="site-container flex h-[4.5rem] items-center justify-between gap-4 sm:h-[5.25rem] xl:h-[5.75rem]">
      <div className="flex min-w-0 flex-1 items-center gap-4 xl:gap-6">
        <Link href="/" aria-label="CheckMyUni home" className="group inline-flex w-fit shrink-0 items-center rounded-md focus-visible:outline-offset-4">
          <Image src="/checkmyuni-full-logo.png" alt="" aria-hidden="true" width={128} height={95} priority unoptimized className="block h-auto w-24 shrink-0 sm:w-28 xl:w-[7.5rem]" />
        </Link>
        <nav aria-label="Main navigation" className="hidden min-w-0 items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1.5 shadow-sm xl:flex">
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.href === "/applications" && pathname.startsWith("/destinations"));
            const linkClass = `site-nav-link rounded-xl px-3 py-2 text-sm font-bold transition hover:bg-white hover:text-blue-dark ${active ? "is-active bg-white text-blue-dark shadow-sm" : "text-slate-600"}`;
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
      <div className="flex shrink-0 items-center justify-end gap-3">
        <Link href={portalUrl("/")} aria-label="Open your CheckMyUni portal" className="btn-primary hidden min-h-11 rounded-xl px-4 text-sm shadow-[0_6px_16px_rgba(49,91,213,.2)] xl:inline-flex">My portal <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        <details ref={menuRef} className="site-nav-menu relative xl:hidden">
          <summary aria-label="Toggle navigation menu" className="flex h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-navy shadow-sm transition hover:border-blue/40 hover:bg-blue-soft focus-visible:outline-none [&::-webkit-details-marker]:hidden"><Menu aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" /><span>Menu</span></summary>
          <nav aria-label="Mobile navigation" className="site-nav-menu-panel absolute right-0 top-14 z-50 flex w-[min(20rem,calc(100vw_-_2.5rem))] flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-[0_20px_50px_rgba(17,31,65,.18)] backdrop-blur-xl">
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
            <Link href={portalUrl("/")} className="btn-primary mt-2 min-h-11 rounded-xl text-sm" aria-label="Open your CheckMyUni portal">My portal <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
