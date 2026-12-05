import Link from "next/link";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, GraduationCap } from "lucide-react";
import { RevealMotion } from "@/components/reveal-motion";
import { portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import company from "../company.module.css";
import discovery from "../discovery.module.css";
import editorial from "../editorial.module.css";

export const metadata = pageMetadata({
  title: "Create your account",
  description: "Choose a student or education partner account to continue to the CheckMyUni portal.",
  path: "/get-started",
  keywords: "student account, education partner account",
  noIndex: true,
});

const accounts = [
  {
    title: "Student account",
    icon: GraduationCap,
    description: "For students preparing to study abroad. Keep applications, documents, and messages in one place.",
    points: ["Manage your student profile and documents", "Follow your application progress"],
    action: "Create student account",
    type: "student",
  },
  {
    title: "Partner account",
    icon: BriefcaseBusiness,
    description: "For universities, colleges, and education agencies. Start an organization application for review.",
    points: ["Submit your organization information and documents", "Access the partner portal after approval"],
    action: "Start partner application",
    type: "partner",
  },
];

export default function GetStartedPage() {
  return (
    <div className={`${company.page} ${editorial.motion}`}>
      <RevealMotion type="editorial" />
      <section className={company.hero} aria-labelledby="account-title">
        <div className="site-container">
          <div className={`${company.center} ${editorial.entrance}`}>
            <p className={discovery.kicker}>Get started</p>
            <h1 id="account-title" className={company.title}>Choose your <em>account.</em></h1>
            <p className={company.lead}>Select the account that matches what you need to do. You’ll continue to the CheckMyUni portal to complete registration.</p>
          </div>
          <div className={`${company.twoCols} ${company.accountGrid}`}>
            {accounts.map(({ title, icon: Icon, description, points, action, type }) => (
              <article key={type} className={`linked-card ${company.card} ${company.account}`} data-editorial-reveal="">
                <span className={company.icon}><Icon aria-hidden="true" /></span>
                <h2>{title}</h2>
                <p>{description}</p>
                <ul>{points.map((point) => <li key={point}>{point}</li>)}</ul>
                <div className={company.accountActions}>
                  <Link href={portalUrl(`/${type}/signup`)} className={`card-primary-link ${discovery.button} ${discovery.primary}`}>{action} <ArrowRight aria-hidden="true" /></Link>
                  <Link href={portalUrl(`/${type}/login`)} className={`card-secondary-link ${discovery.textLink}`} aria-label={`Sign in to your ${type} account`}>Sign in <ArrowUpRight aria-hidden="true" /></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={company.section} aria-labelledby="account-help">
        <div className={`site-container ${company.split}`}>
          <h2 id="account-help" className={company.heading} data-editorial-reveal="">Still deciding?</h2>
          <div className={company.prose} data-editorial-reveal="">
            <p>Explore the program catalog or read about partnering before starting an account. If you’re unsure where to begin, our team can help.</p>
            <div className={company.helpLinks}>
              <Link href="/applications" className={discovery.textLink}>Browse programs <ArrowRight aria-hidden="true" /></Link>
              <Link href="/partners" className={discovery.textLink}>Learn about partnerships <ArrowRight aria-hidden="true" /></Link>
              <Link href="/contact" className={discovery.textLink}>Contact our team <ArrowRight aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
