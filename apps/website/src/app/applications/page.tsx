import Form from "next/form";
import Link from "next/link";
import { Fragment } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Compass, Search, X } from "lucide-react";
import { AdPlacementUnit } from "@/components/ad-placement-unit";
import { ProgramCard } from "@/components/program-card";
import { catalogHref, getPrograms, getPublicAdPlacements, programLevelLabel } from "@/lib/portal";
import { singleParam } from "@/lib/search-params";
import { pageMetadata } from "@/lib/seo";
import { FilterOptions, FilterPanel } from "./catalog-controls";
import { RevealMotion } from "@/components/reveal-motion";
import editorial from "../editorial.module.css";
import styles from "./catalog.module.css";

export const metadata = pageMetadata({
  title: "Study abroad programs",
  description: "Find study abroad programs by subject, country, study level, and duration. Compare tuition and find the right program for you.",
  path: "/applications",
  keywords: "study abroad programs, university courses, international students",
});

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const durations = [
  { value: "up-to-12", label: "12 months or less" },
  { value: "13-to-24", label: "13 to 24 months" },
  { value: "over-24", label: "More than 24 months" },
];
const number = new Intl.NumberFormat("en");
const subjects = ["Business", "Computer Science", "Engineering"];

function selected(raw: string | string[] | undefined, length: number) {
  const values = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const cleaned = values.map((value) => value.trim().slice(0, length)).filter(Boolean);
  return [...new Map(cleaned.map((value) => [value.toLowerCase(), value])).values()].slice(0, 20);
}

function options(values: string[], applied: string[], labelFor = (value: string) => value) {
  const entries = new Map(values.filter(Boolean).map((value) => [value.toLowerCase(), { value, label: labelFor(value) }]));
  for (const value of applied) {
    const key = value.toLowerCase();
    entries.set(key, { value, label: entries.get(key)?.label ?? labelFor(value) });
  }
  return [...entries.values()];
}

function hrefFor(params: URLSearchParams, page?: number) {
  const query = new URLSearchParams(params);
  if (page && page > 1) query.set("page", String(page));
  return `/applications${query.size ? `?${query}` : ""}#program-results`;
}

function pageNumbers(current: number, last: number) {
  return [...new Set([1, current - 1, current, current + 1, last])]
    .filter((page) => page >= 1 && page <= last).sort((a, b) => a - b);
}

