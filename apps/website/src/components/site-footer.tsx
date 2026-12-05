import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { portalUrl } from "@/lib/portal";

export function SiteFooter() {
  const navigation = [
    { title: "Explore", links: [
      { href: "/applications", label: "Study programs" },
      { href: "/destinations", label: "Destinations" },
      { href: "/scholarships", label: "Scholarships" },
      { href: "/blog", label: "Study abroad guides" },
    ] },
    { title: "Get support", links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/faq", label: "Frequently asked questions" },
      { href: "/contact", label: "Contact an advisor" },
    ] },
    { title: "CheckMyUni", links: [
      { href: "/about", label: "About us" },
      { href: "/partners", label: "Partner with us" },
      { href: "/get-started", label: "Create an account" },
      { href: portalUrl("/"), label: "Access the portal" },
    ] },
  ];

  return (
    <footer className="site-footer">
      <div className="site-container site-footer-main">
        <div className="site-footer-contact linked-card">
          <MessageCircle className="site-footer-contact-icon" aria-hidden="true" />
          <h2>Questions about studying abroad?</h2>
          <Link href="/contact" className="site-footer-action card-primary-link">
            Talk to an advisor <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
        <nav aria-label="Footer navigation" className="site-footer-directory">
          {navigation.map(({ title, links }) => (
            <div key={title}>
              <h2 className="site-footer-heading">{title}</h2>
              <ul className="site-footer-copy mt-3 space-y-1 text-sm">
                {links.map(({ href, label }) => <li key={href}><Link href={href} className="site-footer-link min-h-8">{label}</Link></li>)}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="site-footer-base">
        <div className="site-container flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4 text-xs">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="CheckMyUni home" className="site-footer-logo">
              <Image src="/checkmyuni-logo-green.svg" alt="" width={476} height={354} unoptimized className="block h-auto w-full" />
            </Link>
            <p>© {new Date().getFullYear()} CheckMyUni</p>
          </div>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-4">
            <Link href="/privacy" className="site-footer-link min-h-8">Privacy</Link>
            <Link href="/terms" className="site-footer-link min-h-8">Terms and conditions</Link>
            <Link href="/cookies" className="site-footer-link min-h-8">Cookies</Link>
          </nav>
          <a href="https://unifexsolutions.com" target="_blank" rel="noopener noreferrer" className="site-footer-link min-h-8 rounded-md">
            <Image src="/unifex-solutions-logo.webp" alt="" width={28} height={28} unoptimized className="h-7 w-7 rounded-md bg-[#101010] object-contain" />
            <span>Made by <strong>Unifex Solutions</strong></span>
          </a>
        </div>
      </div>
    </footer>
  );
}
