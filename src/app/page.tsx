import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, GraduationCap, ShieldCheck } from "lucide-react";
import { PortalBrand } from "@/components/portal-auth-frame";
import { currentUser } from "@/lib/session";
import styles from "@/components/portal-entry.module.css";

const pathways = [
  {
    title: "Student",
    description: "Find your shortlisted programs, manage application documents, and follow your progress.",
    loginHref: "/student/login",
    signupHref: "/student/signup",
    action: "Create student account",
    icon: GraduationCap,
  },
  {
    title: "Institution / Partner",
    description: "Sign in to manage your organization’s student and application work, or apply for partner access.",
    loginHref: "/partner/login",
    signupHref: "/partner/signup",
    action: "Start partner application",
    icon: BriefcaseBusiness,
  },
];

export default async function LandingPage() {
  const user = await currentUser();
  if (user) redirect(user.role === "STUDENT" ? "/student-home" : "/home");

  return (
    <main className={`${styles.page} ${styles.landing}`}>
      <div className={styles.container}>
        <PortalBrand backHref="https://checkmyuni.com" backLabel="Back to CheckMyUni home" />
        <header className={styles.entryIntro}>
          <p className={styles.kicker}>CheckMyUni portal</p>
          <h1 className={styles.title}>Choose your <em>workspace.</em></h1>
          <p>Sign in or create an account using the option that matches what you need to do.</p>
        </header>

        <div className={styles.entryGrid}>
          {pathways.map(({ title, description, loginHref, signupHref, action, icon: Icon }) => (
            <article className={styles.entryCard} key={title} aria-label={title}>
              <span className={styles.icon}><Icon aria-hidden="true" /></span>
              <h2>{title}</h2>
              <p>{description}</p>
              <div className={styles.actions}>
                <Link href={loginHref} className={styles.primary}>Sign in <ArrowRight aria-hidden="true" /></Link>
                <Link href={signupHref} className={styles.secondary}>{action} <ArrowUpRight aria-hidden="true" /></Link>
              </div>
            </article>
          ))}
        </div>

        <aside className={styles.entryNote} aria-label="Account help">
          <p><ShieldCheck aria-hidden="true" /> Partner accounts are reviewed before access is granted.</p>
          <Link href="https://checkmyuni.com/contact" className={styles.secondary}>Get help <ArrowUpRight aria-hidden="true" /></Link>
        </aside>
      </div>
    </main>
  );
}
