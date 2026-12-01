"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowUpRight, Menu } from "lucide-react";
import { portalUrl } from "@/lib/portal";

const navigation = [
  { href: "/destinations", label: "Destinations" },
  { href: "/applications", label: "Study programs" },
  { href: "/scholarships", label: "Scholarships" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (menuRef.current) menuRef.current.open = false;
  }, [pathname]);
  return <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-[0_6px_24px_rgba(25,48,95,0.07)] backdrop-blur-xl">
    <div className="site-container grid h-[4.5rem] grid-cols-[1fr_auto] items-center gap-4 sm:h-20 xl:h-[5.5rem] xl:grid-cols-[auto_1fr_auto] xl:gap-6">
      <Link href="/" aria-label="CheckMyUni home" className="group inline-flex w-fit shrink-0 items-center rounded-md focus-visible:outline-offset-4">
        <Image src="/checkmyuni-full-logo.png" alt="" aria-hidden="true" width={128} height={95} priority unoptimized className="block h-auto w-24 shrink-0 sm:w-28" />
      </Link>
      <nav aria-label="Main navigation" className="hidden items-center justify-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1.5 shadow-sm xl:flex">
        {navigation.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`site-nav-link rounded-xl px-3 py-2 text-sm font-bold transition hover:bg-white hover:text-blue-dark ${active ? "is-active bg-white text-blue-dark shadow-sm" : "text-slate-600"}`}>{item.label}</Link>;
        })}
      </nav>
      <div className="flex items-center justify-end gap-3">
        <Link href={portalUrl("/")} aria-label="Open your CheckMyUni portal" className="btn-primary hidden min-h-11 rounded-xl px-4 text-sm shadow-[0_6px_16px_rgba(49,91,213,.2)] xl:inline-flex">My portal <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        <details ref={menuRef} className="site-nav-menu relative xl:hidden">
          <summary aria-label="Toggle navigation menu" className="flex h-11 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-navy shadow-sm transition hover:border-blue/40 hover:bg-blue-soft focus-visible:outline-none [&::-webkit-details-marker]:hidden"><Menu aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" /><span>Menu</span></summary>
          <nav aria-label="Mobile navigation" className="site-nav-menu-panel absolute right-0 top-14 z-50 flex w-[min(20rem,calc(100vw_-_2.5rem))] flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-[0_20px_50px_rgba(17,31,65,.18)] backdrop-blur-xl">
            {navigation.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold transition hover:bg-blue-soft hover:text-blue ${active ? "bg-blue-soft text-blue" : "text-slate-700"}`}>{item.label}</Link>;
            })}
            <Link href={portalUrl("/")} className="btn-primary mt-2 min-h-11 rounded-xl text-sm" aria-label="Open your CheckMyUni portal">My portal <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </nav>
        </details>
      </div>
    </div>
  </header>;
}
