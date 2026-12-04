import Image from "next/image";
import { ActiveFilters } from "@/components/active-filters";
import { singleParam } from "@/lib/search-params";
import Link from "next/link";
import { DetailUnavailable } from "@/components/detail-unavailable";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpenCheck, Building2, MapPin } from "lucide-react";
import { ProgramCard } from "@/components/program-card";
import { getDestinations, getPrograms, programLevelLabel, type DetailResult, type PublicDestination } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";

type PageProps = { params: Promise<{ country: string }>; searchParams: Promise<{ page?: string | string[]; q?: string | string[]; level?: string | string[]; field?: string | string[] }> };

async function findDestination(slug: string): Promise<DetailResult<PublicDestination>> {
  const catalog = await getDestinations();
  if (!catalog.available) return { status: "unavailable" };
  const value = catalog.destinations.find((destination) => destination.slug === slug);
  return value ? { status: "found", value } : { status: "missing" };
}

export async function generateMetadata({ params }: Pick<PageProps, "params">) {
  const { country: slug } = await params;
  const result = await findDestination(slug);
  if (result.status !== "found") return pageMetadata({ title: result.status === "unavailable" ? "Destination temporarily unavailable" : "Study programs by country", description: "Explore study abroad programs by destination.", path: `/destinations/${encodeURIComponent(slug)}`, noIndex: true });
  const destination = result.value;
  return pageMetadata({ title: `Study in ${destination.country} | Universities and programs`, description: `Browse ${destination.programCount} study programs at ${destination.universityCount} universities in ${destination.country}. Explore popular study areas, levels, and course details.`, path: `/destinations/${encodeURIComponent(destination.slug)}`, keywords: [`study in ${destination.country}`, `${destination.country} universities`, `${destination.country} courses`] });
}

function pageHref(path: string, filters: Record<string, string>, page: number) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  if (page > 1) query.set("page", String(page));
  return query.size ? `${path}?${query}` : path;
}

