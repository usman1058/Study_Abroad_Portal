import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Compass, GraduationCap, MessageCircle, ShieldCheck } from "lucide-react";
import { PortalBrand, PortalGuide } from "@/components/portal-auth-frame";
import { currentUser } from "@/lib/session";
import styles from "@/components/portal-entry.module.css";

const pathways = [
  {
    id: "student",
    title: "Student",
    heading: "Your study applications",
    description: "Open your shortlist, keep your application documents together, and follow updates from your advisor.",
    signup: "Create student account",
    icon: GraduationCap,
  },
  {
    id: "partner",
    title: "Institution / Partner",
    heading: "Your organization’s workspace",
    description: "Manage student records and application work for your institution or agency. New organizations apply for access and are reviewed first.",
    signup: "Start partner application",
    icon: BriefcaseBusiness,
  },
] as const;

export default async function LandingPage() {
  const user = await currentUser();
  if (user) redirect(user.role === "STUDENT" ? "/student-home" : "/home");

  return (
    <main className={styles.page} data-portal-entry>
      <div className={styles.container}>
        <PortalBrand backHref="https://checkmyuni.com" backLabel="Back to CheckMyUni home" showLogo={false} />
        <div className={styles.split}>
          <section className={styles.launcher} aria-labelledby="workspace-title">
            <header className={styles.entryIntro}>
              <p className={styles.kicker}>CheckMyUni portal</p>
              <h1 id="workspace-title" className={styles.title}>Choose your <em>workspace.</em></h1>
              <p>Choose your role to sign in or get started.</p>
            </header>

            <fieldset className={styles.workspace}>
              <legend className="sr-only">Workspace type</legend>
              <div className={styles.roleOptions}>
                {pathways.map(({ id, title, icon: Icon }, index) => (
                  <label key={id} className={styles.roleOption}>
                    <input className="sr-only" type="radio" name="workspace" value={id} defaultChecked={index === 0} />
                    <span><Icon aria-hidden="true" />{title}</span>
                  </label>
                ))}
              </div>
              {pathways.map(({ id, heading, description, signup }) => (
                <section key={id} data-workspace={id} className={styles.workspacePanel} aria-labelledby={`${id}-workspace`}>
                  <h2 id={`${id}-workspace`}>{heading}</h2>
                  <p>{description}</p>
                  <div className={styles.actions}>
                    <Link href={`/${id}/login`} prefetch={false} className={styles.primary}>Sign in <ArrowRight aria-hidden="true" /></Link>
                    <Link href={`/${id}/signup`} prefetch={false} className={styles.secondary}>{signup} <ArrowUpRight aria-hidden="true" /></Link>
                  </div>
                  {id === "partner" && <p className={styles.approvalNote}><ShieldCheck aria-hidden="true" /> Portal access follows approval.</p>}
                </section>
              ))}
            </fieldset>

            <nav className={styles.entrySupport} aria-label="Portal help">
              <Link href="https://checkmyuni.com/applications"><Compass aria-hidden="true" /> Browse programs</Link>
              <Link href="https://checkmyuni.com/contact"><MessageCircle aria-hidden="true" /> Get help</Link>
            </nav>
          </section>
          <PortalGuide branded art="journey" title="Plan your study abroad journey." text="Compare study options on CheckMyUni, then use your workspace to continue when you’re ready to apply." checklist={["Explore programs and destinations", "Save your shortlist as a student", "Track applications from your workspace"]} />
        </div>
      </div>
    </main>
  );
}
