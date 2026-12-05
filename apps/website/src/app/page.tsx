import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Compass, FileCheck, GraduationCap, MapPin, MessageCircle, Plus, Search, Wallet } from "lucide-react";
import { RevealMotion } from "@/components/reveal-motion";
import { PublicShortlistControl } from "@/components/public-shortlist-control";
import { catalogHref, formatDuration, formatMoney, getDestinations, getPrograms, programHref, programLevelLabel } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import styles from "./home.module.css";

export const metadata = pageMetadata({
  title: "Find your place to study abroad",
  description: "Explore international study programs and destinations, compare tuition and requirements, and plan your next step with CheckMyUni.",
  path: "/",
});

const steps = [
  { icon: Compass, title: "Explore your options", detail: "Search by subject or country and compare programs that fit your goals.", href: "/applications", action: "Find a program" },
  { icon: FileCheck, title: "Get your documents ready", detail: "Open a program to check its entry criteria, fees, intakes and required documents.", href: "/how-it-works", action: "See how it works" },
  { icon: GraduationCap, title: "Apply and track your progress", detail: "Use your student account to manage applications, documents and updates in one place.", href: "/get-started", action: "Start an application" },
];

const subjects = ["Business", "Computer Science", "Engineering"];
const number = new Intl.NumberFormat("en");

const questions = [
  { question: "How do I find a program that fits me?", answer: "Start with a subject or country, then narrow the results by study level. Open a program to review its tuition, entry requirements and upcoming intakes." },
  { question: "Where can I find scholarships?", answer: "Browse the scholarship listings by destination, study level and deadline. Each listing includes its eligibility criteria and links to the provider when available." },
  { question: "Can I get help before opening an account?", answer: "Yes. You can browse the public catalog, guides and scholarships, or contact an advisor. Create a student account when you’re ready to start an application." },
];

