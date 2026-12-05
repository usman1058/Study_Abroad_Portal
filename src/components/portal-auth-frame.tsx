import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./portal-entry.module.css";

const accountDetails = {
  student: {
    image: "/portal/campus.webp",
    label: "Student workspace",
    login: { title: "Pick up where you left off.", text: "Open your shortlist, check application updates, or reply to your advisor." },
    signup: { title: "Get ready to apply.", text: "Create an account to save programs, organize documents, and track your applications in one place." },
  },
  partner: {
    image: "/portal/advising.webp",
    label: "Partner workspace",
    login: { title: "Support students as a team.", text: "Use your approved organization account to manage student records and application work." },
    signup: { title: "Have these details ready.", text: "CheckMyUni reviews your organization’s application before enabling access.", checklist: ["Organization and authorized contact details", "Business registration or agency licence", "Supporting documents, if available"] },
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

export function PortalGuide({ image, title, text, checklist, links }: {
  image: string;
  title: string;
  text: string;
  checklist?: readonly string[];
  links?: readonly { href: string; label: string }[];
}) {
  return <aside className={styles.guide} aria-labelledby="portal-guide-heading">
    <div className={styles.guideInner}>
      <div className={styles.guidePhoto}>
        <Image src={image} alt="" fill sizes="(max-width: 820px) 94vw, (max-width: 1300px) 44vw, 560px" />
      </div>
      <div className={styles.guideCopy}>
        <h2 id="portal-guide-heading">{title}</h2>
        <p>{text}</p>
        {checklist && <ul>{checklist.map((item) => <li key={item}><Check aria-hidden="true" /> {item}</li>)}</ul>}
        {links && <div className={styles.guideLinks}>{links.map(({ href, label }) => (
          <Link key={href} href={href} className={styles.sideLink}>{label} <ArrowUpRight aria-hidden="true" /></Link>
        ))}</div>}
      </div>
    </div>
  </aside>;
}

export function PortalAuthFrame({ audience, mode, title, subtitle, children, footer }: {
  audience: keyof typeof accountDetails;
  mode: "login" | "signup";
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const { label, image, [mode]: guide } = accountDetails[audience];
  const partner = audience === "partner";
  const partnerSignup = partner && mode === "signup";
  const guideLinks = partner
    ? [{ href: "https://checkmyuni.com/contact", label: "Get help with partner access" }]
    : [{ href: "https://checkmyuni.com/applications", label: "Browse the program catalog" }];
  if (!partner && mode === "login") guideLinks.push({ href: "https://checkmyuni.com/contact", label: "Get help" });

  return (
    <main className={styles.page} data-portal-entry>
      <div className={styles.container}>
        <PortalBrand backHref="/" backLabel="All sign-in options" />
        <div className={styles.split} data-wide={partnerSignup}>
          <section className={styles.formCard} aria-labelledby="auth-title">
            <div className={styles.formIntro}>
              <p className={styles.kicker}>{label}</p>
              <h1 id="auth-title" className={styles.title}>{title}</h1>
              <p>{subtitle}</p>
            </div>
            {children}
            <div className={styles.formFooter}>{footer}</div>
          </section>

          <PortalGuide image={image} {...guide} links={guideLinks} />
        </div>
      </div>
    </main>
  );
}
