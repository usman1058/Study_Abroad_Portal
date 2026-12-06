"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export function SupportTicketForm({ action, id, categories = [] }: {
  action: "create" | "reply" | "resolve" | "reopen";
  id?: string;
  categories?: readonly string[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const label = { create: "Submit ticket", reply: "Send reply", resolve: "Mark resolved", reopen: "Reopen ticket" }[action];
  const hasMessage = action === "create" || action === "reply";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/support-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), action, id }),
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Could not update the ticket."); return; }
      form.reset();
      if (result.data.emailSent === false) setNotice("The ticket was updated, but the notification email could not be sent.");
      if (action === "create") router.push("/support?ticket=" + encodeURIComponent(result.data.id));
      else router.refresh();
    } catch {
      setError("Could not reach support. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="space-y-3">
    {action === "create" && <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
      <Field label="Subject"><Input name="subject" minLength={3} maxLength={140} required /></Field>
      <Field label="Category"><select name="category" required className="h-11 w-full rounded-lg border border-line-strong bg-canvas px-3 text-sm">
        {categories.map((name) => <option key={name}>{name}</option>)}
      </select></Field>
    </div>}
    {hasMessage && <Field label={action === "create" ? "What happened?" : "Reply"}>
      <textarea name="body" required maxLength={5000} rows={4} className="w-full rounded-lg border border-line-strong bg-canvas px-3 py-2 text-sm"
        placeholder={action === "create" ? "Include the page, what you were trying to do, and what happened." : undefined} />
    </Field>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {notice && <p role="status" className="text-sm text-ink-muted">{notice}</p>}
    <Button type="submit" variant={hasMessage ? "primary" : "outline"} disabled={busy}>{busy ? "Saving…" : label}</Button>
  </form>;
}
