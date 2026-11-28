import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, BadgeCheck, Building2, Files, ShieldCheck } from "lucide-react";

const signupSteps = [
  { icon: Building2, title: "Share your institute details", text: "Tell us who will manage the partner workspace." },
  { icon: Files, title: "Submit verification documents", text: "Business registration is required; supporting institute files are optional." },
  { icon: BadgeCheck, title: "Wait for review", text: "We’ll email you after the documents and account are reviewed." },
];

export function PartnerAuthShell({
  mode,
  title,
  subtitle,
  children,
  footer,
}: {
  mode: "login" | "signup";
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="relative min-h-svh overflow-hidden bg-canvas px-4 py-5 dark:bg-navy-950 sm:px-6 sm:py-8 lg:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-blue-50 via-violet-50/60 to-transparent dark:from-blue-950/30 dark:via-violet-950/20" />
      <div className="relative mx-auto grid min-h-[calc(100svh-2.5rem)] w-full max-w-7xl items-center gap-5 sm:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(18rem,.8fr)_minmax(0,1.2fr)] lg:gap-8">
        <aside className="rounded-3xl border border-blue-200/70 bg-gradient-to-br from-white via-blue-50 to-violet-100/80 p-5 shadow-sm dark:border-navy-700 dark:from-navy-900 dark:via-blue-950/40 dark:to-violet-950/40 sm:p-8 lg:sticky lg:top-8">
          <Link href="/" aria-label="Back to CheckMyUni home" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-ink-muted transition hover:bg-white/70 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white"><ArrowLeft className="h-4 w-4" />Back to CheckMyUni</Link>
          <Link href="/" aria-label="CheckMyUni home" className="mt-6 block w-fit rounded-xl bg-white/80 p-2 dark:bg-white"><Image src="/checkmyuni-full-logo.png" alt="CheckMyUni" width={132} height={99} priority unoptimized className="block h-auto w-32 sm:w-36" /></Link>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1.5 text-xs font-bold uppercase tracking-[.12em] text-blue-900 dark:border-blue-900 dark:bg-navy-900/80 dark:text-blue-100"><ShieldCheck className="h-4 w-4" />Partner institute workspace</p>
          <h1 className="mt-4 max-w-xl font-display text-3xl font-extrabold leading-tight text-navy-950 dark:text-white sm:text-4xl">{mode === "signup" ? "A trusted place to manage your institution." : "Your institution’s work, together in one place."}</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-ink-muted dark:text-slate-300">{mode === "signup" ? "Request access for your team. We verify the institute documents before enabling the partner portal." : "Sign in to the approved partner workspace to continue managing your CheckMyUni activity."}</p>
          {mode === "signup" ? <ol className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">{signupSteps.map(({ icon: Icon, title: stepTitle, text }, index) => <li key={stepTitle} className="flex gap-3 rounded-2xl border border-white/80 bg-white/80 p-3.5 dark:border-navy-700 dark:bg-navy-900/70"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-100 to-violet-100 text-blue-900 dark:from-blue-950 dark:to-violet-950 dark:text-blue-100"><Icon className="h-4 w-4" /></span><span><span className="block text-xs font-bold uppercase tracking-wide text-violet-800 dark:text-violet-200">Step {index + 1}</span><span className="mt-0.5 block text-sm font-bold text-navy-950 dark:text-white">{stepTitle}</span><span className="mt-0.5 block text-xs leading-5 text-ink-muted dark:text-slate-300">{text}</span></span></li>)}</ol> : <div className="mt-6 rounded-2xl border border-blue-200/80 bg-white/80 p-4 text-sm leading-6 text-ink-muted dark:border-navy-700 dark:bg-navy-900/70 dark:text-slate-300"><span className="inline-flex items-center gap-2 font-bold text-navy-950 dark:text-white"><BadgeCheck className="h-4 w-4 text-blue-700 dark:text-blue-300" />Portal access follows approval</span><p className="mt-1">If your institute is still under review, we’ll email you after its documents have been verified.</p></div>}
        </aside>

        <section aria-labelledby="partner-auth-title" className="min-w-0 rounded-3xl border border-line bg-white p-5 shadow-[0_24px_60px_rgba(15,32,66,0.10)] dark:border-navy-700 dark:bg-navy-900 sm:p-7 lg:p-9">
          <div className="mb-6 border-b border-line pb-5 dark:border-navy-700"><p className="text-sm font-bold text-brand-700 dark:text-brand-300">CheckMyUni · Partner access</p><h2 id="partner-auth-title" className="mt-1 font-display text-2xl font-extrabold tracking-tight text-navy-950 dark:text-white sm:text-3xl">{title}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted dark:text-slate-300">{subtitle}</p></div>
          {children}
          {footer && <div className="mt-6 border-t border-line pt-4 text-center text-sm dark:border-navy-700">{footer}</div>}
        </section>
      </div>
    </main>
  );
}
