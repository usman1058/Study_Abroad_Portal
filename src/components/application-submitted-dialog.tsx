"use client";

import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";

export function ApplicationSubmittedDialog({ applicationId, onClose }: { applicationId: string | null; onClose: () => void }) {
  return <Dialog open={Boolean(applicationId)} onClose={onClose} title="Application submitted" celebration>
    <div className="pt-4 pb-2 text-center">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#e7efd9] text-[#164e3e]"><Check className="size-7" aria-hidden="true" /></span>
      <h2 className="mt-5 font-serif text-3xl tracking-tight">Application submitted</h2>
      <p className="mt-3 text-sm leading-6 text-ink-muted">Check your email for a confirmation. The CheckMyUni team will review your application and get back to you with next steps.</p>
      {applicationId && <Link href={`/my-applications/${encodeURIComponent(applicationId)}`} className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#164e3e] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#103a30] dark:bg-[#d5ed96] dark:text-[#103a30] dark:hover:bg-[#e7efd9]">Track my application <ArrowRight className="size-4" aria-hidden="true" /></Link>}
      <Link href="/my-applications" className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-line bg-white px-4 text-sm font-semibold text-[#164e3e] hover:bg-[#e7efd9] dark:bg-navy-800 dark:text-white">Back to my applications</Link>
    </div>
  </Dialog>;
}