export default async function DestinationPage({ params, searchParams }: PageProps) {
  const [{ country: slug }, rawSearch] = await Promise.all([params, searchParams]);
  const result = await findDestination(slug);
  if (result.status === "unavailable") return <DetailUnavailable subject="destination" backHref="/destinations" backLabel="Browse destinations" />;
  if (result.status !== "found") notFound();
  const destination = result.value;
  const page = Math.max(1, Number.parseInt(singleParam(rawSearch.page), 10) || 1);
  const path = `/destinations/${encodeURIComponent(destination.slug)}`;
  const filters = { q: singleParam(rawSearch.q), level: singleParam(rawSearch.level), field: singleParam(rawSearch.field) };
  const isFiltered = Object.values(filters).some(Boolean);
  const catalog = await getPrograms({ country: destination.country, page, ...filters });

  return <>
    <section className="relative overflow-hidden bg-ivory py-12 sm:py-16"><div aria-hidden="true" className="absolute -right-16 -top-28 h-80 w-80 rounded-full bg-gradient-to-br from-blue/10 to-violet/10 blur-2xl" /><div className="site-container relative"><Link href="/destinations" className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-blue-dark hover:text-violet"><ArrowLeft aria-hidden="true" className="h-4 w-4" />All destinations</Link><div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,.6fr)] lg:items-center"><div><p className="eyebrow">Study destination</p><h1 className="mt-3 font-display text-4xl font-extrabold leading-tight text-navy sm:text-6xl">Study in {destination.country}</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">Explore courses and programs offered by universities in {destination.country}. Compare study levels and subject areas, then open any listing for full details.</p><div className="mt-5 flex flex-wrap gap-3"><a href="#country-programs" className="btn-primary">View programs</a><a href="#country-universities" className="btn-secondary">Universities</a></div></div><div className="space-y-3">{destination.image.imageUrl && <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-blue-soft"><Image src={destination.image.imageUrl} alt={`Study destination in ${destination.country}`} fill unoptimized sizes="(max-width:1024px) 100vw, 460px" className="object-cover" /></div>}<div className="grid grid-cols-2 gap-3"><div className="surface-card p-4"><BookOpenCheck className="h-5 w-5 text-blue" /><p className="mt-2 font-display text-2xl font-extrabold text-navy">{destination.programCount}</p><p className="text-xs font-semibold text-slate-500">Programs</p></div><div className="surface-card p-4"><Building2 className="h-5 w-5 text-violet" /><p className="mt-2 font-display text-2xl font-extrabold text-navy">{destination.universityCount}</p><p className="text-xs font-semibold text-slate-500">Universities</p></div></div></div></div>
      {destination.topFields.length > 0 && <div className="mt-7 flex flex-wrap items-center gap-2"><span className="mr-1 text-sm font-bold text-slate-600">Popular areas</span>{destination.topFields.slice(0, 6).map(({ field }) => <Link key={field} href={pageHref(path, { ...filters, field }, 1)} className="btn-secondary">{field}</Link>)}</div>}
    </div></section>

    <section id="country-programs" className="section-space pt-10"><div className="site-container">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Full country catalog</p><h2 className="mt-2 font-display text-2xl font-extrabold text-navy sm:text-3xl">Programs in {destination.country}</h2><p className="mt-1 text-sm text-slate-600">{catalog.available ? `${catalog.pagination.total} ${catalog.pagination.total === 1 ? "program" : "programs"} available` : "Catalog connection unavailable"}</p></div>{catalog.available && catalog.pagination.pageCount > 1 && <p className="text-sm font-semibold text-slate-500">Page {catalog.pagination.page} of {catalog.pagination.pageCount}</p>}</div>
          <form action={path} method="get" role="search" aria-label={`Search programs in ${destination.country}`} className="surface-card mt-4 grid items-end gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <div><label htmlFor="country-program-query" className="field-label">Program or university</label><input id="country-program-query" name="q" type="search" className="field-control" defaultValue={filters.q} /></div>
            <div><label htmlFor="country-program-level" className="field-label">Study level</label><select id="country-program-level" name="level" className="field-control" defaultValue={filters.level}><option value="">All levels</option>{destination.levels.map(({ level }) => <option key={level} value={level}>{programLevelLabel(level)}</option>)}</select></div>
            {filters.field && <input type="hidden" name="field" value={filters.field} />}
            <button type="submit" className="btn-primary">Filter programs</button>
          </form>
          <ActiveFilters path={path} values={filters} labels={{ level: programLevelLabel }} />
          {!catalog.available ? <div role="status" className="surface-card mt-6 p-8 text-center"><h3 className="font-display text-lg font-bold text-navy">Programs are temporarily unavailable</h3><p className="mt-2 text-sm text-slate-600">Please try again shortly or contact an advisor to explore {destination.country}.</p><Link href="/contact" className="btn-primary mt-5">Ask an advisor <ArrowRight className="h-4 w-4" /></Link></div>
            : catalog.programs.length ? <div className="mt-6 grid gap-5 sm:grid-cols-2">{catalog.programs.map((program) => <ProgramCard key={program.id} program={program} />)}</div>
            : <div className="surface-card mt-6 p-8 text-center"><h3 className="font-display text-lg font-bold text-navy">{isFiltered ? "No programs match these filters" : "No programs are listed for this country right now"}</h3><Link href={isFiltered ? path : "/destinations"} className="btn-secondary mt-5">{isFiltered ? "Clear filters" : "Explore other destinations"}</Link></div>}
          {catalog.available && catalog.pagination.pageCount > 1 && <nav aria-label="Country program pages" className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5"><span className="text-sm text-slate-500">Showing page {catalog.pagination.page} of {catalog.pagination.pageCount}</span><div className="flex gap-2">{catalog.pagination.page > 1 && <Link className="btn-secondary" href={pageHref(path, filters, catalog.pagination.page - 1)}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Previous</Link>}{catalog.pagination.page < catalog.pagination.pageCount && <Link className="btn-secondary" href={pageHref(path, filters, catalog.pagination.page + 1)}>Next<ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>}</div></nav>}
        </div>
        <aside id="country-universities" className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-28"><h2 className="font-display text-lg font-extrabold text-navy">At a glance</h2><dl className="mt-4 space-y-4 text-sm"><div><dt className="text-slate-500">Study levels</dt><dd className="mt-1 font-semibold text-navy">{destination.levels.length ? destination.levels.slice(0, 6).map(({ level }) => programLevelLabel(level)).join(", ") : "See available programs"}</dd></div><div><dt className="text-slate-500">Cities represented</dt><dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-navy"><MapPin aria-hidden="true" className="h-4 w-4 text-blue" />{destination.cityCount}</dd></div></dl>{destination.universities.length > 0 && <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-bold text-navy">Featured universities</h3><ul className="mt-3 space-y-3">{destination.universities.slice(0, 5).map((university) => <li key={university.name}><p className="text-sm font-semibold text-navy">{university.name}</p><p className="text-xs text-slate-500">{[university.city, `${university.programCount} programs`].filter(Boolean).join(" · ")}</p></li>)}</ul></div>}<Link href="/contact" className="btn-primary mt-6 w-full">Talk to an advisor <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></aside>
      </div>
    </div></section>
  </>;
}
