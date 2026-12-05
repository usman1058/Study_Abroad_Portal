import Link from "next/link";
import { ArrowUpRight, CircleHelp, MessageCircle, ShieldCheck } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { RevealMotion } from "@/components/reveal-motion";
import { pageMetadata } from "@/lib/seo";
import layout from "../discovery.module.css";
import editorial from "../editorial.module.css";
import styles from "../support.module.css";

export const metadata = pageMetadata({ title: "Contact an advisor", description: "Ask a CheckMyUni advisor about study programs, destinations, and your next steps before applying.", path: "/contact" });

export default function ContactPage() {
  return <div className={`${layout.page} ${editorial.motion}`}>
    <RevealMotion type="editorial" />
    <section className={layout.hero}>
      <div className={`site-container ${layout.heroGrid} ${editorial.entrance}`}>
        <div><p className={layout.kicker}>Study abroad support</p><h1 className={layout.title}>Contact an <em>advisor.</em></h1><p className={layout.lead}>Ask about a program, destination, or application step. Tell us what you’re considering and where you need help.</p></div>
        <aside className={styles.heroNote}><MessageCircle aria-hidden="true" /><h2>What happens next?</h2><p>An advisor reviews your enquiry and follows up using the contact details you provide.</p></aside>
      </div>
    </section>
    <div className={layout.section}>
      <div className={`site-container ${styles.contactLayout}`}>
        <section className={layout.panel} id="enquiry" aria-labelledby="contact-form-heading" data-editorial-reveal>
          <h2 id="contact-form-heading">Send an enquiry</h2><p>Fields marked with an asterisk are required.</p>
          <ContactForm />
        </section>
        <aside className={styles.contactStack} aria-label="More help">
          <section className={`${layout.panel} ${styles.contactTip} linked-card`} data-editorial-reveal><span className={styles.iconTile}><CircleHelp aria-hidden="true" /></span><div><h3>Looking for a quick answer?</h3><p>Find answers about listed fees, program requirements, and the portal.</p><Link href="/faq" className={`${layout.textLink} card-primary-link`}>Browse the FAQs <ArrowUpRight aria-hidden="true" /></Link></div></section>
          <section className={`${layout.panel} ${styles.contactTip} linked-card`} data-editorial-reveal><span className={styles.iconTile}><ShieldCheck aria-hidden="true" /></span><div><h3>Already working on an application?</h3><p>Use your student portal for application updates and to share documents.</p><Link href="/how-it-works#application-steps" className={`${layout.textLink} card-primary-link`}>See how it works <ArrowUpRight aria-hidden="true" /></Link></div></section>
        </aside>
      </div>
    </div>
  </div>;
}
