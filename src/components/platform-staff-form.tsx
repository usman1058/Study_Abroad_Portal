"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { STAFF_SECTIONS, normalizeStaffPermissions, type StaffPermission } from "@/lib/staff-permissions";

type Account = { id: string; firstName: string; lastName: string; email: string; status: string; staffPermissions: string[] };

export function PlatformStaffForm({ account, superAdmin = false }: { account?: Account; superAdmin?: boolean }) {
  const router = useRouter();
  const [permissions, setPermissions] = useState(() => new Set(account?.staffPermissions ?? []));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function toggle(permission: StaffPermission, enabled: boolean) {
    setPermissions((previous) => {
      const next = new Set(previous);
      const [section, action] = permission.split(":");
      if (enabled) {
        next.add(permission);
        next.add(`${section}:read`);
      } else if (action === "read") {
        for (const value of next) if (value.startsWith(section + ":")) next.delete(value);
      } else next.delete(permission);
      return next;
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const response = await fetch("/api/staff-accounts", {
        method: account ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, id: account?.id, role: superAdmin ? "SUPER_ADMIN" : "PLATFORM_STAFF", permissions: normalizeStaffPermissions([...permissions] as StaffPermission[]) }),
      });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "Could not save staff access."); return; }
      const accountType = superAdmin ? "Super Admin account" : "Staff account";
      setNotice(account ? "Staff access updated." : `${accountType} created. ${result.data.emailSent ? "A password setup link was emailed." : "Email delivery failed. The account holder can request a setup link using Forgot password."}`);
      if (!account) { form.reset(); setPermissions(new Set()); }
      router.refresh();
    } catch { setError("Could not reach the portal. Try again."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={save} className="space-y-4">
    {account ? <Field label="Account status"><select name="status" className="h-11 w-full rounded-lg border border-line bg-canvas px-3" defaultValue={account.status}><option value="active">Active</option><option value="inactive">Inactive</option></select></Field>
      : <div className="grid gap-3 sm:grid-cols-2">
        <Field label="First name"><Input name="firstName" required maxLength={80} /></Field>
        <Field label="Last name"><Input name="lastName" required maxLength={80} /></Field>
        <Field label="Work email" className="sm:col-span-2"><Input name="email" type="email" required /></Field>
      </div>}
    {!superAdmin && <div className="grid gap-3 md:grid-cols-3">
      {STAFF_SECTIONS.map(({ key, label, actions }) => <fieldset key={key} className="rounded-xl border border-line p-3">
        <legend className="px-1 text-sm font-semibold">{label}</legend>
        {actions.map((action) => {
          const permission = `${key}:${action}` as StaffPermission;
          return <label key={action} className="flex min-h-10 items-center gap-2 text-sm capitalize">
            <input type="checkbox" className="size-4 accent-brand-700" checked={permissions.has(permission)} onChange={(event) => toggle(permission, event.target.checked)} />{action}
          </label>;
        })}
      </fieldset>)}
    </div>}
    {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {notice && <p role="status" className="text-sm text-ink-muted">{notice}</p>}
    <Button type="submit" disabled={busy}>{busy ? "Saving…" : account ? "Save staff access" : superAdmin ? "Create Super Admin account" : "Create staff account"}</Button>
  </form>;
}
