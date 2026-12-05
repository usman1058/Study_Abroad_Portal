import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, FileCheck2, ShieldCheck } from "lucide-react";
import { portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({ title: "Education partners", description: "Learn how universities, institutions, and agencies can apply to partner with CheckMyUni and access the partner portal.", path: "/partners", keywords: "university partners, education agencies, institution portal" });

const accountTypes = [
  { title: "Institutions", icon: FileCheck2, description: "Share your organization details and the documents requested in the partner application. Once approved, your authorized team can access the partner portal." },
  { title: "Agencies", icon: Building2, description: "Apply to coordinate your team and agency-managed student records through the partner portal, subject to review and approval." },
];

export default function PartnersPage() {
  const signup = portalUrl("/partner/signup");
  return <>
    <section className="bg-ivory py-16 sm:py-20"><div className="site-container grid gap-8 lg:grid-cols-[1fr_.7fr] lg:items-center">
      <div>
        <p className="eyebrow">Partner with us</p><h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-tight text-navy sm:text-5xl">Partner with CheckMyUni</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">Institutions and agencies can apply for a partner account to coordinate student support and application work through the portal.</p>
        <div className="mt-7 flex flex-wrap gap-3"><Link href={signup} className="btn-primary">Start partner application <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link><Link href={portalUrl("/")} className="btn-secondary">Access the portal <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link></div>
      </div>
      <div className="surface-card p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-soft text-blue"><Building2 aria-hidden="true" className="h-6 w-6" /></span>
        <h2 className="mt-4 font-display text-xl font-bold text-navy">What to expect</h2>
        <ol className="mt-5 list-decimal space-y-4 pl-5 text-sm leading-6 text-slate-600 marker:font-bold marker:text-blue">
          <li>Complete the partner application with organization and contact details.</li><li>Upload the requested business registration and supporting documents.</li><li>Wait for the review outcome. Portal access follows approval.</li>
        </ol>
        <p className="mt-5 rounded-lg bg-amber/15 p-3 text-xs leading-6 text-slate-700"><ShieldCheck aria-hidden="true" className="mr-1 inline h-4 w-4 text-blue" />The partner team reviews submitted documents before granting portal access.</p>
      </div>
    </div></section>
    <section className="section-space"><div className="site-container grid gap-6 md:grid-cols-2">
      {accountTypes.map(({ title, icon: Icon, description }) => <article key={title} className="surface-card linked-card p-6">
        <Icon className="h-6 w-6 text-blue" aria-hidden="true" />
        <h2 className="mt-4 font-display text-xl font-bold text-navy">{title}</h2><p className="mt-2 leading-7 text-slate-600">{description}</p>
        <Link href={signup} className="card-primary-link mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-blue">Start partner application <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
      </article>)}
    </div></section>
  </>;
}
