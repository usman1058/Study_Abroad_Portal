"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ApplicationSubmittedDialog } from "@/components/application-submitted-dialog";

export function DraftSubmitButton({ applicationId }: { applicationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/applications/${applicationId}/submit`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Could not submit this draft.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button size="sm" onClick={submit} disabled={busy || submitted}>
        {busy ? "Submitting…" : "Submit draft"}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
      <ApplicationSubmittedDialog applicationId={submitted ? applicationId : null} onClose={() => { setSubmitted(false); router.refresh(); }} />
    </span>
  );
}
