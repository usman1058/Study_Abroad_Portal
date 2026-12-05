import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, GraduationCap, ShieldCheck } from "lucide-react";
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
    <main className={styles.page}>
      <div className={styles.container}>
        <div className={styles.top}>
          <Link href="https://checkmyuni.com" className={styles.back}><ArrowLeft aria-hidden="true" /> Back to CheckMyUni home</Link>
          <Image src="/checkmyuni-full-logo.png" alt="CheckMyUni" width={84} height={63} unoptimized className={styles.logo} />
        </div>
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

        <p className={styles.entryNote}><ShieldCheck aria-hidden="true" /> Partner access starts after approval. Students can create an account and continue right away.</p>
      </div>
    </main>
  );
}
