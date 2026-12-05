import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, Handshake, School, ShieldCheck } from "lucide-react";
import { RevealMotion } from "@/components/reveal-motion";
import { portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import company from "../company.module.css";
import discovery from "../discovery.module.css";
import editorial from "../editorial.module.css";

export const metadata = pageMetadata({
  title: "Education partners",
  description: "Learn how universities, institutions, and agencies can apply for a CheckMyUni partner account and access the partner portal.",
  path: "/partners",
  keywords: "university partners, education agencies, institution portal",
});

const accountTypes = [
  { title: "Universities and colleges", icon: School, body: "Apply on behalf of your institution. Provide your organization and authorized contact details so the team can review your request.", label: "Apply as an institution" },
  { title: "Education agencies", icon: Building2, body: "Apply on behalf of your agency. Once approved, your team can coordinate agency-managed student records through the partner portal.", label: "Apply as an agency" },
];

const steps = [
  { title: "Tell us about your organization", body: "Enter your organization details and identify the contact authorized to manage the account." },
  { title: "Upload supporting documents", body: "Have your business registration or agency licence number and the requested verification documents ready." },
  { title: "Wait for the review outcome", body: "The team reviews your complete application. Approved organizations can sign in to the partner portal." },
];

export default function PartnersPage() {
  const signup = portalUrl("/partner/signup");

  return (
    <div className={`${company.page} ${editorial.motion}`}>
      <RevealMotion type="editorial" />
      <section className={company.hero}>
        <div className={`site-container ${company.supportHero}`}>
          <div className={editorial.entrance}>
            <p className={discovery.kicker}>Education partners</p>
            <h1 className={company.title}>Support students <em>as a partner.</em></h1>
            <p className={company.lead}>Universities, colleges, and agencies can apply for a partner account to coordinate their student support and application work in CheckMyUni.</p>
            <div className={discovery.actions}>
              <Link href={signup} className={`${discovery.button} ${discovery.primary}`}>Start partner application <ArrowRight aria-hidden="true" /></Link>
              <Link href={portalUrl("/partner/login")} className={discovery.textLink}>Partner sign in <ArrowUpRight aria-hidden="true" /></Link>
            </div>
          </div>
          <aside className={`${company.partnerNote} ${editorial.entrance}`}>
            <span className={company.icon}><Handshake aria-hidden="true" /></span>
            <h2>Before you apply</h2>
            <p>Have your organization details and supporting documents ready. An authorized representative should submit the application.</p>
            <Link href="#partner-review" className={discovery.textLink}>See the review process <ArrowRight aria-hidden="true" /></Link>
          </aside>
        </div>
      </section>

      <section className={company.section} aria-labelledby="partner-types">
        <div className="site-container">
          <div className={company.sectionHead} data-editorial-reveal="">
            <h2 id="partner-types" className={company.heading}>Who can apply?</h2>
          </div>
          <div className={company.twoCols}>
            {accountTypes.map(({ title, icon: Icon, body, label }) => (
              <article key={title} className={`linked-card ${company.card}`} data-editorial-reveal="">
                <span className={company.icon}><Icon aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{body}</p>
                <Link href={signup} className={`card-primary-link ${discovery.textLink}`}>{label} <ArrowRight aria-hidden="true" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={`${company.section} ${company.tint}`} id="partner-review" aria-labelledby="review-heading">
        <div className={`site-container ${company.split}`}>
          <div data-editorial-reveal="">
            <p className={discovery.kicker}>Application and review</p>
            <h2 id="review-heading" className={company.heading}>What happens after you start?</h2>
            <p className={company.lead}><ShieldCheck className={company.inlineIcon} aria-hidden="true" /> Partner portal access follows approval.</p>
          </div>
          <ol className={company.steps}>
            {steps.map(({ title, body }) => <li key={title} data-editorial-reveal=""><h3>{title}</h3><p>{body}</p></li>)}
          </ol>
        </div>
      </section>

      <section className={company.section} aria-labelledby="partner-help">
        <div className={`site-container ${company.split}`}>
          <h2 id="partner-help" className={company.heading} data-editorial-reveal="">Have a question about partnering?</h2>
          <div className={company.prose} data-editorial-reveal="">
            <p>Ask us about your organization’s eligibility, the documents to prepare, or access to an existing partner account.</p>
            <Link href="/contact" className={discovery.textLink}>Contact CheckMyUni <ArrowRight aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
