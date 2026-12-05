import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BriefcaseBusiness, Compass, FileCheck2, GraduationCap, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./portal-entry.module.css";

const accountDetails = {
  student: {
    label: "Student workspace",
    heading: "Your next step starts here.",
    description: "Return to your shortlist, organize application documents, and keep track of what comes next.",
    icon: GraduationCap,
  },
  partner: {
    label: "Partner workspace",
    heading: "Support students as a team.",
    description: "Use your organization’s workspace to manage student records and application work.",
    icon: BriefcaseBusiness,
  },
};

export function PortalAuthFrame({ audience, mode, title, subtitle, children, footer }: {
  audience: keyof typeof accountDetails;
  mode: "login" | "signup";
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const { label, heading, description, icon: Icon } = accountDetails[audience];
  const partner = audience === "partner";
  const partnerSignup = partner && mode === "signup";

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.top}>
          <Link href="/" className={styles.back}><ArrowLeft aria-hidden="true" /> All sign-in options</Link>
          <Image src="/checkmyuni-full-logo.png" width={84} height={63} alt="CheckMyUni" unoptimized className={styles.logo} />
        </div>
        <div className={styles.authGrid} data-wide={partnerSignup}>
          <section className={styles.formCard} aria-labelledby="auth-title">
            <div className={styles.formIntro}>
              <p className={styles.kicker}>{label}</p>
              <h1 id="auth-title" className={styles.title}>{title}</h1>
              <p>{subtitle}</p>
            </div>
            {children}
            <div className={styles.formFooter}>{footer}</div>
          </section>

          <aside className={styles.side}>
            <span className={styles.sideIcon}><Icon aria-hidden="true" /></span>
            <h2>{heading}</h2>
            <p>{description}</p>
            {partnerSignup ? (
              <div className={styles.sideNote}><FileCheck2 aria-hidden="true" /><p>Have your business registration and any supporting documents ready. We review your application before enabling access.</p></div>
            ) : partner ? (
              <div className={styles.sideNote}><ShieldCheck aria-hidden="true" /><p>Portal access follows approval. We’ll email you after your documents have been reviewed.</p></div>
            ) : (
              <Link href="https://checkmyuni.com/applications" className={styles.sideLink}><Compass aria-hidden="true" /> Browse the program catalog</Link>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
