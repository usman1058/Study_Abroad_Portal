"use client";

import { useEffect, useState } from "react";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function ShortlistedProgramSelect({ studentId, own = false, value, onChange }: {
  studentId?: string;
  own?: boolean;
  value: string;
  onChange: (id: string, label: string) => void;
}) {
  const key = own ? "own" : studentId;
  const [result, setResult] = useState<{ key: string; items: { id: string; label: string }[]; error?: boolean }>();
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const query = studentId ? "?" + new URLSearchParams({ studentId }) : "";
    void fetch("/api/shortlist" + query, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Shortlist unavailable");
        const payload = await response.json();
        setResult({ key, items: payload.data });
      })
      .catch(() => { if (!controller.signal.aborted) setResult({ key, items: [], error: true }); });
    return () => controller.abort();
  }, [key, studentId]);

  if (!key) return null;
  const items = result?.key === key ? result.items : [];
  return <Field label="Choose from shortlist">
    <Select
      value={items.some((item) => item.id === value) ? value : ""}
      disabled={!items.length}
      onChange={(event) => {
        const choice = items.find(({ id }) => id === event.target.value);
        if (choice) onChange(choice.id, choice.label);
      }}
    >
      <option value="" disabled>{result?.key !== key ? "Loading shortlist…" : result.error ? "Shortlist unavailable" : items.length ? "Select a shortlisted program" : "No shortlisted programs"}</option>
      {items.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
    </Select>
  </Field>;
}
