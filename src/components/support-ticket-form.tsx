"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { SUPPORT_FILE_ACCEPT, supportFileSelectionError } from "@/lib/support-attachments";

export function SupportTicketForm({ action, id, categories = [] }: {
  action: "create" | "reply" | "resolve" | "reopen";
  id?: string;
  categories?: readonly string[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fileNames, setFileNames] = useState<string[]>([]);
  const label = { create: "Submit ticket", reply: "Send reply", resolve: "Mark resolved", reopen: "Reopen ticket" }[action];
  const hasMessage = action === "create" || action === "reply";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const files = data.getAll("attachments").filter((entry): entry is File => typeof entry !== "string" && entry.name !== "");
    const uploadError = supportFileSelectionError(files);
    if (uploadError) { setError(uploadError); return; }
    data.delete("attachments");
    data.set("action", action);
    if (id) data.set("id", id);
    for (const file of files) data.append("attachments", file);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/support-tickets", {
        method: "POST",
        ...(files.length ? { body: data } : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(data)),
        }),
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Could not update the ticket."); return; }
      form.reset();
      setFileNames([]);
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
    {hasMessage && <div className="space-y-2 rounded-lg border border-line bg-canvas-subtle p-3">
      <Field label="Attach screenshots or files (optional)">
        <Input name="attachments" type="file" multiple accept={SUPPORT_FILE_ACCEPT} disabled={busy}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            setFileNames(files.map(({ name }) => name));
            setError(supportFileSelectionError(files) ?? "");
          }} />
      </Field>
      <p className="text-xs text-ink-muted">Up to 3 files, 4 MB total. PNG, JPG, GIF, WebP, PDF, TXT, or CSV.</p>
      {fileNames.length > 0 && <ul aria-label="Selected attachments" className="space-y-1 text-xs text-ink-muted">
        {fileNames.map((name, index) => <li key={index} className="break-all">{name}</li>)}
      </ul>}
    </div>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {notice && <p role="status" className="text-sm text-ink-muted">{notice}</p>}
    <Button type="submit" variant={hasMessage ? "primary" : "outline"} disabled={busy}>{busy ? "Saving…" : label}</Button>
  </form>;
}
