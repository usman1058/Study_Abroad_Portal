import Link from "next/link";
import { ArrowUpRight, CalendarDays, Globe2, GraduationCap } from "lucide-react";
import type { PublicScholarship } from "@/lib/portal";

export function scholarshipAward(s: Pick<PublicScholarship, "awardType" | "awardValue" | "awardCurrency">) {
  if (s.awardType === "FULL_TUITION") return "Full tuition award";
  if (s.awardType === "PERCENTAGE" && s.awardValue !== null) return `${Number(s.awardValue)}% tuition award`;
  if (s.awardType === "FIXED_AMOUNT" && s.awardValue !== null) return new Intl.NumberFormat(undefined, { style: "currency", currency: s.awardCurrency, maximumFractionDigits: 0 }).format(Number(s.awardValue));
  return "Award details available";
}

export function ScholarshipCard({ scholarship }: { scholarship: PublicScholarship }) {
  const date = scholarship.deadline ? new Date(scholarship.deadline) : null;
  return <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-violet-soft/70 shadow-[0_16px_42px_rgba(17,31,65,0.06)] transition duration-300 hover:-translate-y-1 hover:border-violet/30 hover:shadow-[0_24px_54px_rgba(37,66,145,0.12)]">
    <div className="h-2 bg-gradient-to-r from-blue to-violet" /><div className="flex flex-1 flex-col p-5 sm:p-6"><p className="inline-flex w-fit items-center gap-2 rounded-full bg-violet-soft px-3 py-1 text-xs font-bold text-violet"><GraduationCap className="h-3.5 w-3.5" />{scholarshipAward(scholarship)}</p><h2 className="mt-4 font-display text-xl font-extrabold leading-tight text-navy sm:text-2xl"><Link href={`/scholarships/${encodeURIComponent(scholarship.slug)}`} className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue">{scholarship.name}</Link></h2>{scholarship.providerName && <p className="mt-1 text-sm font-semibold text-slate-500">{scholarship.providerName}</p>}<p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{scholarship.description}</p><div className="mt-4 flex flex-wrap gap-2">{scholarship.eligibleCountries.slice(0, 3).map((country) => <span key={country} className="inline-flex items-center gap-1 rounded-lg bg-blue-soft px-2.5 py-1 text-xs font-semibold text-blue-dark"><Globe2 className="h-3.5 w-3.5" />{country}</span>)}</div><div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-slate-200 pt-4 mt-5 text-xs text-slate-500">{date ? <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />Deadline {date.toLocaleDateString(undefined, { dateStyle: "medium" })}</span> : <span>Check current award availability</span>}<Link href={`/scholarships/${encodeURIComponent(scholarship.slug)}`} className="inline-flex min-h-9 items-center gap-1 font-bold text-blue-dark group-hover:text-violet">Details <ArrowUpRight className="h-4 w-4" /></Link></div></div>
  </article>;
}
