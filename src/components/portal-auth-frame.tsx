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

export function PortalBrand({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  return <header className={styles.top}>
    <Link href={backHref} className={styles.back} aria-label={backLabel}>
      <ArrowLeft aria-hidden="true" />
      <span className={styles.backLabel}>{backLabel}</span>
      <span className={styles.backCompact} aria-hidden="true">Back</span>
    </Link>
    <Image src="/checkmyuni-full-logo.png" width={100} height={74} alt="CheckMyUni" unoptimized className={styles.logo} />
  </header>;
}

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
    <main className={styles.page} data-portal-entry>
      <div className={styles.container}>
        <PortalBrand backHref="/" backLabel="All sign-in options" />
        <div className={styles.authGrid} data-wide={partnerSignup} data-mode={mode}>
          <section className={styles.formCard} aria-labelledby="auth-title">
            <div className={styles.formIntro}>
              <p className={styles.kicker}>{label}</p>
              <h1 id="auth-title" className={styles.title}>{title}</h1>
              <p>{subtitle}</p>
            </div>
            {children}
            <div className={styles.formFooter}>{footer}</div>
          </section>

          {mode === "login" ? (
            <aside className={styles.loginHelp} aria-label="Sign-in help">
              {partner ? <p><ShieldCheck aria-hidden="true" /> Portal access follows approval.</p> :
                <Link href="https://checkmyuni.com/applications" className={styles.sideLink}><Compass aria-hidden="true" /> Browse the program catalog</Link>}
              <Link href="https://checkmyuni.com/contact" className={styles.sideLink}>Get help</Link>
            </aside>
          ) : <aside className={styles.side}>
            <span className={styles.sideIcon}><Icon aria-hidden="true" /></span>
            <h2>{heading}</h2>
            <p>{description}</p>
            {partnerSignup ? (
              <div className={styles.sideNote}><FileCheck2 aria-hidden="true" /><p>Have your business registration and any supporting documents ready. We review your application before enabling access.</p></div>
            ) : (
              <Link href="https://checkmyuni.com/applications" className={styles.sideLink}><Compass aria-hidden="true" /> Browse the program catalog</Link>
            )}
          </aside>}
        </div>
      </div>
    </main>
  );
}
