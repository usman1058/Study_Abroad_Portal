"use client";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function ConfirmRemoval({ name, detail, busy, error, onClose, onConfirm }: {
  name?: string;
  detail: string;
  busy: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return <Dialog open={!!name} dismissible={!busy} title={`Remove ${name ?? "item"}?`} onClose={onClose} focusCancel>
    <p className="text-sm text-ink-muted">{detail}</p>
    {error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-200">{error}</p>}
    <div className="mt-6 flex flex-wrap justify-end gap-2">
      <Button data-dialog-cancel type="button" variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
      <Button type="button" variant="danger" disabled={busy} onClick={onConfirm}>{busy ? "Removing…" : "Remove"}</Button>
    </div>
  </Dialog>;
}