export default async function ApplicationsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const q = singleParam(raw.q, 120);
  const university = singleParam(raw.university, 180);
  const tag = singleParam(raw.tag, 40);
  const country = selected(raw.country, 80);
  const level = selected(raw.level, 80);
  const field = selected(raw.field, 100);
  const selectedDuration = durations.find(({ value }) => raw.duration === value);
  const duration = selectedDuration?.value ?? "";
  const sort = raw.sort === "name-desc" ? "name-desc" : "";
  const [catalog, ads] = await Promise.all([
    getPrograms({ q, country, level, field, university, tag, duration, sort, page: singleParam(raw.page) || "1" }),
    getPublicAdPlacements(),
  ]);
  const ad = (key: string) => ads.placements.find((item) => item.key === `program.list.${key}`);
  const endAd = ad("end") ?? (!ads.configuredKeys.includes("program.list.end") && catalog.programs.length < 4 ? ad("inline") : undefined);
  const countryOptions = options(catalog.filters.countries, country);
  const levelOptions = options(catalog.filters.levels, level, programLevelLabel);
  const fieldOptions = options(catalog.filters.fields, field);
  const applied = [
    ...(q ? [{ key: "q", value: q, label: `“${q}”` }] : []),
    ...(university ? [{ key: "university", value: university, label: university }] : []),
    ...(tag ? [{ key: "tag", value: tag, label: tag }] : []),
    ...([ ["country", country, countryOptions], ["level", level, levelOptions], ["field", field, fieldOptions] ] as const)
      .flatMap(([key, values, choices]) => choices.filter((choice) => values.includes(choice.value)).map((choice) => ({ key, ...choice }))),
    ...(selectedDuration ? [{ key: "duration", ...selectedDuration }] : []),
  ];
  const params = new URLSearchParams(applied.map(({ key, value }) => [key, value]));
  if (sort) params.set("sort", sort);
  const filterCount = country.length + level.length + field.length + Number(Boolean(duration)) + Number(Boolean(university)) + Number(Boolean(tag));
  const { page, pageSize, total, pageCount } = catalog.pagination;
  const pages = pageNumbers(page, pageCount);

  return (
    <div className={`${styles.catalog} ${editorial.motion}`}>
      <RevealMotion key={`${params}:${page}`} type="editorial" />
      <section className={styles.hero} aria-labelledby="catalog-heading">
        <div className={`site-container ${styles.heroInner} ${editorial.entrance}`}>
          <div>
            <p className={styles.eyebrow}>Study abroad with CheckMyUni</p>
            <h1 id="catalog-heading" className={styles.title}>Find your <em>study program.</em></h1>
            <p className={styles.lead}>Search by subject, compare tuition and course length, and find a program that fits your plans.</p>
            <Link href="/destinations" className={`${styles.destinationLink} mt-2`}><Compass aria-hidden="true" /> Browse by destination <ArrowUpRight aria-hidden="true" /></Link>
          </div>
          <aside className={styles.subjectPanel} aria-labelledby="catalog-subject-shortcuts">
            <BookOpen className={styles.subjectIcon} aria-hidden="true" />
            <h2 id="catalog-subject-shortcuts">Explore by subject</h2>
            <ul>{subjects.map((subject) => <li key={subject}><Link href={`${catalogHref({ q: subject })}#program-results`}>{subject} <ArrowUpRight aria-hidden="true" /></Link></li>)}</ul>
          </aside>
        </div>
      </section>

      <Form key={params.toString()} action="/applications#program-results" className={`site-container ${styles.workspace}`}>
        {university && <input type="hidden" name="university" value={university} />}
        {tag && <input type="hidden" name="tag" value={tag} />}
        <div role="search" aria-label="Find a study program" className={styles.search}>
          <div className={styles.query}>
            <label htmlFor="program-keyword">Program name or subject</label>
            <div><Search aria-hidden="true" /><input id="program-keyword" type="search" name="q" placeholder="e.g. Business or Computer Science" defaultValue={q} maxLength={120} /></div>
          </div>
          <button type="submit" className={styles.primary}>Search programs <ArrowRight aria-hidden="true" /></button>
        </div>

        <div className={styles.layout}>
          <FilterPanel count={filterCount}>
            <div className={styles.filters}>
              <FilterOptions name="country" label="Destination" options={countryOptions} selected={country} searchLabel="Find a destination" />
              <FilterOptions name="level" label="Study level" options={levelOptions} selected={level} />
              <FilterOptions name="field" label="Subject area" options={fieldOptions} selected={field} searchLabel="Find a subject area" />
              <div className={styles.duration}>
                <label htmlFor="program-duration">Course duration</label>
                <select id="program-duration" name="duration" defaultValue={duration}>
                  <option value="">Any duration</option>
                  {durations.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
            </div>
            <div className={styles.filterActions}>
              <button type="submit" className={styles.primary}>Apply filters</button>
              {filterCount > 0 && <Link href={hrefFor(new URLSearchParams(q ? { q, ...(sort && { sort }) } : sort ? { sort } : {}))}>Reset advanced filters</Link>}
            </div>
          </FilterPanel>

          <section className={styles.results} id="program-results" aria-labelledby="catalog-results-title">
            <div className={styles.resultHead} data-editorial-reveal>
              <div><h2 id="catalog-results-title">Study programs</h2><p aria-live="polite">{catalog.available ? `${number.format(total)} ${total === 1 ? "program" : "programs"} found` : "Catalog temporarily unavailable"}</p></div>
              <div className={styles.sort}>
                <label htmlFor="program-sort">Sort by</label>
                <select id="program-sort" name="sort" defaultValue={sort}><option value="">Name A–Z</option><option value="name-desc">Name Z–A</option></select>
                <button className={styles.secondary} type="submit" aria-label="Apply sort order">Apply</button>
              </div>
            </div>

            {applied.length > 0 && <ul aria-label="Active filters" className={styles.chips}>
              {applied.map(({ key, value, label }) => {
                const remaining = new URLSearchParams(params);
                remaining.delete(key, value);
                return <li key={`${key}:${value}`}><Link href={hrefFor(remaining)} aria-label={`Remove filter ${label}`}><span>{label}</span><X aria-hidden="true" /></Link></li>;
              })}
              <li><Link href={hrefFor(new URLSearchParams())} className={styles.clear}>Clear all</Link></li>
            </ul>}

            {!catalog.available || !catalog.programs.length ? (
              <div className={styles.empty} role="status" data-editorial-reveal>
                <span><Search aria-hidden="true" /></span>
                <h3>{!catalog.available ? "We couldn’t load the catalog" : applied.length ? "No programs match those filters" : "No study programs are listed yet"}</h3>
                <p>{!catalog.available ? "Try again shortly, or contact an advisor for help finding a program." : applied.length ? "Try a different subject or remove a filter to see more programs." : "Check back for new listings or talk to an advisor about your study options."}</p>
                <Link href={catalog.available && applied.length ? hrefFor(new URLSearchParams()) : "/contact"} className={styles.secondary}>{catalog.available && applied.length ? "Clear all filters" : "Talk to an advisor"} <ArrowUpRight aria-hidden="true" /></Link>
              </div>
            ) : (
              <div className={`catalog-results ${styles.grid}`}>
                {catalog.programs.map((program, index) => <Fragment key={program.id}>
                  <ProgramCard program={program} />
                  {(index + 1) % 4 === 0 && <AdPlacementUnit
                    placement={ad(index === 3 ? "inline" : `inline.${(index + 1) / 4}`) ?? (index === catalog.programs.length - 1 && pageCount === 1 ? ad("end") : undefined)}
                    className={styles.ad}
                  />}
                </Fragment>)}
              </div>
            )}

            {catalog.available && pageCount > 1 && <nav aria-label="Program result pages" className={styles.pagination} data-editorial-reveal>
              <p>Showing {number.format((page - 1) * pageSize + 1)}–{number.format(Math.min(page * pageSize, total))} of {number.format(total)}</p>
              <div>
                {page > 1 && <Link href={hrefFor(params, page - 1)} aria-label="Previous page" className={styles.pageLink}><ArrowLeft aria-hidden="true" /></Link>}
                {pages.map((item, index) => <Fragment key={item}>
                  {index > 0 && item - pages[index - 1] > 1 && <span aria-hidden="true">…</span>}
                  <Link href={hrefFor(params, item)} aria-label={`Page ${item}`} aria-current={item === page ? "page" : undefined} className={styles.pageLink}>{item}</Link>
                </Fragment>)}
                {page < pageCount && <Link href={hrefFor(params, page + 1)} aria-label="Next page" className={styles.pageLink}><ArrowRight aria-hidden="true" /></Link>}
              </div>
            </nav>}
            {catalog.programs.length > 0 && (pageCount > 1 || catalog.programs.length % 4 !== 0) && <AdPlacementUnit
              placement={endAd}
            />}
          </section>
        </div>
      </Form>
    </div>
  );
}
