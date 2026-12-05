import Link from "next/link";
import { ArrowDown, ArrowUpRight, ClipboardCheck, Compass, FolderCheck, MessageSquareText, Route } from "lucide-react";
import { RevealMotion } from "@/components/reveal-motion";
import { portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import layout from "../discovery.module.css";
import editorial from "../editorial.module.css";
import styles from "../support.module.css";

export const metadata = pageMetadata({ title: "How CheckMyUni works", description: "Explore study abroad programs, talk to an advisor, and manage your application through the CheckMyUni student portal.", path: "/how-it-works" });

const steps = [
  { icon: Compass, title: "Find a program", text: "Search by subject, level, or country. Open a program to compare fees, course length, and entry requirements.", label: "Browse study programs", href: "/applications" },
  { icon: MessageSquareText, title: "Ask what you need to know", text: "Talk with an advisor about a program, the documents to prepare, or the costs you should check before applying.", label: "Contact an advisor", href: "/contact" },
  { icon: ClipboardCheck, title: "Start your application", text: "Open your chosen program and use its application link to carry that program into the student sign-up flow. You can also start by creating a student account.", label: "Create a student account", href: portalUrl("/student/signup") },
  { icon: FolderCheck, title: "Track your next steps", text: "Use the student portal to organize documents, message the support team, and follow your application status.", label: "Access the portal", href: portalUrl("/") },
];

export default function HowItWorksPage() {
  return <div className={`${layout.page} ${styles.journey}`}>
    <RevealMotion type="journey" />
    <section className={layout.hero}>
      <div className={`site-container ${layout.heroGrid} ${editorial.entrance}`}>
        <div><p className={layout.kicker}>The application process</p><h1 className={layout.title}>How it <em>works.</em></h1><p className={layout.lead}>Explore at your own pace, ask questions when you need help, and use the student portal when you’re ready to apply.</p><div className={layout.actions}><a href="#application-steps" className={`${layout.button} ${layout.primary}`}>See the steps <ArrowDown aria-hidden="true" /></a></div></div>
        <aside className={`${styles.heroNote} linked-card`}><Route aria-hidden="true" /><h2>Already started?</h2><p>Pick up where you left off, upload a document, or check for an application update.</p><Link href={portalUrl("/")} className={`${layout.textLink} card-primary-link`}>Access the portal <ArrowUpRight aria-hidden="true" /></Link></aside>
      </div>
    </section>
    <section className={layout.section} id="application-steps" aria-labelledby="application-steps-heading">
      <div className={`site-container ${styles.journeyContent}`}>
        <div className={layout.sectionHead} data-journey-reveal><div><h2 id="application-steps-heading" className={layout.heading}>From search to application</h2><p>Four steps from exploring your options to tracking your application.</p></div></div>
        <ol className={styles.steps}>{steps.map(({ icon: Icon, title, text, label, href }, index) => <li className={styles.step} key={title} data-journey-reveal>
          <span className={styles.stepMarker} aria-hidden="true"><Icon /></span>
          <div className={`${layout.panel} ${styles.stepBody} linked-card`}>
            <span className={styles.stepNumber}>Step {index + 1}</span>
            <h3>{title}</h3><p>{text}</p><Link href={href} className={`${layout.textLink} card-primary-link`}>{label} <ArrowUpRight aria-hidden="true" /></Link>
          </div>
        </li>)}</ol>
        <div className={`${styles.closing} ${styles.supportClosing} linked-card`} data-journey-reveal><div><h2>Questions before you apply?</h2><p>Find answers about the catalog, application costs, and the student portal.</p></div><Link href="/faq" className={`${layout.textLink} card-primary-link`}>Read the FAQs <ArrowUpRight aria-hidden="true" /></Link></div>
      </div>
    </section>
  </div>;
}
