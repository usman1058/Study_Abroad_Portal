import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { DetailUnavailable } from "@/components/detail-unavailable";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock3, ExternalLink, FileCheck2, Globe2, MapPin } from "lucide-react";
import { getProgram, formatDuration, formatMoney, getPublicAdPlacements, portalUrl, programLevelLabel } from "@/lib/portal";
import { AdPlacementUnit } from "@/components/ad-placement-unit";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const result = await getProgram(id);
  if (result.status !== "found") return pageMetadata({ title: result.status === "unavailable" ? "Program temporarily unavailable" : "Program not found", description: "This study program could not be found in the CheckMyUni catalog.", path: `/applications/${encodeURIComponent(id)}`, noIndex: true });
  const program = result.value;
  return pageMetadata({ title: `${program.name} at ${program.university.name}`, description: `Explore ${program.name} at ${program.university.name}. Review study level, entry requirements, tuition information, and how to apply.`, path: `/applications/${encodeURIComponent(program.slug || program.id)}`, keywords: `${program.name}, ${program.university.name}, study abroad program, ${program.university.country}` });
}

export default async function ApplicationDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const result = await getProgram(id);
  if (result.status === "unavailable") return <DetailUnavailable subject="program" backHref="/applications" backLabel="Browse programs" />;
  if (result.status !== "found") notFound();
  const program = result.value;
  if (program.slug && id !== program.slug) permanentRedirect(`/applications/${encodeURIComponent(program.slug)}`);
  const adConfig = await getPublicAdPlacements();
  const ad = (key: string) => adConfig.placements.find((item) => item.key === key);
  const applyHref = portalUrl(`/student/signup?programId=${encodeURIComponent(program.id)}`);
  const highlights = Array.isArray(program.whyHighlights) ? program.whyHighlights.filter((item): item is string => typeof item === "string") : [];
  const intakes = program.intakeDates.map((date) => new Date(date)).filter((date) => !Number.isNaN(date.valueOf())).sort((a, b) => a.getTime() - b.getTime());
  const canonicalUrl = `https://checkmyuni.com/applications/${encodeURIComponent(program.slug || program.id)}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://checkmyuni.com" },
      { "@type": "ListItem", position: 2, name: "Study programs", item: "https://checkmyuni.com/applications" },
      { "@type": "ListItem", position: 3, name: `${program.name} at ${program.university.name}`, item: canonicalUrl },
    ],
  };

  const universityWebsite = program.university.website && /^https?:\/\//i.test(program.university.website) ? program.university.website : null;

  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <section className="bg-ivory py-8 sm:py-12"><div className="site-container"><Link href="/applications" className="inline-flex min-h-9 items-center gap-2 text-sm font-bold text-blue hover:text-blue-dark"><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to programs</Link><div className="mt-7 grid gap-7 lg:grid-cols-[1fr_auto] lg:items-end"><div><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-blue-soft px-3 py-1 text-xs font-bold text-blue">{programLevelLabel(program.level)}</span><span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">{program.field}</span></div><h1 className="mt-4 max-w-4xl font-display text-4xl font-extrabold leading-tight text-navy sm:text-5xl">{program.name}</h1><p className="mt-3 text-lg font-semibold text-slate-700">{program.university.name}</p><p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600"><MapPin aria-hidden="true" className="h-4 w-4 text-blue" />{[program.university.city, program.university.country].filter(Boolean).join(", ")}</p></div><Link href={applyHref} className="btn-primary">Start your application <ArrowUpRight className="h-4 w-4" /></Link></div></div></section>
    <section className="section-space pt-10"><div className="site-container grid gap-8 lg:grid-cols-[1fr_21rem]">
      <div className="space-y-8">
        <section aria-labelledby="overview-title" className="surface-card p-6 sm:p-8"><p className="eyebrow">Program overview</p><h2 id="overview-title" className="mt-2 font-display text-2xl font-bold text-navy">The details to help you decide</h2><dl className="mt-6 grid gap-5 sm:grid-cols-2"><div><dt className="text-sm text-slate-500">Subject</dt><dd className="mt-1 font-bold text-navy">{program.field}</dd></div><div><dt className="text-sm text-slate-500">Study level</dt><dd className="mt-1 font-bold text-navy">{programLevelLabel(program.level)}</dd></div><div><dt className="text-sm text-slate-500">Typical duration</dt><dd className="mt-1 font-bold text-navy">{formatDuration(program.courseDurationMonths)}</dd></div><div><dt className="text-sm text-slate-500">Study location</dt><dd className="mt-1 font-bold text-navy">{program.location || [program.university.city, program.university.country].filter(Boolean).join(", ") || "Confirm with an advisor"}</dd></div></dl>{program.tags?.length ? <ul aria-label="Program notes" className="mt-6 flex flex-wrap gap-2">{program.tags.map((tag) => <li key={tag} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">{tag}</li>)}</ul> : null}{highlights.length > 0 && <ul className="mt-7 grid gap-3 border-t border-slate-100 pt-6 sm:grid-cols-2">{highlights.map((highlight, index) => <li key={`${highlight}-${index}`} className="flex items-start gap-2 text-sm leading-6 text-slate-700"><Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-blue" />{highlight}</li>)}</ul>}</section>
        <AdPlacementUnit placement={ad("program.detail.inline")} />
        <section aria-labelledby="entry-title" className="surface-card p-6 sm:p-8"><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-soft text-blue"><FileCheck2 aria-hidden="true" className="h-5 w-5" /></span><div><p className="eyebrow">Getting ready</p><h2 id="entry-title" className="mt-1 font-display text-2xl font-bold text-navy">Entry requirements &amp; documents</h2></div></div><p className="prose-copy mt-4">Requirements can vary by applicant. Review the information below and speak with an advisor to confirm which documents apply to your situation.</p>{program.eligibilityCriteria?.length ? <><h3 className="mt-6 font-bold text-navy">Eligibility criteria</h3><ul className="mt-3 space-y-2">{program.eligibilityCriteria.map((item, index) => <li key={`${item}-${index}`} className="flex gap-2 text-sm leading-6 text-slate-700"><Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-blue" />{item}</li>)}</ul></> : null}{program.minGpa !== null && program.minGpa !== undefined && <p className="mt-5 text-sm text-slate-700"><strong>Minimum GPA listed:</strong> {program.minGpa}</p>}{program.requiredDocuments?.length ? <><h3 className="mt-6 font-bold text-navy">Documents listed for this program</h3><ul className="mt-3 grid gap-2 sm:grid-cols-2">{program.requiredDocuments.map((item) => <li key={item} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">{item}</li>)}</ul></> : <p className="mt-5 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Ask an advisor to confirm the document checklist for your application.</p>}</section>
        <section aria-labelledby="intakes-title" className="surface-card p-6 sm:p-8"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-soft text-blue"><Clock3 aria-hidden="true" className="h-5 w-5" /></span><div><p className="eyebrow">Dates &amp; process</p><h2 id="intakes-title" className="mt-1 font-display text-2xl font-bold text-navy">Intakes and next steps</h2></div></div>{intakes.length ? <ul className="mt-5 flex flex-wrap gap-2">{intakes.map((date) => <li key={date.toISOString()} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-navy">{new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(date)}</li>)}</ul> : <p className="mt-4 text-sm leading-6 text-slate-600">Intake dates are not listed yet. Contact an advisor to check availability and deadlines.</p>}<Link href="/contact" className="mt-5 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-blue hover:text-blue-dark">Ask about current availability <ArrowRight className="h-4 w-4" /></Link></section>
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <section aria-label="Program fees and application action" className="surface-card p-6"><p className="eyebrow">Cost overview</p><h2 className="mt-2 font-display text-xl font-bold text-navy">Fees to plan for</h2><dl className="mt-5 space-y-4"><div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4"><dt className="text-sm text-slate-600">Listed tuition</dt><dd className="text-right text-lg font-extrabold text-navy">{formatMoney(program.tuitionFee)}</dd></div><div className="flex items-start justify-between gap-4"><dt className="text-sm text-slate-600">Application fee</dt><dd className="text-right text-sm font-bold text-navy">{program.applicationFee === null ? "Not listed" : formatMoney(program.applicationFee)}</dd></div>{([["Visa application fee", program.visaApplicationFee], ["Other charges", program.otherCharges]] as const).map(([label, amount]) => <div key={label} className="flex items-start justify-between gap-4"><dt className="text-sm text-slate-600">{label}</dt><dd className="text-right text-sm font-bold text-navy">{amount == null ? "Not listed" : formatMoney(amount)}</dd></div>)}</dl><p className="mt-4 text-xs leading-5 text-slate-500">Fees may change and may not include living costs or other charges. Confirm the current total before applying.</p><Link href={applyHref} className="btn-primary mt-6 w-full">Apply through the portal <ArrowUpRight className="h-4 w-4" /></Link><Link href="/contact" className="btn-secondary mt-2 w-full">Ask an advisor</Link></section>
        <section className="rounded-xl border border-blue/10 bg-blue-soft/60 p-5"><div className="flex gap-3"><Globe2 aria-hidden="true" className="h-5 w-5 shrink-0 text-blue" /><div><h2 className="font-bold text-navy">Visa information</h2><p className="mt-2 text-sm leading-6 text-slate-600">{program.visaRequired ? "A visa may be required for this destination. An advisor can help you understand the process." : "Visa requirements depend on your nationality and destination. Check your personal requirements before travel."}</p></div></div>{program.offerTurnaroundDays ? <p className="mt-4 flex items-center gap-2 border-t border-blue/10 pt-4 text-xs text-slate-600"><Clock3 className="h-4 w-4 text-blue" /> Listed offer turnaround: around {program.offerTurnaroundDays} days</p> : null}{universityWebsite ? <a href={universityWebsite} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-blue hover:underline">University website <ExternalLink className="h-3.5 w-3.5" /><span className="sr-only">(opens in a new tab)</span></a> : null}</section>
        <AdPlacementUnit placement={ad("program.detail.sidebar")} />
      </aside>
    </div></section>
  </>;
}
