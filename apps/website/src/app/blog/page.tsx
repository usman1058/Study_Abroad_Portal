import Form from "next/form";
import Link from "next/link";
import { ArrowUpRight, BookOpenText } from "lucide-react";
import { AdPlacementUnit } from "@/components/ad-placement-unit";
import { BlogArticleCard } from "@/components/blog-article-card";
import { EditorialFilters, EditorialPagination, EditorialSearch } from "@/components/editorial-listing";
import { RevealMotion } from "@/components/reveal-motion";
import { guideTopic, guideTopics, listingHref } from "@/lib/editorial";
import { getBlogListing, getPublicAdPlacements } from "@/lib/portal";
import { singleParam } from "@/lib/search-params";
import { pageMetadata } from "@/lib/seo";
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
  const placement = ads.placements.find(({ key }) => key === "blog.list.inline");
  const { page, pageCount, total } = listing.pagination;
  const featured = !filtered && page === 1 ? listing.featured : null;
  const posts = listing.posts.filter((post) => post.slug !== featured?.slug);
  const revision = JSON.stringify([filters, page]);

  return <div className={`${layout.page} ${styles.motion}`}>
    <RevealMotion key={revision} type="editorial" />
    <section className={layout.hero}>
      <div className={`site-container ${layout.heroGrid} ${styles.entrance}`}>
        <div className={styles.heroCopy}><p className={layout.kicker}>CheckMyUni journal</p><h1 className={layout.title}>Study abroad <em>guides.</em></h1><p className={layout.lead}>Find practical advice on choosing a program, funding your studies, and preparing your application.</p></div>
        <aside className={`${styles.heroAside} linked-card`}><BookOpenText aria-hidden="true" /><h2>Find your next step</h2><p>Explore advice for students preparing to apply abroad.</p><a href="#guide-topics" className={`${layout.textLink} card-primary-link mt-2`}>Browse by topic <ArrowUpRight aria-hidden="true" /></a></aside>
      </div>
    </section>
    <section className={layout.section} aria-labelledby="guide-results-title">
      <div className="site-container">
        <Form key={revision} action={`${path}#${anchor}`} role="search" aria-label="Search guides" className={`${layout.panel} ${styles.searchPanel}`}>
          {filters.category && <input name="category" type="hidden" value={filters.category} />}
          {filters.tag && <input name="tag" type="hidden" value={filters.tag} />}
          <EditorialSearch id="guide-keyword" label="Search guides" value={filters.q} placeholder="Try scholarships, applications, or a destination" />
        </Form>
        <nav id="guide-topics" className={styles.topics} aria-label="Guide topics">
          {guideTopics.map(({ value, label }) => <Link key={value} href={listingHref(path, { ...filters, category: value }, 1, anchor)} aria-current={value === filters.category ? "true" : undefined} className={layout.chip}>{label}</Link>)}
        </nav>
        <EditorialFilters path={path} anchor={anchor} filters={filters} labels={{ category: guideTopic }} />
        <div id={anchor} className={styles.results}>
          {featured && <section className={styles.feature} aria-labelledby="featured-guide" data-editorial-reveal><div className={layout.sectionHead}><h2 id="featured-guide" className={layout.heading}>Featured guide</h2></div><BlogArticleCard post={featured} featured /></section>}
          <div className={layout.sectionHead} data-editorial-reveal><div><h2 id="guide-results-title" className={layout.heading}>{filtered ? "Matching guides" : "Latest guides"}</h2><p aria-live="polite">{listing.available ? `${total.toLocaleString("en")} ${total === 1 ? "guide" : "guides"} found` : "The journal is temporarily unavailable"}</p></div></div>
          {posts.length > 0 ? <div className={styles.cards}>{posts.map((post) => <div key={post.slug} data-editorial-reveal><BlogArticleCard post={post} /></div>)}</div>
            : !featured && <div className={`${layout.panel} ${styles.empty}`} role="status" data-editorial-reveal>
              <h2>{!listing.available ? "We couldn’t load the guides" : filtered ? "No guides match these filters" : "No guides have been published yet"}</h2>
              <p>{filtered && listing.available ? "Try a different search or choose another topic." : "Explore study programs and funding while you wait."}</p>
              <div className={layout.actions}>{filtered && listing.available ? <Link href={listingHref(path, {}, 1, anchor)} className={`${layout.button} ${layout.primary}`}>Reset search</Link> : <><Link href="/applications" className={`${layout.button} ${layout.primary}`}>Browse programs</Link><Link href="/scholarships" className={layout.button}>Explore scholarships</Link></>}</div>
            </div>}
          <AdPlacementUnit placement={placement} />
          <EditorialPagination path={path} anchor={anchor} filters={filters} page={page} pageCount={pageCount} label="Guide result pages" />
        </div>
      </div>
    </section>
  </div>;
}
