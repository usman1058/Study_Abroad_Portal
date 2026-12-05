import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowDown, ArrowRight, BookOpen, Compass, GraduationCap, Handshake, MessagesSquare } from "lucide-react";
import { RevealMotion } from "@/components/reveal-motion";
import { getDestinations, getPrograms } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import company from "../company.module.css";
import discovery from "../discovery.module.css";
import editorial from "../editorial.module.css";

export const metadata = pageMetadata({
  title: "About CheckMyUni",
  description: "Learn how CheckMyUni helps students compare study-abroad programs, get advice, and manage applications, and how education partners can work with us.",
  path: "/about",
  keywords: "about CheckMyUni, study abroad guidance, international student applications",
});

const tools = [
  { icon: Compass, title: "Explore your options", body: "Search by subject, study level, or destination. Compare the fees, entry requirements, and intakes published on each program page.", href: "/applications", label: "Browse programs" },
  { icon: BookOpen, title: "Understand the costs", body: "Read up on tuition, practical costs, and application requirements. Explore scholarships and confirm eligibility with the provider.", href: "/scholarships", label: "Find scholarships" },
  { icon: MessagesSquare, title: "Talk through your next step", body: "Ask an advisor about program fit, documents, or the application process. Share your priorities so the conversation starts where you are.", href: "/contact", label: "Contact an advisor" },
];

async function CatalogSnapshot() {
  const [catalog, directory] = await Promise.all([getPrograms(), getDestinations()]);
  const stats = [
    { label: "Study programs", count: catalog.available ? catalog.pagination.total : 0 },
    { label: "Institutions listed", count: directory.destinations.reduce((total, destination) => total + destination.universityCount, 0) },
    { label: "Study destinations", count: directory.destinations.length },
  ].filter(({ count }) => count > 0);

  if (!stats.length) return null;

  return <dl className={company.metrics} aria-label="Current public catalog">
    {stats.map(({ label, count }) => <div key={label}><dt>{label}</dt><dd>{count.toLocaleString("en-US")}</dd></div>)}
  </dl>;
}

export default function AboutPage() {
  return (
    <div className={`${company.page} ${editorial.motion}`}>
      <RevealMotion type="editorial" />
      <section className={company.hero}>
        <div className={`site-container ${company.aboutHero}`}>
          <div className={editorial.entrance}>
            <p className={discovery.kicker}>About CheckMyUni</p>
            <h1 className={company.title}>A clearer way to <em>study abroad.</em></h1>
            <p className={company.lead}>CheckMyUni brings program search, practical guidance, and application tracking together. We help students and the people advising them see what comes next, from choosing where to study to preparing an application.</p>
            <div className={discovery.actions}>
              <Link href="#our-mission" className={`${discovery.button} ${discovery.primary}`}>Get to know us <ArrowDown aria-hidden="true" /></Link>
              <Link href="/contact" className={discovery.textLink}>Talk to an advisor <ArrowRight aria-hidden="true" /></Link>
            </div>
          </div>
          <div className={company.photoFrame}>
            <div className={company.photo}>
              <Image src="/about/advising.webp" alt="" fill preload sizes="(max-width: 820px) 93vw, (max-width: 1300px) 43vw, 550px" />
            </div>
          </div>
        </div>
      </section>

      <section id="our-mission" className={company.section} aria-labelledby="mission-heading">
        <div className={`site-container ${company.split}`}>
          <div data-editorial-reveal="">
            <p className={discovery.kicker}>Our purpose</p>
            <h2 id="mission-heading" className={company.heading}>Make the next decision easier.</h2>
          </div>
          <div className={company.prose} data-editorial-reveal="">
            <p>Choosing a university abroad often means piecing together costs, dates, entry criteria, and advice from different places. We bring those decisions into one process so you can start with what matters to you: your subject, budget, destination, and timeline.</p>
            <p>The public catalog is open to browse. When you’re ready to apply, the student portal gives you one place to manage your profile, documents, messages, and application progress.</p>
          </div>
          <Suspense fallback={null}><CatalogSnapshot /></Suspense>
        </div>
      </section>

      <section className={`${company.section} ${company.tint}`} aria-labelledby="resources-heading">
        <div className="site-container">
          <div className={company.sectionHead} data-editorial-reveal="">
            <p className={discovery.kicker}>What you can do here</p>
            <h2 id="resources-heading" className={company.heading}>Get ready to make your move.</h2>
          </div>
          <div className={company.threeCols}>
            {tools.map(({ icon: Icon, title, body, href, label }) => (
              <article className={`linked-card ${company.card}`} key={href} data-editorial-reveal="">
                <span className={company.icon}><Icon aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{body}</p>
                <Link className={`card-primary-link ${discovery.textLink}`} href={href}>{label} <ArrowRight aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${company.section} ${company.dark}`} aria-labelledby="process-heading">
        <div className={`site-container ${company.split}`}>
          <div data-editorial-reveal="">
            <p className={discovery.kicker}>From research to application</p>
            <h2 id="process-heading" className={company.heading}>Here’s where the portal fits.</h2>
          </div>
          <div className={company.prose} data-editorial-reveal="">
            <p>Use the catalog to narrow your options, then check current fees, intakes, and requirements with the institution. If you need help understanding the steps, an advisor can walk through them with you.</p>
            <p>Create a student account when you’re ready to put together your application. Use your workspace to organize your documents and follow updates.</p>
            <Link href="/how-it-works" className={discovery.textLink}>See how it works <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>

      <section className={company.section} aria-labelledby="next-heading">
        <div className="site-container">
          <div className={company.sectionHead} data-editorial-reveal="">
            <h2 id="next-heading" className={company.heading}>Where would you like to start?</h2>
          </div>
          <div className={company.twoCols}>
            <article className={`linked-card ${company.card}`} data-editorial-reveal="">
              <span className={company.icon}><GraduationCap aria-hidden="true" /></span>
              <h3>For students and families</h3>
              <p>Explore together, get advice when you need it, and give the student a workspace for their application.</p>
              <Link href="/get-started" className={`card-primary-link ${discovery.textLink}`}>Get started as a student <ArrowRight aria-hidden="true" /></Link>
            </article>
            <article className={`linked-card ${company.card}`} data-editorial-reveal="">
              <span className={company.icon}><Handshake aria-hidden="true" /></span>
              <h3>For institutions and agencies</h3>
              <p>Learn how your organization can apply for a partner account and support students through the portal.</p>
              <Link href="/partners" className={`card-primary-link ${discovery.textLink}`}>Explore partnerships <ArrowRight aria-hidden="true" /></Link>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
