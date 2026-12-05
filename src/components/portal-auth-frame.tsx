import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, Compass, FileCheck2, Globe2, GraduationCap, Paperclip, Route, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./portal-entry.module.css";

const accountDetails = {
  student: {
    label: "Student workspace",
    login: { art: "progress", title: "Check your next step.", text: "Open your shortlist, check application updates, or reply to your advisor." },
    signup: { art: "study", title: "Start with a shortlist.", text: "Save the programs you’re considering and return to them as you get ready to apply." },
  },
  partner: {
    label: "Partner workspace",
    login: { art: "network", title: "Keep student cases moving.", text: "Use your approved organization account to review student records and follow application progress." },
    signup: { art: "documents", title: "Have these details ready.", text: "CheckMyUni reviews your organization’s application before enabling access.", checklist: ["Organization and authorized contact details", "Business registration or agency licence", "Supporting documents, if available"] },
  },
} as const;

const artwork = {
  journey: [Compass, Route],
  progress: [Sparkles, FileCheck2],
  study: [GraduationCap, Bookmark],
  network: [Globe2, Sparkles],
  documents: [Paperclip, Sparkles],
} as const;

export function PortalBrand({ backHref, backLabel, showLogo = true }: { backHref: string; backLabel: string; showLogo?: boolean }) {
  return <header className={styles.top}>
    <Link href={backHref} className={styles.back} aria-label={backLabel}>
      <ArrowLeft aria-hidden="true" />
      <span className={styles.backLabel}>{backLabel}</span>
      <span className={styles.backCompact} aria-hidden="true">Back</span>
    </Link>
    {showLogo && <Image src="/checkmyuni-full-logo.png" width={100} height={74} alt="CheckMyUni" unoptimized className={styles.logo} />}
  </header>;
}

export function PortalGuide({ art, title, text, checklist, links, branded = false }: {
  art: keyof typeof artwork;
  title: string;
  text: string;
  checklist?: readonly string[];
  links?: readonly { href: string; label: string }[];
  branded?: boolean;
}) {
  const [FirstDoodle, SecondDoodle] = artwork[art];
  return <aside className={styles.guide} aria-labelledby="portal-guide-heading" data-guide-kind={checklist && !branded ? "checklist" : undefined}>
    <div className={styles.guideInner}>
      {branded && <Image src="/checkmyuni-full-logo.png" width={108} height={80} alt="CheckMyUni" unoptimized className={styles.guideLogo} />}
      <div className={styles.guideArt} data-portal-art={art} aria-hidden="true">
        <Image src={`/portal-illustrations/${art}.webp`} alt="" fill unoptimized className={styles.illustration} />
        <FirstDoodle className={styles.doodle} />
        <SecondDoodle className={styles.doodle} />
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
  const { label, [mode]: guide } = accountDetails[audience];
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
        <div className={styles.split} data-auth-mode={mode} data-auth-route={`/${audience}/${mode}`} data-wide={partnerSignup}>
          <section className={styles.formCard} aria-labelledby="auth-title">
            <div className={styles.formIntro}>
              <p className={styles.kicker}>{label}</p>
              <h1 id="auth-title" className={styles.title}>{title}</h1>
              <p>{subtitle}</p>
            </div>
            {children}
            <div className={styles.formFooter}>{footer}</div>
          </section>

          <PortalGuide {...guide} links={guideLinks} />
        </div>
      </div>
    </main>
  );
}
