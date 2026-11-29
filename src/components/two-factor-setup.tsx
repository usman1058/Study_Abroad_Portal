"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SetupPayload = { secret: string; otpauthUri: string };

export function TwoFactorSetup({ alreadyEnabled }: { alreadyEnabled: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<SetupPayload | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/two-factor/setup", { method: "POST", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not start setup.");
      setSetup(data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start setup."); }
    finally { setBusy(false); }
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/two-factor/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not verify code.");
      setRecoveryCodes(data.recoveryCodes);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not verify code."); }
    finally { setBusy(false); }
  }

  async function finish() { await signOut({ redirect: false }); router.replace("/partner/login?mfa=enabled"); router.refresh(); }

  return <section className="w-full rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
    <p className="text-sm font-semibold uppercase tracking-wide text-primary">Required account security</p>
    <h1 className="mt-2 text-2xl font-bold">Set up two-factor authentication</h1>
    {alreadyEnabled ? <><p className="mt-3 text-muted-foreground">Two-factor authentication is already enabled for this account. Sign in again and enter your authenticator code.</p><Button className="mt-6" onClick={finish}>Sign in again</Button></> : recoveryCodes ? <>
      <p className="mt-3 text-muted-foreground">Save these recovery codes somewhere private. Each code works once. They will not be shown again.</p>
      <ul className="my-5 grid grid-cols-2 gap-2 rounded-lg bg-muted p-4 font-mono text-sm">{recoveryCodes.map((item) => <li key={item}>{item}</li>)}</ul>
      <Button onClick={finish}>I saved them — sign out</Button>
    </> : !setup ? <>
      <p className="mt-3 text-muted-foreground">Super Admin access requires an authenticator app. Set it up now, then use its six digit code at each sign in.</p>
      <Button className="mt-6" disabled={busy} onClick={start}>{busy ? "Starting…" : "Start secure setup"}</Button>
    </> : <>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground"><li>Add a new account in your authenticator app.</li><li>Enter the setup key below (or copy the provisioning URI into a compatible app).</li><li>Enter the current six digit code to verify.</li></ol>
      <label htmlFor="setup-key" className="mt-5 block text-sm font-medium">Setup key</label><Input id="setup-key" readOnly value={setup.secret} className="mt-1 font-mono" onFocus={(event) => event.currentTarget.select()} />
      <details className="mt-3 text-sm"><summary className="cursor-pointer">Show provisioning URI</summary><code className="mt-2 block break-all rounded bg-muted p-3">{setup.otpauthUri}</code></details>
      <form onSubmit={confirm} className="mt-5 space-y-3"><label htmlFor="mfa-code" className="block text-sm font-medium">Authenticator code</label><Input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" /><Button type="submit" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify and enable"}</Button></form>
    </>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
  </section>;
}
