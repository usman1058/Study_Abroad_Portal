import { ActiveFilters } from "@/components/active-filters";
import { singleParam } from "@/lib/search-params";
import { pageMetadata } from "@/lib/seo";
import { Fragment } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search, SlidersHorizontal, Globe2 } from "lucide-react";
import { ProgramCard } from "@/components/program-card";
import { getPrograms, getPublicAdPlacements, programLevelLabel } from "@/lib/portal";
import { AdPlacementUnit } from "@/components/ad-placement-unit";

export const metadata = pageMetadata({ title: 'Study programs and universities', description: 'Search study abroad programs by destination, program area, and study level. Compare tuition, entry requirements, and university details in the CheckMyUni catalog.', path: '/applications', keywords: 'study abroad programs, university courses, international students' });

type SearchParams = Promise<{ q?: string | string[]; country?: string | string[]; level?: string | string[]; field?: string | string[]; page?: string | string[] }>;

function hrefFor(params: Record<string, string | string[]>, page?: number) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) if (item) query.append(key, item);
  }
  if (page && page > 1) query.set("page", String(page));
  const queryString = query.toString();
  return queryString ? `/applications?${queryString}` : "/applications";
}

export default async function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const countries = (Array.isArray(raw.country) ? raw.country : raw.country ? [raw.country] : []).map((country) => country.trim().slice(0, 80)).filter(Boolean).filter((country, index, all) => all.indexOf(country) === index).slice(0, 20);
  const filters = { q: singleParam(raw.q, 120), countries, level: singleParam(raw.level), field: singleParam(raw.field), page: singleParam(raw.page) || "1" };
  const catalog = await getPrograms({ q: filters.q, country: filters.countries, level: filters.level, field: filters.field, page: filters.page });
  const placement = (await getPublicAdPlacements()).placements.find((item) => item.key === "program.list.inline");
  const params = { q: filters.q, country: filters.countries, level: filters.level, field: filters.field };
  const activeFilterCount = Number(Boolean(filters.q)) + filters.countries.length + Number(Boolean(filters.level)) + Number(Boolean(filters.field));

  return <>
    <section className="bg-ivory py-14 sm:py-20"><div className="site-container"><p className="eyebrow">Explore opportunities</p><h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-tight text-navy sm:text-5xl">Study programs</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">Search the program catalog, compare the details, and open a listing to review entry requirements and next steps.</p><Link href="/destinations" className="mt-5 inline-flex min-h-10 items-center gap-2 font-bold text-blue-dark hover:text-violet"><Globe2 aria-hidden="true" className="h-4 w-4" />Browse programs by country <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div></section>
    <section className="section-space pt-10"><div className="site-container">{(placement?.format === "POPUNDER" || placement?.format === "SOCIAL_BAR") && <AdPlacementUnit placement={placement} />}
      <form action="/applications" method="get" role="search" aria-label="Quick program search" className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-[1_1_14rem]"><label htmlFor="quick-program-search" className="field-label">Program name or subject</label><input className="field-control" id="quick-program-search" name="q" type="search" defaultValue={filters.q} /></div>
        {filters.countries.map((country) => <input key={country} name="country" value={country} type="hidden" />)}
        {filters.level && <input name="level" value={filters.level} type="hidden" />}
        {filters.field && <input name="field" value={filters.field} type="hidden" />}
        <button type="submit" className="btn-primary"><Search aria-hidden className="h-4 w-4" /> Search</button>
      </form>
      <details className="mobile-filter-panel group surface-card p-3 sm:p-5"><summary className="mobile-filter-toggle flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl bg-blue-soft px-4 text-base font-bold text-navy [&::-webkit-details-marker]:hidden"><span className="inline-flex items-center gap-2"><SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-blue" />Filters{activeFilterCount > 0 && <span className="rounded-full bg-white px-2.5 py-0.5 text-sm text-blue">{activeFilterCount} active</span>}</span></summary><form action="/applications" method="get" role="search" aria-label="Search study programs" className="mobile-filter-content catalog-filter mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:items-end">
        {filters.q && <input name="q" value={filters.q} type="hidden" />}
        <fieldset className="catalog-country-filter rounded-2xl border border-slate-200 p-3 sm:p-4 md:col-span-2 xl:col-span-12"><legend className="field-label px-1">Study destinations</legend><p className="-mt-1 mb-3 text-base leading-6 text-slate-600">Select one or more countries to compare their programs.</p><div className="grid max-h-52 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">{catalog.filters.countries.map((country, index) => <label key={country} htmlFor={`catalog-country-${index}`} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-base font-semibold text-slate-700 transition has-[:checked]:border-blue has-[:checked]:bg-blue-soft has-[:checked]:text-blue-dark"><input id={`catalog-country-${index}`} name="country" type="checkbox" value={country} defaultChecked={filters.countries.includes(country)} className="h-4 w-4 shrink-0 accent-blue" /><span className="truncate">{country}</span></label>)}</div></fieldset>
        <div className="xl:col-span-4"><label htmlFor="catalog-level" className="field-label">Study level</label><select id="catalog-level" name="level" defaultValue={filters.level} className="field-control"><option value="">All levels</option>{catalog.filters.levels.map((value) => <option key={value} value={value}>{programLevelLabel(value)}</option>)}</select></div>
        <div className="xl:col-span-4"><label htmlFor="catalog-field" className="field-label">Program area or faculty</label><select id="catalog-field" name="field" defaultValue={filters.field} className="field-control"><option value="">All areas and faculties</option>{catalog.filters.fields.map((value) => <option key={value} value={value}>{value}</option>)}</select></div>
        <div className="flex gap-2 md:col-span-2 xl:col-span-4"><button className="btn-primary min-h-12 w-full text-base"><SlidersHorizontal aria-hidden="true" className="h-4 w-4" /> Apply filters</button>{activeFilterCount > 0 && <Link href="/applications" className="btn-secondary min-h-12 text-base">Reset</Link>}</div>
      </form></details>

      <ActiveFilters path="/applications" values={params} labels={{ level: programLevelLabel, field: (value) => value }} />
      <div className="mt-8 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-display text-3xl font-bold text-navy">Study programs</h2><p className="mt-1 text-base text-slate-600" aria-live="polite">{catalog.available ? `${catalog.pagination.total} ${catalog.pagination.total === 1 ? "program" : "programs"} found` : "Catalog connection unavailable"}</p></div>{catalog.pagination.pageCount > 1 && <p className="text-base text-slate-500">Page {catalog.pagination.page} of {catalog.pagination.pageCount}</p>}</div>
      {!catalog.available ? <div role="status" className="surface-card mt-5 p-8 text-center"><h3 className="font-display text-lg font-bold text-navy">We can’t load program listings right now</h3><p className="mt-2 text-sm text-slate-600">Please try again shortly, or contact an advisor and we’ll help you explore options.</p><Link href="/contact" className="btn-primary mt-5">Contact an advisor <ArrowRight className="h-4 w-4" /></Link></div>
        : catalog.programs.length ? <><div className="catalog-results mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{catalog.programs.map((program, index) => <Fragment key={program.id}><ProgramCard program={program} />{index === 2 && <div className="sm:col-span-2 xl:col-span-3"><AdPlacementUnit placement={placement} label="Sponsored" /></div>}</Fragment>)}</div></>
        : <div className="surface-card mt-5 p-10 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-soft text-blue"><Search className="h-5 w-5" /></div><h3 className="mt-4 font-display text-xl font-bold text-navy">{activeFilterCount ? "No programs match those filters" : "No programs are listed yet"}</h3><p className="mt-2 text-sm text-slate-600">Try a different keyword or clear one or more filters.</p><Link href="/applications" className="btn-secondary mt-5">Clear filters</Link></div>}
      {catalog.available && catalog.pagination.pageCount > 1 && <nav aria-label="Program result pages" className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5"><span className="text-sm text-slate-500">Showing page {catalog.pagination.page} of {catalog.pagination.pageCount}</span><div className="flex gap-2">{catalog.pagination.page > 1 && <Link className="btn-secondary" href={hrefFor(params, catalog.pagination.page - 1)}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Previous</Link>}{catalog.pagination.page < catalog.pagination.pageCount && <Link className="btn-secondary" href={hrefFor(params, catalog.pagination.page + 1)}>Next<ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>}</div></nav>}
    </div></section>
  </>;
}
