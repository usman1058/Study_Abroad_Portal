"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { TRANSACTION_TYPES, CURRENCIES } from "@/lib/constants";
import { humanize } from "@/lib/utils";
import { usePortalCurrency } from "@/components/currency-provider";

export function TransactionForm({
  students,
  agencies,
  allowedTypes,
  requireRelation,
}: {
  students: { id: string; label: string }[];
  agencies: { id: string; label: string }[];
  allowedTypes: string[];
  requireRelation: boolean;
}) {
  const router = useRouter();
  const { currency } = usePortalCurrency();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    type: "SERVICE_FEE",
    amount: "",
    currency,
    relatedStudentId: "",
    relatedAgencyId: "",
    method: "bank_transfer",
    notes: "",
    date: new Date().toISOString().slice(0, 10),
  });

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const amt = parseFloat(form.amount);
    if (!form.amount || Number.isNaN(amt) || amt <= 0) {
      setError("Enter a valid positive amount.");
      return;
    }
    if (amt > 1_000_000_000_000) {
      setError("Amount is too large.");
      return;
    }
    if (requireRelation && !form.relatedStudentId && !form.relatedAgencyId) {
      setError("Select a related student or agency for this transaction.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          amount: amt,
          relatedStudentId: form.relatedStudentId || null,
          relatedAgencyId: form.relatedAgencyId || null,
          method: form.method || null,
          notes: form.notes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to add transaction");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return <Button onClick={() => { setForm((previous) => ({ ...previous, currency })); setOpen(true); }}>+ Add transaction</Button>;

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-line bg-white p-5 dark:border-navy-700 dark:bg-navy-900">
      <h3 className="font-semibold">Add transaction</h3>
      {error && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="transaction-type">Type</Label>
          <Select id="transaction-type" value={form.type} onChange={(e) => set("type", e.target.value)}>
            {allowedTypes.map((t) => (
              <option key={t} value={t}>{humanize(t)}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="transaction-amount">Amount</Label>
          <Input id="transaction-amount" type="number" step="0.01" required value={form.amount} onChange={(e) => set("amount", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="transaction-currency">Currency</Label>
          <Select id="transaction-currency" value={form.currency} onChange={(e) => set("currency", e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="transaction-date">Date</Label>
          <Input id="transaction-date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
        </div>
        <div>
          <Label htmlFor="transaction-student">Related student</Label>
          <Select id="transaction-student" value={form.relatedStudentId} onChange={(e) => set("relatedStudentId", e.target.value)}>
            <option value="">None</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="transaction-agency">Related agency</Label>
          <Select id="transaction-agency" value={form.relatedAgencyId} onChange={(e) => set("relatedAgencyId", e.target.value)}>
            <option value="">None</option>
            {agencies.map((a) => (
              <option key={a.id} value={a.id}>{a.label}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="transaction-method">Method</Label>
          <Select id="transaction-method" value={form.method} onChange={(e) => set("method", e.target.value)}>
            <option value="bank_transfer">Bank transfer</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="online">Online payment</option>
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="transaction-notes">Notes (what is this payment for?)</Label>
        <Input id="transaction-notes" maxLength={500} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="e.g. Service fee for Bachelor of Computer Science" />
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save transaction"}</Button>
        <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
