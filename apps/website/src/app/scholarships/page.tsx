import Form from "next/form";
import Link from "next/link";
import { Fragment } from "react";
import { ArrowUpRight, Award, ChevronDown, SlidersHorizontal } from "lucide-react";
import { AdPlacementUnit } from "@/components/ad-placement-unit";
import { EditorialFilters, EditorialPagination, EditorialSearch } from "@/components/editorial-listing";
import { RevealMotion } from "@/components/reveal-motion";
import { ScholarshipCard } from "@/components/scholarship-card";
import { categoryLabel, deadlineOptions, listingHref } from "@/lib/editorial";
import { getPublicAdPlacements, getScholarshipListing, programLevelLabel } from "@/lib/portal";
import { singleParam } from "@/lib/search-params";
import { pageMetadata } from "@/lib/seo";
import layout from "../discovery.module.css";
import styles from "../editorial.module.css";

export const metadata = pageMetadata({ title: "Scholarships for international students", description: "Compare study abroad scholarships, eligibility, award amounts, and deadlines, then find the provider’s application information.", path: "/scholarships" });
const path = "/scholarships";
const anchor = "scholarship-results";

function FilterSelect({ name, label, emptyLabel, value, options }: { name: string; label: string; emptyLabel?: string; value: string; options: { value: string; label: string }[] }) {
  if (!options.length && !value) return null;
  const id = `scholarship-${name}`;
  return <div className={styles.field}><label htmlFor={id}>{label}</label><select id={id} name={name} defaultValue={value}>
    {emptyLabel && <option value="">{emptyLabel}</option>}
    {value && !options.some((option) => option.value === value) && <option value={value}>{value}</option>}
    {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
  </select></div>;
}

export default async function ScholarshipsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const filters = {
    q: singleParam(raw.q, 100), country: singleParam(raw.country, 80), category: singleParam(raw.category, 80), level: singleParam(raw.level, 80),
    deadline: deadlineOptions.find(({ value }) => value === raw.deadline)?.value ?? "",
  };
  const active = [filters.country, filters.category, filters.level, filters.deadline].filter(Boolean).length;
  const filtered = Boolean(filters.q || active);
  const [listing, ads] = await Promise.all([getScholarshipListing({ ...filters, page: singleParam(raw.page) || "1" }), getPublicAdPlacements()]);
  const placements = [1, 2, 3].map((slot) =>
    ads.placements.find(({ key }) => key === (slot === 1 ? "scholarship.list.inline" : `scholarship.list.inline.${slot}`)),
  );
  const { page, pageCount, total } = listing.pagination;
  const revision = JSON.stringify([filters, page]);

  return <div className={`${layout.page} ${styles.motion}`}>
    <RevealMotion key={revision} type="editorial" />
    <section className={layout.hero}>
      <div className={`site-container ${layout.heroGrid} ${styles.entrance}`}>
        <div className={styles.heroCopy}><p className={layout.kicker}>Study abroad funding</p><h1 className={layout.title}>Find <em>scholarships.</em></h1><p className={layout.lead}>Compare awards, check eligibility and deadlines, and see how to apply through each provider.</p></div>
        <aside className={`${styles.heroAside} linked-card`}><Award aria-hidden="true" /><h2>Plan your funding</h2><p>Read our scholarship guides before you start an application.</p><Link href="/blog?category=SCHOLARSHIP" className={`${layout.textLink} card-primary-link mt-2`}>Read funding guides <ArrowUpRight aria-hidden="true" /></Link></aside>
      </div>
    </section>
    <section className={layout.section} aria-labelledby="scholarship-results-title">
      <div className="site-container">
        <Form key={revision} action={`${path}#${anchor}`} role="search" aria-label="Search scholarships" className={`${layout.panel} ${styles.searchPanel}`}>
          <EditorialSearch id="scholarship-keyword" label="Search scholarships" value={filters.q} placeholder="Try an award name, provider, or subject" />
          <details className={styles.filterDetails} open={active > 0 || undefined}>
            <summary><SlidersHorizontal aria-hidden="true" /> More filters{active ? ` (${active} active)` : ""}<ChevronDown aria-hidden="true" /></summary>
            <div className={styles.filterGroup}>
              <FilterSelect name="country" label="Eligible destination" emptyLabel="All destinations" value={filters.country} options={listing.countries.map((value) => ({ value, label: value }))} />
              <FilterSelect name="category" label="Award category" emptyLabel="All categories" value={filters.category} options={listing.categories.map((value) => ({ value, label: categoryLabel(value) }))} />
              <FilterSelect name="level" label="Study level" emptyLabel="All levels" value={filters.level} options={listing.studyLevels.map((value) => ({ value, label: programLevelLabel(value) }))} />
              <FilterSelect name="deadline" label="Deadline" value={filters.deadline} options={deadlineOptions} />
              <button type="submit" className={`${layout.button} ${layout.primary}`}>Apply filters</button>
            </div>
          </details>
        </Form>
        <EditorialFilters path={path} anchor={anchor} filters={filters} labels={{ category: categoryLabel, level: programLevelLabel, deadline: (value) => deadlineOptions.find((option) => option.value === value)?.label ?? value }} />
        <div id={anchor} className={styles.results}>
          <div className={layout.sectionHead} data-editorial-reveal><div><h2 id="scholarship-results-title" className={layout.heading}>Scholarship listings</h2><p aria-live="polite">{listing.available ? `${total.toLocaleString("en")} ${total === 1 ? "award" : "awards"} found` : "Scholarship listings are temporarily unavailable"}</p></div></div>
          {listing.scholarships.length > 0 ? (
            <div className={`${styles.cards} ${styles.scholarshipCards}`}>
              {listing.scholarships.map((scholarship, index) => (
                <Fragment key={scholarship.slug}>
                  <div data-editorial-reveal><ScholarshipCard scholarship={scholarship} /></div>
                  {(index + 1) % 4 === 0 && <AdPlacementUnit
                    placement={placements[(index + 1) / 4 - 1]}
                    className={styles.scholarshipAd}
                  />}
                </Fragment>
              ))}
            </div>
          )
            : <div className={`${layout.panel} ${styles.empty}`} role="status" data-editorial-reveal>
              <h2>{!listing.available ? "We couldn’t load the scholarships" : filtered ? "No scholarships match these filters" : "No scholarships are listed yet"}</h2>
              <p>{filtered && listing.available ? "Try a different keyword or remove a filter to see more awards." : "An advisor can help you explore funding options."}</p>
              <div className={layout.actions}>{filtered && listing.available ? <Link href={listingHref(path, {}, 1, anchor)} className={`${layout.button} ${layout.primary}`}>Reset search</Link> : <><Link href="/contact" className={`${layout.button} ${layout.primary}`}>Ask an advisor</Link><Link href="/blog?category=SCHOLARSHIP" className={layout.button}>Read funding guides</Link></>}</div>
            </div>}
          <EditorialPagination path={path} anchor={anchor} filters={filters} page={page} pageCount={pageCount} label="Scholarship result pages" />
        </div>
      </div>
    </section>
  </div>;
}
