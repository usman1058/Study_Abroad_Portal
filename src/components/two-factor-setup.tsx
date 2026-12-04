"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SetupPayload = { secret: string; otpauthUri: string };

export function TwoFactorSetup({ alreadyEnabled, enrollmentAllowed }: { alreadyEnabled: boolean; enrollmentAllowed: boolean }) {
  const router = useRouter();
  const [setup, setSetup] = useState<SetupPayload | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState("");
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reauthenticationRequired, setReauthenticationRequired] = useState(false);
  const setupStarted = useRef(false);

  useEffect(() => {
    if (!setup?.otpauthUri) return;
    let active = true;
    setQrDataUrl(""); setQrError("");
    QRCode.toDataURL(setup.otpauthUri, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 240,
      color: { dark: "#111827", light: "#ffffff" },
    }).then((dataUrl) => { if (active) setQrDataUrl(dataUrl); })
      .catch(() => { if (active) setQrError("The QR code could not be rendered. You can still enter the setup key manually."); });
    return () => { active = false; };
  }, [setup?.otpauthUri]);

  const start = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/two-factor/setup", { method: "POST", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) setReauthenticationRequired(true);
        throw new Error(data.error || "Could not start setup.");
      }
      setSetup(data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not start setup."); }
    finally { setBusy(false); }
  }, []);

  useEffect(() => {
    if (!enrollmentAllowed || alreadyEnabled || setup || setupStarted.current) return;
    setupStarted.current = true;
    void start();
  }, [alreadyEnabled, enrollmentAllowed, setup, start]);

  async function confirm(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/two-factor/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401 || response.status === 409 || response.status === 410) setReauthenticationRequired(true);
        throw new Error(data.error || "Could not verify code.");
      }
      setRecoveryCodes(data.recoveryCodes);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not verify code."); }
    finally { setBusy(false); }
  }

  async function finish() { await signOut({ redirect: false }); router.replace("/partner/login?mfa=enabled"); router.refresh(); }
  async function restartSignIn() { await signOut({ redirect: false }); router.replace("/partner/login?mfa=setup"); router.refresh(); }
  function downloadRecoveryCodes() {
    if (!recoveryCodes) return;
    const text = [
      "CheckMyUni Super Admin recovery codes",
      "Each code can be used once. Store this file somewhere private.",
      `Downloaded: ${new Date().toLocaleString()}`,
      "",
      ...recoveryCodes,
      "",
    ].join("\n");
    const file = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `checkmyuni-recovery-codes-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="w-full rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
    <p className="text-sm font-semibold uppercase tracking-wide text-primary">Required account security</p>
    <h1 className="mt-2 text-2xl font-bold">Set up two-factor authentication</h1>
    {alreadyEnabled ? <><p className="mt-3 text-muted-foreground">Two-factor authentication is already enabled for this account. Sign in again and enter your authenticator code.</p><Button className="mt-6" onClick={finish}>Sign in again</Button></> : !enrollmentAllowed ? <>
      <p className="mt-3 text-muted-foreground">Your Super Admin setup session is missing or expired. Sign in again to start a fresh, time-limited enrollment session.</p>
      <Button className="mt-6" disabled={busy} onClick={restartSignIn}>{busy ? "Signing out…" : "Sign out and sign in again"}</Button>
    </> : recoveryCodes ? <>
      <p className="mt-3 text-muted-foreground">Download or save these recovery codes somewhere private before continuing. Each code works once. They will not be shown again.</p>
      <ul className="my-5 grid grid-cols-2 gap-2 rounded-lg bg-muted p-4 font-mono text-sm">{recoveryCodes.map((item) => <li key={item}>{item}</li>)}</ul>
      <div className="flex flex-wrap gap-3"><Button onClick={downloadRecoveryCodes}>Download recovery codes</Button><Button variant="outline" onClick={finish}>I saved them — sign out</Button></div>
    </> : !setup ? <>
      <p className="mt-3 text-muted-foreground">Preparing your secure authenticator setup. The QR code and verification field will appear here automatically.</p>
      {busy && <p role="status" className="mt-5 text-sm text-muted-foreground">Creating your one-time setup key…</p>}
      {error && !reauthenticationRequired && <Button className="mt-5" disabled={busy} onClick={() => { setupStarted.current = true; void start(); }}>{busy ? "Retrying…" : "Try again"}</Button>}
    </> : <>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted-foreground"><li>Open your authenticator app and choose to add an account by scanning a QR code.</li><li>Scan this code. If scanning is unavailable, enter the setup key below manually.</li><li>Enter the current six digit code to verify.</li></ol>
      <div className="mt-5 flex flex-col items-center rounded-xl border bg-white p-4 text-center">
        <p className="mb-3 text-sm font-semibold text-slate-900">Scan with your authenticator app</p>
        {qrDataUrl ? <Image src={qrDataUrl} alt="Authenticator setup QR code" width={240} height={240} unoptimized className="h-60 w-60 rounded-md" /> : <p role="status" className="grid h-60 w-60 place-items-center rounded-md bg-slate-50 text-sm text-slate-600">Generating QR code…</p>}
        {qrError && <p role="alert" className="mt-2 max-w-sm text-xs text-amber-800">{qrError}</p>}
        <p className="mt-2 max-w-sm text-xs text-slate-600">The QR code is created in this browser. It contains your account’s private setup secret.</p>
      </div>
      <label htmlFor="setup-key" className="mt-5 block text-sm font-medium">Setup key</label><Input id="setup-key" readOnly value={setup.secret} className="mt-1 font-mono" onFocus={(event) => event.currentTarget.select()} />
      <details className="mt-3 text-sm"><summary className="cursor-pointer">Show provisioning URI</summary><code className="mt-2 block break-all rounded bg-muted p-3">{setup.otpauthUri}</code></details>
      <form method="post" onSubmit={confirm} className="mt-5 space-y-3"><label htmlFor="mfa-code" className="block text-sm font-medium">Authenticator code</label><Input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" /><Button type="submit" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify and enable"}</Button></form>
    </>}
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
    {reauthenticationRequired && <Button className="mt-3" disabled={busy} onClick={restartSignIn}>Sign out and sign in again</Button>}
  </section>;
}
