"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function MarkCourseCompleted({ enrollmentId, studentName }: { enrollmentId: string; studentName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function complete() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/short-courses/enrollments/${encodeURIComponent(enrollmentId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "completed" }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setError(result?.error ?? "The course could not be marked complete.");
      } else {
        router.refresh();
        return;
      }
    } catch {
      setError("Check your connection and try again.");
    }
    setBusy(false);
  }

  return <details>
    <summary className="portal-secondary cursor-pointer">Mark complete<span className="sr-only"> for {studentName}</span></summary>
    <p className="mt-2 text-sm text-ink-muted">{studentName} will keep access to the classroom.</p>
    <button className="portal-primary mt-2" type="button" onClick={complete} disabled={busy}>{busy ? "Saving…" : "Confirm completion"}</button>
    {error && <p className="mt-2 text-sm text-red-800 dark:text-red-200" role="alert">{error}</p>}
  </details>;
}
