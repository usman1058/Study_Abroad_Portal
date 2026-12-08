import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, ExternalLink } from "lucide-react";
import { AdPlacementUnit } from "@/components/ad-placement-unit";
import { PublicShortlistControl } from "@/components/public-shortlist-control";
import { RevealMotion } from "@/components/reveal-motion";
import { scholarshipAward } from "@/components/scholarship-card";
import { categoryLabel, formatEditorialDate, listingHref, pastDeadline, publicWebUrl, validDate } from "@/lib/editorial";
import { catalogHref, getPublicAdPlacements, getScholarship, programLevelLabel } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import layout from "../../discovery.module.css";
import styles from "../../editorial.module.css";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getScholarship(slug);
  if (result.status !== "found") return pageMetadata({ title: result.status === "unavailable" ? "Scholarship temporarily unavailable" : "Scholarship not found", description: "Explore scholarships in the CheckMyUni catalog.", path: `/scholarships/${encodeURIComponent(slug)}`, noIndex: true });
  const award = result.value;
  return pageMetadata({ title: award.name, description: award.description.slice(0, 170) || `Review eligibility, deadlines and how to apply for ${award.name}.`, path: `/scholarships/${encodeURIComponent(award.slug)}`, keywords: [award.subject ?? "scholarship", ...award.eligibleCountries] });
}

