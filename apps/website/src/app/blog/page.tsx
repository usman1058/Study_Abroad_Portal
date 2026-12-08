import Form from "next/form";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpenText, Search } from "lucide-react";
import { Fragment } from "react";
import { AdPlacementUnit } from "@/components/ad-placement-unit";
import { BlogArticleCard } from "@/components/blog-article-card";
import { EditorialFilters, EditorialPagination } from "@/components/editorial-listing";
import { RevealMotion } from "@/components/reveal-motion";
import { guideTopic, guideTopics, listingHref } from "@/lib/editorial";
import { getBlogListing, getPublicAdPlacements } from "@/lib/portal";
import { singleParam } from "@/lib/search-params";
import { pageMetadata } from "@/lib/seo";
import { FilterPanel } from "../applications/catalog-controls";
import catalog from "../applications/catalog.module.css";
import layout from "../discovery.module.css";
import styles from "../editorial.module.css";

export const metadata = pageMetadata({ title: "Study abroad guides", description: "Explore CheckMyUni guides on applications, scholarships, study programs, and short courses.", path: "/blog" });
const path = "/blog";
const anchor = "guide-results";

export default async function BlogPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const filters = { q: singleParam(raw.q, 100), category: guideTopics.find(({ value }) => value === raw.category)?.value ?? "", tag: singleParam(raw.tag, 40) };
  const filtered = Object.values(filters).some(Boolean);
  const [listing, ads] = await Promise.all([getBlogListing({ ...filters, page: singleParam(raw.page) || "1" }), getPublicAdPlacements()]);
  const ad = (key: string) => ads.placements.find((item) => item.key === `blog.list.${key}`);
  const { page, pageCount, total } = listing.pagination;
  const featured = !filtered && page === 1 ? listing.featured : null;
  const posts = featured ? [featured, ...listing.posts.filter((post) => post.slug !== featured.slug)] : listing.posts;
  const endAd = ad("end") ?? (!ads.configuredKeys.includes("blog.list.end") && posts.length < 4 ? ad("inline") : undefined);
  const revision = JSON.stringify([filters, page]);

  return <div className={`${catalog.catalog} ${styles.motion}`}>
    <RevealMotion key={`motion:${revision}`} type="editorial" />
    <section className={catalog.hero} aria-labelledby="guide-list-title">
      <div className={`site-container ${catalog.heroInner} ${styles.entrance}`}>
        <div><p className={catalog.eyebrow}>CheckMyUni journal</p><h1 className={catalog.title} id="guide-list-title">Study abroad <em>guides.</em></h1><p className={catalog.lead}>Find practical advice on choosing a program, funding your studies, and preparing your application.</p></div>
        <aside className={catalog.subjectPanel} aria-labelledby="guide-topic-shortcuts">
          <BookOpenText className={catalog.subjectIcon} aria-hidden="true" />
          <h2 id="guide-topic-shortcuts">Explore by topic</h2>
          <ul>{guideTopics.filter(({ value }) => value).map(({ value, label }) => <li key={value}><Link href={listingHref(path, { category: value }, 1, anchor)}>{label} <ArrowUpRight aria-hidden="true" /></Link></li>)}</ul>
        </aside>
      </div>
    </section>
    <Form key={revision} action={`${path}#${anchor}`} className={`site-container ${catalog.workspace}`}>
      <div role="search" aria-label="Search guides" className={catalog.search}>
        <div className={catalog.query}>
          <label htmlFor="guide-keyword">Guide title or keyword</label>
          <div><Search aria-hidden="true" /><input id="guide-keyword" name="q" type="search" defaultValue={filters.q} maxLength={100} placeholder="e.g. Scholarships or applications" /></div>
        </div>
        <button type="submit" className={catalog.primary}>Search guides <ArrowRight aria-hidden="true" /></button>
      </div>
      <div className={catalog.layout}>
        <FilterPanel count={Number(Boolean(filters.category)) + Number(Boolean(filters.tag))}>
          <div className={catalog.filters}>
            <fieldset className={catalog.filterGroup}>
              <legend>Guide topic</legend>
              <div className={catalog.optionList}>
                {guideTopics.map(({ value, label }) => <label key={value} className={catalog.option}><input type="radio" name="category" value={value} defaultChecked={filters.category === value} /><span>{label}</span></label>)}
              </div>
            </fieldset>
            <div className={`${catalog.filterGroup} ${styles.field}`}>
              <label htmlFor="guide-tag">Tag</label>
              <input id="guide-tag" name="tag" type="search" defaultValue={filters.tag} maxLength={40} placeholder="e.g. Visa" />
            </div>
          </div>
          <div className={catalog.filterActions}>
            <button type="submit" className={catalog.primary}>Apply filters</button>
            {(filters.category || filters.tag) && <Link href={listingHref(path, { q: filters.q }, 1, anchor)}>Reset advanced filters</Link>}
          </div>
        </FilterPanel>
        <section id={anchor} className={catalog.results} aria-labelledby="guide-results-title">
          <div className={catalog.resultHead} data-editorial-reveal><div><h2 id="guide-results-title">{filtered ? "Matching guides" : "Latest guides"}</h2><p aria-live="polite">{listing.available ? `${total.toLocaleString("en")} ${total === 1 ? "guide" : "guides"} found` : "The journal is temporarily unavailable"}</p></div></div>
          <EditorialFilters path={path} anchor={anchor} filters={filters} labels={{ category: guideTopic }} />
          {posts.length > 0 ? <div className={catalog.grid}>{posts.map((post, index) => <Fragment key={post.slug}>
            <div className={styles.guideResult} data-editorial-reveal><BlogArticleCard post={post} /></div>
            {(index + 1) % 4 === 0 && <AdPlacementUnit
              placement={ad(index === 3 ? "inline" : "inline.2") ?? (index === posts.length - 1 && pageCount === 1 ? ad("end") : undefined)}
              className={catalog.ad}
            />}
          </Fragment>)}</div>
            : !featured && <div className={`${layout.panel} ${styles.empty}`} role="status" data-editorial-reveal>
              <h2>{!listing.available ? "We couldn’t load the guides" : filtered ? "No guides match these filters" : "No guides have been published yet"}</h2>
              <p>{filtered && listing.available ? "Try a different search or choose another topic." : "Explore study programs and funding while you wait."}</p>
              <div className={layout.actions}>{filtered && listing.available ? <Link href={listingHref(path, {}, 1, anchor)} className={`${layout.button} ${layout.primary}`}>Reset search</Link> : <><Link href="/applications" className={`${layout.button} ${layout.primary}`}>Browse programs</Link><Link href="/scholarships" className={layout.button}>Explore scholarships</Link></>}</div>
            </div>}
          <EditorialPagination path={path} anchor={anchor} filters={filters} page={page} pageCount={pageCount} label="Guide result pages" />
          {posts.length > 0 && (pageCount > 1 || posts.length % 4 !== 0) && <AdPlacementUnit
            placement={endAd}
          />}
        </section>
      </div>
    </Form>
  </div>;
}
