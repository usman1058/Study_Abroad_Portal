"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";

export function AccountAssignment({ id, field, value, options }: {
  id: string;
  field: "agencyOwnerId" | "assignedCounselorId";
  value: string | null;
  options: { id: string; label: string }[];
}) {
  const owner = field === "agencyOwnerId";
  const router = useRouter();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selection = new FormData(event.currentTarget).get(field);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/users/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: selection || null }),
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Could not save the assignment."); return; }
      setNotice(owner ? "Agency ownership updated." : "Consultant assignment updated.");
      router.refresh();
    } catch { setError("Could not reach the portal."); }
    finally { setBusy(false); }
  }
  return <form className="space-y-3 rounded-xl border border-line bg-canvas-subtle p-4" onSubmit={save}>
    <Field label={owner ? "Agency owner" : "Assigned consultant"}>
      <select name={field} defaultValue={value ?? ""} className="h-11 w-full rounded-lg border border-line bg-canvas px-3">
        <option value="">{owner ? "No agency owner" : "Unassigned"}</option>
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </Field>
    {owner && <p className="text-sm text-ink-muted">Changing the owner changes who can access this account and its records. Moving a student clears their previous consultant assignment.</p>}
    <Button type="submit" disabled={busy}>{busy ? "Saving…" : owner ? "Change agency owner" : "Save consultant assignment"}</Button>
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {notice && <p role="status" className="text-sm text-ink-muted">{notice}</p>}
  </form>;
}
