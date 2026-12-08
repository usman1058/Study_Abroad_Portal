import { AdPlacementUnit } from "@/components/ad-placement-unit";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import { ProgramCard } from "@/components/program-card";
import { catalogHref, destinationHref, getDestinations, getPrograms, getPublicAdPlacements, programLevelLabel, type DetailResult, type PublicDestination } from "@/lib/portal";
import { singleParam } from "@/lib/search-params";
import { pageMetadata } from "@/lib/seo";
import { RevealMotion } from "@/components/reveal-motion";
import editorial from "../../editorial.module.css";
import styles from "../../discovery.module.css";

type PageProps = { params: Promise<{ country: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function findDestination(slug: string): Promise<DetailResult<PublicDestination>> {
  const catalog = await getDestinations();
  if (!catalog.available) return { status: "unavailable" };
  const value = catalog.destinations.find((destination) => destination.slug === slug);
  return value ? { status: "found", value } : { status: "missing" };
}

export async function generateMetadata({ params }: Pick<PageProps, "params">) {
  const { country: slug } = await params;
  const result = await findDestination(slug);
  if (result.status !== "found") return pageMetadata({ title: "Study programs by country", description: "Explore study abroad programs by destination.", path: destinationHref(slug), noIndex: true });
  const { country, programCount, universityCount } = result.value;
  return pageMetadata({ title: `Study in ${country}`, description: `Browse ${programCount} study programs at ${universityCount} universities in ${country}. Compare subjects, study levels, and tuition.`, path: destinationHref(slug) });
}

function resultHref(path: string, filters: Record<string, string>, page = 1) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  if (page > 1) query.set("page", String(page));
  return `${path}${query.size ? `?${query}` : ""}#country-programs`;
}

export default async function DestinationPage({ params, searchParams }: PageProps) {
  const [{ country: slug }, raw] = await Promise.all([params, searchParams]);
  const result = await findDestination(slug);
  if (result.status === "unavailable") return <div className={styles.page}><section className={`site-container ${styles.section}`}><h1 className={styles.detailTitle}>Destination temporarily unavailable</h1><p className={styles.lead}>You can still browse the program catalog or talk to an advisor.</p><div className={styles.actions}><Link href="/applications" className={`${styles.button} ${styles.primary}`}>Browse programs</Link><Link href="/contact" className={styles.button}>Talk to an advisor</Link></div></section></div>;
  if (result.status !== "found") notFound();
  const destination = result.value;
  const { country, image, programCount, cityCount, universityCount, universities, levels, topFields } = destination;
  const filters = { q: singleParam(raw.q), level: singleParam(raw.level, 80), field: singleParam(raw.field, 100) };
  const path = destinationHref(slug);
  const [catalog, ads] = await Promise.all([getPrograms({ country, page: singleParam(raw.page) || "1", ...filters }), getPublicAdPlacements()]);
  const active = Object.entries(filters).filter(([, value]) => value);
  const { page, pageCount, total } = catalog.pagination;
  const fullCatalog = catalogHref({ country, ...filters });
  const stats = [{ label: "Programs", count: programCount, href: "#country-programs" }, { label: "Universities", count: universityCount, href: universities.length > 0 ? "#country-universities" : undefined }, { label: "Cities", count: cityCount }];

  return (
    <div className={`${styles.page} ${editorial.motion}`}>
      <RevealMotion key={`${path}:${JSON.stringify(filters)}:${page}`} type="editorial" />
      <section className={styles.hero}>
        <div className="site-container">
          <Link href="/destinations" className={styles.back}><ArrowLeft aria-hidden="true" /> All destinations</Link>
          <div className={`${styles.heroGrid} ${editorial.entrance}`}>
            <div>
              <p className={styles.kicker}>Study destination</p>
              <h1 className={styles.title}>Study in <em>{country}.</em></h1>
              <p className={styles.lead}>Compare programs and tuition, explore universities, and find a course that fits your plans in {country}.</p>
              <div className={styles.actions}>
                <a href="#country-programs" className={`${styles.button} ${styles.primary}`}>View programs <ArrowDown aria-hidden="true" /></a>
                {universities.length > 0 && <a href="#country-universities" className={styles.button}>Universities</a>}
              </div>
            </div>
            <div>
              {image.imageUrl && <div className={styles.photo}><Image src={image.imageUrl} alt="" fill unoptimized sizes="(max-width: 760px) 100vw, 550px" fetchPriority="high" /></div>}
              <dl className={styles.stats}>{stats.map(({ label, count, href }) => <div key={label} className={href ? `${styles.detailTile} linked-card` : undefined}><dt>{href ? <a href={href} className="card-primary-link" aria-label={`See ${label.toLowerCase()} in ${country}`}>{label}</a> : label}</dt><dd>{count.toLocaleString("en")}</dd></div>)}</dl>
            </div>
          </div>
        </div>
      </section>

      <section id="country-programs" className={styles.section} aria-labelledby="country-results-title">
        <div className="site-container">
          <div className={styles.sectionHead} data-editorial-reveal>
            <div><h2 id="country-results-title" className={styles.heading}>Programs in {country}</h2><p>{catalog.available ? `${total.toLocaleString("en")} ${total === 1 ? "program" : "programs"} found` : "Catalog temporarily unavailable"}</p></div>
            <Link href={fullCatalog} className={styles.textLink}>Open in the full catalog <ArrowUpRight aria-hidden="true" /></Link>
          </div>
          <div className={styles.panel} data-editorial-reveal>
            <Form key={JSON.stringify(filters)} action={`${path}#country-programs`} role="search" aria-label={`Search programs in ${country}`} className={styles.filters}>
              <div><label htmlFor="country-query">Program name or subject</label><input id="country-query" name="q" type="search" maxLength={120} defaultValue={filters.q} placeholder="e.g. Business" /></div>
              <div><label htmlFor="country-level">Study level</label><select id="country-level" name="level" defaultValue={filters.level}><option value="">All study levels</option>{levels.map(({ level }) => <option key={level} value={level}>{programLevelLabel(level)}</option>)}</select></div>
              {filters.field && <input name="field" type="hidden" value={filters.field} />}
              <button type="submit" className={`${styles.button} ${styles.primary}`}>Search programs <ArrowRight aria-hidden="true" /></button>
            </Form>
            {topFields.length > 0 && <div className={`${styles.chips} mb-0 items-center`}><strong className="text-sm">Popular subjects</strong>{topFields.map(({ field }) => <Link key={field} href={resultHref(path, { ...filters, q: "", field })} className={styles.chip}>{field}</Link>)}</div>}
          </div>
          {active.length > 0 && <ul className={styles.chips} aria-label="Active filters">{active.map(([key, value]) => {
            const label = key === "level" ? programLevelLabel(value) : value;
            return <li key={key}><Link href={resultHref(path, { ...filters, [key]: "" })} aria-label={`Remove filter ${label}`} className={styles.chip}>{label} <X aria-hidden="true" /></Link></li>;
          })}<li><Link href={resultHref(path, {})} className={styles.textLink}>Clear filters</Link></li></ul>}

          {catalog.programs.length ? <div className={`${styles.grid} mt-4`}>{catalog.programs.map((program) => <ProgramCard key={program.id} program={program} countryFilter={country} />)}</div>
            : <div className={`${styles.panel} ${styles.balanced} mt-4`} role="status" data-editorial-reveal>
              <h2>{!catalog.available ? "Programs are temporarily unavailable" : active.length ? "No programs match these filters" : `No programs are listed in ${country} yet`}</h2>
              <p>{catalog.available && active.length ? "Try a different subject or remove a filter." : "Talk to an advisor to explore your next step."}</p>
              <div className={`${styles.actions} justify-center`}><Link href={catalog.available && active.length ? resultHref(path, {}) : "/contact"} className={styles.button}>{catalog.available && active.length ? "Reset search" : "Talk to an advisor"}</Link></div>
            </div>}
          {pageCount > 1 && <nav className={styles.pagination} aria-label="Country program pages" data-editorial-reveal><p>Page {page} of {pageCount}</p><div>
            {page > 1 && <Link href={resultHref(path, filters, page - 1)} className={styles.button}><ArrowLeft aria-hidden="true" /> Previous</Link>}
            {page < pageCount && <Link href={resultHref(path, filters, page + 1)} className={styles.button}>Next <ArrowRight aria-hidden="true" /></Link>}
          </div></nav>}
          {catalog.programs.length > 0 && <AdPlacementUnit placement={ads.placements.find(({ key }) => key === "destination.detail.inline")} />}
        </div>
      </section>

      {universities.length > 0 && <section id="country-universities" className={`${styles.section} ${styles.tinted}`} aria-labelledby="country-universities-title">
        <div className="site-container">
          <div className={styles.sectionHead} data-editorial-reveal><div><h2 className={styles.heading} id="country-universities-title">Universities in {country}</h2><p>Choose a university to see its study programs.</p></div></div>
          <ul className={styles.uniList}>{universities.map((university, index) => <li key={`${university.name}-${university.city}-${index}`} data-editorial-reveal>
            <Link href={catalogHref({ country, university: university.name })} aria-label={`Browse programs at ${university.name}`}><span><strong>{university.name}</strong><small>{[university.city, `${university.programCount} ${university.programCount === 1 ? "program" : "programs"}`].filter(Boolean).join(" · ")}</small></span><ArrowUpRight aria-hidden="true" /></Link>
          </li>)}</ul>
        </div>
      </section>}
    </div>
  );
}