export default async function HomePage() {
  const [catalog, destinationCatalog] = await Promise.all([getPrograms({ page: 1 }), getDestinations()]);
  const destinations = destinationCatalog.destinations.filter(({ programCount }) => programCount > 0);
  const featuredDestinations = [...destinations].sort((a, b) => b.programCount - a.programCount).slice(0, 3);
  const destinationOptions = destinations.length ? destinations.map(({ country }) => country) : catalog.filters.countries;

  return (
    <div className={styles.home}>
      <RevealMotion />
      <section className={styles.hero} aria-labelledby="home-heading">
        <div className="site-container">
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}><span aria-hidden="true" /> Study abroad with CheckMyUni</p>
              <h1 id="home-heading" className={styles.heroTitle}><span>Find your place.</span>{" "}<em>Study abroad.</em></h1>
              <p className={styles.heroLead}>Compare programs, tuition, and entry requirements before you apply.</p>
              <div className={styles.heroActions}>
                <a href="#program-search" className={styles.primary}>Find a program <ArrowDown aria-hidden="true" /></a>
                <Link href="/contact" className={styles.textLink}>Talk to an advisor <ArrowUpRight aria-hidden="true" /></Link>
              </div>
            </div>
            <div className={styles.heroVisual}>
              <Image src="/home/campus-conversation.webp" alt="" fill loading="eager" fetchPriority="high" sizes="(max-width: 760px) 95vw, (max-width: 1240px) 47vw, 570px" className={styles.heroImage} />
            </div>
          </div>

          <div id="program-search" className={styles.searchPanel}>
            <div className={styles.searchHeading}>
              <h2>Find a study program</h2>
              {catalog.available && catalog.pagination.total > 0 && (
                <p className={styles.catalogNote}><BookOpen aria-hidden="true" /> {number.format(catalog.pagination.total)} {catalog.pagination.total === 1 ? "program" : "programs"} to explore</p>
              )}
            </div>
            <form action="/applications" method="get" role="search" aria-label="Find a study program" className={styles.searchForm}>
              <div className={styles.searchField}>
                <label htmlFor="home-keyword">Program or subject</label>
                <div className={styles.inputWrap}><Search aria-hidden="true" /><input type="search" id="home-keyword" name="q" placeholder="e.g. Business" /></div>
              </div>
              <div className={styles.searchField}>
                <label htmlFor="home-country">Destination</label>
                <div className={styles.inputWrap}><MapPin aria-hidden="true" /><select id="home-country" name="country">
                  <option value="">All destinations</option>
                  {destinationOptions.map((country) => <option key={country} value={country}>{country}</option>)}
                </select></div>
              </div>
              <button type="submit" className={styles.primary}>Search programs <ArrowRight aria-hidden="true" /></button>
            </form>
            <div className={styles.subjects}>
              <span>Search by subject</span>
              {subjects.map((subject) => <Link key={subject} href={"/applications?" + new URLSearchParams({ q: subject })}>{subject}</Link>)}
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.destinationSection}`} aria-labelledby="home-destinations">
        <div className="site-container">
          <div className={styles.sectionHead} data-home-reveal>
            <div><p className={styles.eyebrow}><span aria-hidden="true" /> Destinations</p><h2 id="home-destinations">Where would you study?</h2><p>Compare programs and universities by country.</p></div>
            <Link href="/destinations" className={styles.textLink}>All destinations <ArrowUpRight aria-hidden="true" /></Link>
          </div>
          {featuredDestinations.length ? <div className={styles.destinationGrid}>
            {featuredDestinations.map(({ slug, country, image, programCount, universityCount }) => (
              <Link key={slug} className={styles.destination} href={"/destinations/" + encodeURIComponent(slug)} data-home-reveal>
                {/* Destination photos are managed by the portal and may use external image hosts. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.imageUrl} alt="" loading="lazy" decoding="async" />
                <div className={styles.destinationCaption}>
                  <div><h3>{country}</h3><p>{number.format(programCount)} {programCount === 1 ? "program" : "programs"} · {number.format(universityCount)} {universityCount === 1 ? "university" : "universities"}</p></div>
                  <span className={styles.circle}><ArrowUpRight aria-hidden="true" /></span>
                </div>
              </Link>
            ))}
          </div> : <p className={styles.empty}>{destinationCatalog.available ? "Destinations will appear here as programs are added." : "Destination listings are temporarily unavailable. You can still use the program search."}</p>}
        </div>
      </section>

      <section className={styles.programSection} aria-labelledby="home-programs">
        <div className={`site-container ${styles.programLayout}`} data-home-reveal>
          <div className={styles.programIntro}>
            <p className={styles.eyebrow}><span aria-hidden="true" /> The catalog</p>
            <h2 id="home-programs">Study programs to explore.</h2>
            <p>Compare tuition, study levels and course length before opening a full listing.</p>
            <Link href="/applications" className={styles.primary}>Browse all programs <ArrowRight aria-hidden="true" /></Link>
          </div>
          {catalog.programs.length ? <ul className={styles.programList}>
            {catalog.programs.slice(0, 3).map((program) => (
              <li key={program.id}>
                <div className={`${styles.programRow} linked-card`}>
                  <div className={styles.programIdentity}>
                    <span className={styles.iconTile}><GraduationCap aria-hidden="true" /></span>
                    <div><p className={styles.programLevel}><Link className="card-secondary-link" href={catalogHref({ level: program.level })}>{programLevelLabel(program.level)}</Link> · <Link className="card-secondary-link" href={catalogHref({ country: program.university.country })}>{program.university.country}</Link></p><h3><Link className="card-primary-link" href={programHref(program)}>{program.name}</Link></h3><p className={styles.programUniversity}><Link className="card-secondary-link" href={catalogHref({ country: program.university.country, university: program.university.name })}>{program.university.name}</Link></p></div>
                  </div>
                  <div className={styles.programFee}><span>Listed tuition</span><strong>{formatMoney(program.tuitionFee)}</strong>{program.courseDurationMonths ? <small>{formatDuration(program.courseDurationMonths)}</small> : null}</div>
                  <PublicShortlistControl className={styles.programShortlist} programId={program.id} programName={program.name} />
                  <ArrowUpRight className={styles.programArrow} aria-hidden="true" />
                </div>
              </li>
            ))}
          </ul> : <p className={styles.empty}>{catalog.available ? "Programs will appear here as listings are added." : "Program listings are temporarily unavailable. Try the catalog again shortly."}</p>}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="home-steps">
        <div className="site-container">
          <div className={styles.sectionHead} data-home-reveal>
            <div><p className={styles.eyebrow}><span aria-hidden="true" /> The application process</p><h2 id="home-steps">From first search to application.</h2></div>
          </div>
          <ol className={styles.steps}>
            {steps.map(({ icon: Icon, title, detail, href, action }, index) => (
              <li key={title} className="linked-card" data-home-reveal>
                <div className={styles.stepTop}><span className={styles.iconTile}><Icon aria-hidden="true" /></span><span>Step {index + 1}</span></div>
                <h3>{title}</h3><p>{detail}</p>
                <Link href={href} className={`${styles.textLink} card-primary-link`}>{action} <ArrowUpRight aria-hidden="true" /></Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={styles.resources} aria-labelledby="home-resources">
        <div className="site-container">
          <div className={styles.sectionHead} data-home-reveal><div><p className={styles.eyebrow}><span aria-hidden="true" /> Plan ahead</p><h2 id="home-resources">Prepare for studying abroad.</h2></div></div>
          <div className={styles.resourceGrid}>
            <Link href="/scholarships" className={styles.resource} data-home-reveal>
              <span className={styles.iconTile}><Wallet aria-hidden="true" /></span>
              <div><h3>Find funding for your studies</h3><p>Explore scholarships, eligibility and application deadlines.</p></div>
              <span className={styles.circle}><ArrowUpRight aria-hidden="true" /></span>
            </Link>
            <Link href="/blog" className={styles.resource} data-home-reveal>
              <span className={styles.iconTile}><BookOpen aria-hidden="true" /></span>
              <div><h3>Read the study abroad guides</h3><p>Get practical help with planning, applications and student life.</p></div>
              <span className={styles.circle}><ArrowUpRight aria-hidden="true" /></span>
            </Link>
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="home-faq">
        <div className={`site-container ${styles.faqLayout}`} data-home-reveal>
          <div><p className={styles.eyebrow}><span aria-hidden="true" /> Frequently asked questions</p><h2 id="home-faq">Before you get started.</h2><Link href="/faq" className={styles.textLink}>See all FAQs <ArrowUpRight aria-hidden="true" /></Link></div>
          <div className={styles.questions}>
            {questions.map(({ question, answer }) => <details key={question} name="home-questions"><summary>{question}<Plus aria-hidden="true" /></summary><p>{answer}</p></details>)}
          </div>
        </div>
      </section>

      <section className={styles.closing} aria-labelledby="home-contact">
        <div className={`site-container ${styles.closingInner}`} data-home-reveal>
          <div><h2 id="home-contact">Ready to take the next step?</h2><p>Start with the catalog or talk through your options with an advisor.</p></div>
          <div className={styles.closingActions}><Link href="/applications" className={styles.primary}>Explore programs <ArrowRight aria-hidden="true" /></Link><Link href="/contact" className={styles.textLink}><MessageCircle aria-hidden="true" /> Talk to an advisor</Link></div>
        </div>
      </section>
    </div>
  );
}