export default async function ScholarshipDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [result, ads] = await Promise.all([getScholarship(slug), getPublicAdPlacements()]);
  if (result.status === "unavailable") return <div className={layout.page}><section className={`site-container ${layout.section}`}><h1 className={layout.detailTitle}>Scholarship temporarily unavailable</h1><p className={layout.lead}>Browse the scholarship catalog or talk to an advisor about funding options.</p><Link href="/scholarships" className={`${layout.button} ${layout.primary} mt-5`}>Browse scholarships</Link></section></div>;
  if (result.status !== "found") notFound();

  const scholarship = result.value;
  const deadline = validDate(scholarship.deadline);
  const closed = pastDeadline(deadline);
  const providerUrl = publicWebUrl(scholarship.applicationUrl);
  const criteria = [...new Set((scholarship.eligibilityCriteria ?? []).map((item) => item.trim()).filter(Boolean))];
  const award = scholarshipAward(scholarship);
  const inlineAd = ads.placements.find(({ key }) => key === "scholarship.detail.inline");
  const sidebarAd = ads.placements.find(({ key }) => key === "scholarship.detail.sidebar");
  const providerLabel = closed ? "Visit the provider" : "Apply with the provider";

  return <div className={`${layout.page} ${styles.motion}`}>
    <RevealMotion key={scholarship.slug} type="editorial" />
    <section className={layout.hero}>
      <div className={`site-container ${styles.entrance}`}>
        <Link href="/scholarships" className={layout.back}><ArrowLeft aria-hidden="true" /> All scholarships</Link>
        <div className={layout.heroGrid}>
          <div>
            <p className={layout.kicker}><Link className={layout.filterLink} href={listingHref("/scholarships", { category: scholarship.category }, 1, "scholarship-results")}>{categoryLabel(scholarship.category)} scholarship</Link></p>
            <h1 className={layout.detailTitle}>{scholarship.name}</h1>
            {scholarship.providerName && <p className={layout.lead}>Offered by {scholarship.providerName}</p>}
            <div className={layout.actions}>
              {providerUrl && !closed ? <a href={providerUrl} target="_blank" rel="noopener noreferrer" className={`${layout.button} ${layout.primary}`}>{providerLabel} <ExternalLink aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
                : <Link href="/contact" className={`${layout.button} ${layout.primary}`}>Ask about applying <ArrowUpRight aria-hidden="true" /></Link>}
              <a href="#scholarship-eligibility" className={layout.button}>Check eligibility</a>
            </div>
          </div>
          <section className={layout.panel} aria-labelledby="scholarship-at-a-glance">
            <h2 id="scholarship-at-a-glance">Award at a glance</h2>
            <dl className={layout.facts}>
              <div><dt>Award</dt><dd>{award}</dd></div>
              <div><dt>{closed ? "Past deadline" : "Deadline"}</dt><dd>{deadline ? <time dateTime={deadline.toISOString()}>{formatEditorialDate(deadline, "long")}</time> : "Confirm with the provider"}</dd></div>
              {scholarship.subject && <div><dt>Subject area</dt><dd>{scholarship.subject}</dd></div>}
              {scholarship.studyLevels.length > 0 && <div><dt>Study levels</dt><dd>{scholarship.studyLevels.map((level, index) => <span key={level}>{index > 0 ? ", " : ""}<Link className={layout.filterLink} href={listingHref("/scholarships", { level }, 1, "scholarship-results")}>{programLevelLabel(level)}</Link></span>)}</dd></div>}
            </dl>
          </section>
        </div>
      </div>
    </section>

    <div className={`site-container ${layout.section} ${layout.detailLayout}`}>
      <aside className={layout.side} aria-label="Scholarship application">
        <section id="scholarship-apply" className={`${layout.panel} ${layout.tinted}`} aria-labelledby="scholarship-apply-heading" data-editorial-reveal>
          <h2 id="scholarship-apply-heading">How to apply</h2>
          {closed ? <p><span className={`${styles.cardLabel} ${styles.closed}`}><CalendarDays aria-hidden="true" /> Deadline passed</span> Ask the provider about the next round.</p>
            : <p>{providerUrl ? "Check the provider’s current requirements, deadline, and submission instructions." : "The application link isn’t listed. Ask an advisor to help you find the correct submission instructions."}</p>}
          {providerUrl && <a href={providerUrl} target="_blank" rel="noopener noreferrer" className={`${layout.button} ${layout.primary} ${layout.fullAction}`}>{providerLabel} <ExternalLink aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>}
          <Link href="/contact" className={`${layout.button} ${providerUrl ? "" : layout.primary} ${layout.fullAction}`}>Talk to an advisor <ArrowUpRight aria-hidden="true" /></Link>
        </section>
        <AdPlacementUnit placement={sidebarAd} desktopOnly />
      </aside>
      <div className={`${layout.panels} ${layout.body}`}>
        <section className={layout.panel} aria-labelledby="scholarship-overview" data-editorial-reveal>
          <h2 id="scholarship-overview">About this scholarship</h2>
          <p className={styles.paragraph}>{scholarship.description || "Ask the provider for the latest award information."}</p>
          {scholarship.eligibleCountries.length > 0 && <div className="mt-4"><h3>Eligible destinations</h3><ul className={`${styles.tags} mt-2`}>{scholarship.eligibleCountries.map((country) => <li key={country}><Link className={layout.chip} href={listingHref("/scholarships", { country }, 1, "scholarship-results")}>{country}</Link></li>)}</ul></div>}
        </section>
        <section id="scholarship-eligibility" className={layout.panel} aria-labelledby="eligibility-title" data-editorial-reveal>
          <h2 id="eligibility-title">Eligibility requirements</h2>
          {criteria.length ? <ul className={layout.checklist}>{criteria.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul> : <p>Detailed criteria aren’t listed. Confirm your eligibility with the provider before applying.</p>}
        </section>
        <AdPlacementUnit placement={inlineAd} />
        {scholarship.universities.length > 0 && <section className={layout.panel} aria-labelledby="scholarship-universities" data-editorial-reveal>
          <h2 id="scholarship-universities">Participating universities</h2>
          <ul className={`${layout.uniList} mt-4`}>{scholarship.universities.map(({ university }) => {
            const website = publicWebUrl(university.website);
            return <li key={`${university.name}-${university.country}-${university.city}`}>
            <Link href={catalogHref({ country: university.country, university: university.name })} aria-label={`Browse programs at ${university.name}`}><span><strong>{university.name}</strong><small>{[university.city, university.country].filter(Boolean).join(", ")}</small></span><ArrowUpRight aria-hidden="true" /></Link>
            {website && <a href={website} target="_blank" rel="noopener noreferrer" className={`${layout.textLink} mt-1`}>University website <ExternalLink aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>}
            </li>;
          })}</ul>
        </section>}
        {scholarship.programs.length > 0 && <section className={layout.panel} aria-labelledby="scholarship-programs" data-editorial-reveal>
          <h2 id="scholarship-programs">Eligible study programs</h2>
          <ul className={`${layout.uniList} mt-4`}>{scholarship.programs.map(({ program }) => {
            const key = program.slug || program.id;
            const href = key ? `/applications/${encodeURIComponent(key)}` : catalogHref({ q: program.name, university: program.university?.name ?? "" });
            return <li key={key || `${program.university?.name}-${program.name}`}><Link href={href}><span><strong>{program.name}</strong><small>{[program.university?.name, program.level && programLevelLabel(program.level)].filter(Boolean).join(" · ")}</small></span><ArrowUpRight aria-hidden="true" /></Link>{program.id && <PublicShortlistControl programId={program.id} programName={program.name} />}</li>;
          })}</ul>
        </section>}
        {scholarship.blogPosts?.length ? <section className={layout.panel} aria-labelledby="scholarship-guidance" data-editorial-reveal>
          <h2 id="scholarship-guidance">Scholarship guidance</h2><ul className={styles.sectionList}>{scholarship.blogPosts.map((post) => <li key={post.slug}><Link href={`/blog/${encodeURIComponent(post.slug)}`} className={layout.textLink}>{post.title} <ArrowUpRight aria-hidden="true" /></Link></li>)}</ul>
        </section> : null}
      </div>
    </div>
  </div>;
}
