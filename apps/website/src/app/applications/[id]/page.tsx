import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, MapPin } from "lucide-react";
import { AdPlacementUnit } from "@/components/ad-placement-unit";
import { PublicShortlistControl } from "@/components/public-shortlist-control";
import { catalogHref, destinationHref, formatDuration, formatMoney, getDestinations, getProgram, getPublicAdPlacements, portalUrl, programHref, programLevelLabel } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import { RevealMotion } from "@/components/reveal-motion";
import editorial from "../../editorial.module.css";
import styles from "../../discovery.module.css";

type Params = Promise<{ id: string }>;
const monthLabel = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const result = await getProgram(id);
  if (result.status !== "found") return pageMetadata({ title: result.status === "unavailable" ? "Program temporarily unavailable" : "Program not found", description: "Explore study programs in the CheckMyUni catalog.", path: `/applications/${encodeURIComponent(id)}`, noIndex: true });
  const program = result.value;
  return pageMetadata({ title: `${program.name} at ${program.university.name}`, description: `Review tuition, course length, entry requirements, and how to apply for ${program.name} at ${program.university.name}.`, path: programHref(program) });
}

function textEntries(list: unknown) {
  return Array.isArray(list) ? [...new Set(list.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map((item) => item.trim()))] : [];
}

export default async function ApplicationDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const result = await getProgram(id);
  if (result.status === "unavailable") return <div className={styles.page}><section className={`site-container ${styles.section}`}><h1 className={styles.detailTitle}>Program temporarily unavailable</h1><p className={styles.lead}>Try the catalog again shortly or ask an advisor to help you find this program.</p><div className={styles.actions}><Link href="/applications" className={`${styles.button} ${styles.primary}`}>Browse programs</Link><Link href="/contact" className={styles.button}>Contact an advisor</Link></div></section></div>;
  if (result.status !== "found") notFound();
  const program = result.value;
  if (program.slug && id !== program.slug) permanentRedirect(programHref(program));

  const [adConfig, destinationCatalog] = await Promise.all([getPublicAdPlacements(), getDestinations()]);
  const ad = (key: string) => adConfig.placements.find((item) => item.key === key);
  const { name: university, city, country, website } = program.university;
  const location = [city, country].filter(Boolean).join(", ");
  const destination = destinationCatalog.destinations.find((item) => item.country.trim().toLowerCase() === country.trim().toLowerCase());
  const countryHref = destination ? destinationHref(destination.slug) : catalogHref({ country });
  const applyHref = portalUrl(`/student/signup?programId=${encodeURIComponent(program.id)}`);
  const universityWebsite = website && /^https?:\/\//i.test(website) ? website : null;
  const highlights = textEntries(program.whyHighlights);
  const eligibility = textEntries(program.eligibilityCriteria);
  const documents = textEntries(program.requiredDocuments);
  const notes = textEntries(program.tags);
  const intakeDates = (program.intakeDates ?? []).map((value) => new Date(value)).filter((date) => !Number.isNaN(date.valueOf())).sort((a, b) => a.getTime() - b.getTime());
  const now = new Date();
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const upcoming = intakeDates.filter((date) => date.getTime() >= monthStart);
  const intakeLabels = [...new Set((upcoming.length ? upcoming : intakeDates.slice(-3)).map((date) => monthLabel.format(date)))];
  const months = program.courseDurationMonths ?? 0;
  const duration = months <= 12 ? "up-to-12" : months <= 24 ? "13-to-24" : "over-24";
  const facts = [
    { label: "Subject", value: program.field || "Ask for subject details", href: program.field && catalogHref({ field: program.field }) },
    { label: "Study level", value: programLevelLabel(program.level), href: program.level && catalogHref({ level: program.level }) },
    { label: "Typical duration", value: formatDuration(program.courseDurationMonths), href: months > 0 && catalogHref({ duration }) },
    { label: "Study location", value: program.location || location || "Confirm with an advisor", href: country && countryHref },
  ];
  const fees = [
    { label: "Listed tuition", amount: program.tuitionFee },
    { label: "Application fee", amount: program.applicationFee },
    { label: "Visa application fee", amount: program.visaApplicationFee },
    { label: "Other charges", amount: program.otherCharges },
  ];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://checkmyuni.com" },
      { "@type": "ListItem", position: 2, name: "Study programs", item: "https://checkmyuni.com/applications" },
      { "@type": "ListItem", position: 3, name: `${program.name} at ${university}`, item: `https://checkmyuni.com${programHref(program)}` },
    ],
  };

  return (
    <div className={`${styles.page} ${editorial.motion}`}>
      <RevealMotion key={id} type="editorial" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <section className={styles.hero}>
        <div className="site-container">
          <Link href={catalogHref({ country })} className={styles.back}><ArrowLeft aria-hidden="true" /> Programs in {country}</Link>
          <div className={`${styles.heroGrid} ${editorial.entrance}`}>
            <div>
              <p className={styles.kicker}>{program.level ? <Link className={styles.filterLink} href={catalogHref({ level: program.level })}>{programLevelLabel(program.level)}</Link> : programLevelLabel(program.level)}</p>
              <h1 className={styles.detailTitle}>{program.name}</h1>
              <p className={styles.lead}><Link className={styles.filterLink} href={catalogHref({ country, university })}>{university}</Link></p>
              {location && <Link href={countryHref} className={styles.textLink}><MapPin aria-hidden="true" /> {location}</Link>}
              <div className={styles.actions}>
                <Link href={applyHref} className={`${styles.button} ${styles.primary}`}>Start your application <ArrowUpRight aria-hidden="true" /></Link>
                <PublicShortlistControl programId={program.id} programName={program.name} />
                <Link href="/contact" className={styles.button}>Talk to an advisor</Link>
              </div>
            </div>
            <section className={styles.panel} aria-labelledby="program-overview-title">
              <h2 id="program-overview-title">Program at a glance</h2>
              <dl className={styles.facts}>{facts.map(({ label, value, href }) => <div key={label} className={href ? `${styles.detailTile} linked-card` : undefined}><dt>{label}</dt><dd>{href ? <Link href={href} className="card-primary-link">{value}</Link> : value}</dd></div>)}</dl>
            </section>
          </div>
          <nav className={styles.jump} aria-label="On this page">
            <a href="#program-fees" className={styles.textLink}>Fees</a>
            <a href="#entry-requirements" className={styles.textLink}>Entry requirements</a>
            <a href="#program-intakes" className={styles.textLink}>Intakes</a>
            <a href="#program-university" className={styles.textLink}>University</a>
          </nav>
        </div>
      </section>

      <div className={`site-container ${styles.section} ${styles.detailLayout}`}>
        <aside className={styles.side} aria-label="Program fees and application">
          <section className={styles.panel} id="program-fees" aria-labelledby="program-fees-title" data-editorial-reveal>
            <h2 id="program-fees-title">Fees &amp; applying</h2>
            <dl className={styles.fees}>{fees.map(({ label, amount }) => <div key={label}><dt>{label}</dt><dd>{amount == null ? "Not listed" : formatMoney(amount)}</dd></div>)}</dl>
            <p className="text-sm">Confirm current fees and living costs with an advisor before applying.</p>
            <Link href={applyHref} className={`${styles.button} ${styles.primary} ${styles.fullAction}`}>Apply through the portal <ArrowUpRight aria-hidden="true" /></Link>
          </section>
          <AdPlacementUnit placement={ad("program.detail.sidebar")} desktopOnly />
        </aside>

        <div className={`${styles.panels} ${styles.body}`}>
          {(highlights.length > 0 || notes.length > 0) && <section className={styles.panel} aria-labelledby="program-highlights-title" data-editorial-reveal>
            <h2 id="program-highlights-title">Program highlights</h2>
            {highlights.length > 0 && <ul className={styles.checklist}>{highlights.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>}
            {notes.length > 0 && <ul className={styles.chips} aria-label="Program tags">{notes.map((item) => <li key={item}><Link href={catalogHref({ tag: item })} className={styles.chip}>{item}</Link></li>)}</ul>}
          </section>}
          <section className={styles.panel} id="entry-requirements" aria-labelledby="entry-title" data-editorial-reveal>
            <h2 id="entry-title">Entry requirements &amp; documents</h2>
            {program.minGpa != null && <p><strong>Listed minimum GPA</strong> {program.minGpa}</p>}
            {eligibility.length > 0 && <div className="mt-4"><h3>Eligibility criteria</h3><ul className={styles.checklist}>{eligibility.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul></div>}
            {documents.length > 0 ? <div className="mt-4"><h3>Documents to prepare</h3><ul className={styles.checklist}>{documents.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul></div> : <p className={styles.note}>Ask an advisor to confirm the document checklist for your application.</p>}
          </section>
          <AdPlacementUnit placement={ad("program.detail.inline")} />
          <section className={styles.panel} id="program-intakes" aria-labelledby="intakes-title" data-editorial-reveal>
            <h2 id="intakes-title">Intakes &amp; next steps</h2>
            {intakeLabels.length > 0 ? <>
              <p>{upcoming.length ? "Listed upcoming intakes" : "Previously listed intakes. Ask an advisor for the next available dates."}</p>
              <ul className={styles.chips}>{intakeLabels.map((item) => <li key={item} className={styles.chip}>{item}</li>)}</ul>
            </> : <p>Intake dates are not listed yet. Ask an advisor about availability and deadlines.</p>}
            {program.offerTurnaroundDays ? <p>Listed offer turnaround is around {program.offerTurnaroundDays} days.</p> : null}
            <Link href="/contact" className={styles.textLink}>Ask about availability <ArrowUpRight aria-hidden="true" /></Link>
          </section>
          <AdPlacementUnit placement={ad("program.detail.inline.2")} />
          <section className={styles.panel} id="program-university" aria-labelledby="university-title" data-editorial-reveal>
            <p className={styles.kicker}>University &amp; destination</p>
            <h2 id="university-title" className="mt-2">{university}</h2>
            <p>{program.visaRequired ? "This listing indicates a visa may be required. Ask an advisor about requirements for your nationality." : "Visa requirements depend on your nationality and destination. Check which requirements apply to you."}</p>
            <div className={styles.actions}>
              <Link href={catalogHref({ country, university })} className={styles.button}>More programs at this university</Link>
              <Link href={countryHref} className={styles.textLink}>Explore {country} <ArrowUpRight aria-hidden="true" /></Link>
              {universityWebsite && <a href={universityWebsite} target="_blank" rel="noreferrer" className={styles.textLink}>University website <ArrowUpRight aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
