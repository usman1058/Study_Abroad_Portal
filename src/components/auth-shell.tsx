import Link from "next/link";
import Image from "next/image";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  wide = false,
  success = false,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  success?: boolean;
}) {
  return (
    <main data-portal-entry className="relative flex min-h-svh items-center justify-center overflow-hidden p-4 sm:p-6">
      <div className={`relative w-full ${wide ? "max-w-xl" : "max-w-md"}`}>
        <Link href="/" className="mb-6 inline-flex items-center gap-2 rounded-sm text-sm font-medium text-ink-muted transition hover:text-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 dark:text-navy-300 dark:hover:text-white dark:focus-visible:ring-offset-navy-950">
          ← Back to sign-in options
        </Link>
        <div className={`rounded-xl border border-line bg-white dark:border-navy-700 dark:bg-navy-900 ${wide ? "p-6 sm:p-10" : "p-5 sm:p-8"}`}>
          <Image src="/checkmyuni-full-logo.png" alt="CheckMyUni" width={132} height={99} priority unoptimized className="mx-auto block h-auto w-[8.25rem] dark:rounded-lg dark:bg-[#f8f6ee] dark:p-2" />
          <div role={success ? "status" : undefined} className={success ? "text-center" : undefined}>
            {success && <span className="mx-auto mt-4 grid size-12 place-items-center rounded-full bg-brand-100 text-brand-700"><Check className="size-6" aria-hidden="true" /></span>}
            <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-navy-900 dark:text-white">{title}</h1>
            <p className="mt-1 mb-6 text-sm text-ink-muted dark:text-slate-400">{subtitle}</p>
          </div>
          {children}
          {footer && <div className="mt-6 border-t border-line pt-4 text-center text-sm dark:border-navy-700">{footer}</div>}
        </div>
      </div>
    </main>
  );
}
