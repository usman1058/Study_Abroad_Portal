"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, RotateCw } from "lucide-react";

export function ShortlistAddRedirect({ programId }: { programId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);

  async function add() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "We couldn’t save this program. Please try again.");
      setBusy(false);
      router.replace("/my-shortlist?added=1");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t save this program. Please try again.");
      setBusy(false);
    }
  }

  useEffect(() => { void add(); }, []);

  return <section className="mx-auto my-12 max-w-xl rounded-2xl border border-line bg-white p-6 text-center shadow-sm sm:p-10" aria-live="polite" aria-busy={busy}>
    <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-200">
      {busy ? <LoaderCircle className="size-6 animate-spin" aria-hidden="true" /> : error ? <RotateCw className="size-6" aria-hidden="true" /> : <Check className="size-6" aria-hidden="true" />}
    </span>
    <h1 className="mt-4 text-2xl font-bold">{busy ? "Saving your program" : error ? "Program not saved yet" : "Program saved"}</h1>
    <p className="mt-2 text-sm text-ink-muted">{busy ? "We’re adding your selected course to your student shortlist." : error ?? "Your selected course is ready in your shortlist."}</p>
    {!busy && error && <button type="button" onClick={() => void add()} className="portal-primary mt-5"><RotateCw className="size-4" aria-hidden="true" /> Try again</button>}
    {!busy && !error && <Link href="/my-shortlist" className="portal-primary mt-5">Open my shortlist</Link>}
  </section>;
}
