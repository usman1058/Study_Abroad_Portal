"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function ShortlistToggle({ programId, programName, initial = false, studentId, requiresStudent = false, onChanged }: { programId: string; programName?: string; initial?: boolean; studentId?: string; requiresStudent?: boolean; onChanged?: (value: boolean) => void }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setOn(initial), [initial]);

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/shortlist", {
        method: on ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ programId, ...(studentId ? { studentId } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to update shortlist");
        return;
      }
      setOn(!on);
      onChanged?.(!on);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1"><button
      type="button"
      onClick={toggle}
      disabled={busy || (requiresStudent && !studentId)}
      aria-pressed={on}
      aria-label={programName ? `${on ? "Shortlisted" : "Add to shortlist"} · ${programName}` : undefined}
      title={requiresStudent && !studentId ? "Choose a student above first" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition",
        on
          ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
          : "border-brand-300 bg-brand-50 text-brand-800 hover:border-brand-500 hover:bg-brand-100 dark:border-brand-400 dark:bg-navy-800 dark:text-brand-100 dark:hover:bg-navy-700"
      )}
    >
      <Star aria-hidden="true" className={cn("size-4 shrink-0", on && "fill-current")} />
      {on ? "Shortlisted" : "Add to shortlist"}
    </button>{error && <span role="alert" className="text-xs text-red-700">{error}</span>}</span>
  );
}
