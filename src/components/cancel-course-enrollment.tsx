"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { myShortCoursesHref } from "@/lib/short-course-workflow";

export function CancelCourseEnrollment({ courseId, enrolled }: { courseId: string; enrolled: boolean }) {
  const router = useRouter();
  const disclosure = useRef<HTMLDetailsElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const action = enrolled ? "Withdraw from this course" : "Cancel enrollment request";

  async function cancel() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/short-courses/${encodeURIComponent(courseId)}/enroll`, { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error ?? "We couldn’t update the enrollment. Please try again.");
        setBusy(false);
        return;
      }
      router.replace(myShortCoursesHref);
      router.refresh();
    } catch {
      setError("Check your connection and try again.");
      setBusy(false);
    }
  }

  return <details ref={disclosure} className="portal-surface p-4">
    <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-red-800 dark:text-red-200">{action}</summary>
    <p className="mt-1 text-sm text-ink-muted">{enrolled
      ? "You’ll lose access to the classroom and its learning materials. Contact support about any payment questions."
      : "This removes the request and any receipt attached to it."}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={cancel} className="min-h-11 rounded-lg bg-red-800 px-4 text-sm font-semibold text-white hover:bg-red-900 disabled:opacity-70">
        {busy ? "Saving…" : enrolled ? "Confirm withdrawal" : "Confirm cancellation"}
      </button>
      <button type="button" disabled={busy} className="portal-secondary" onClick={() => {
        if (disclosure.current) {
          disclosure.current.open = false;
          disclosure.current.querySelector("summary")?.focus();
        }
      }}>Keep enrollment</button>
    </div>
    {error && <p role="alert" className="mt-2 text-sm text-red-800 dark:text-red-200">{error}</p>}
  </details>;
}
