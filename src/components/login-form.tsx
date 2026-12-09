"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn, getSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/password-input";
import { Spinner } from "@/components/ui/spinner";
import { Dialog } from "@/components/ui/dialog";
import styles from "./portal-entry.module.css";

/** Only same-origin, non-API paths may be used as a post-login destination. */
function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return null;
  try {
    const target = new URL(value, "https://portal.checkmyuni.com");
    if (target.origin !== "https://portal.checkmyuni.com" || target.pathname.startsWith("/api") || target.pathname.startsWith("/_next")) return null;
    if (/%2f|%5c/i.test(target.pathname)) return null;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch { return null; }
}

export function LoginForm({
  audience,
  nextPath,
  forgotHref = "/forgot-password",
  notice,
  showWorkspaceLoading = false,
}: {
  audience: "student" | "partner";
  nextPath?: string;
  forgotHref?: string;
  notice?: string;
  showWorkspaceLoading?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [openingWorkspace, setOpeningWorkspace] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRefs = useRef<Array<HTMLInputElement | null>>([]);

  async function onSubmit(e?: React.FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    let navigating = false;
    try {
      const res = await signIn("credentials", { email, password, audience, ...(twoFactorCode ? { twoFactorCode } : {}), redirect: false });
      if (res?.error) {
        if (res.code === "wrong-portal") {
          setError(audience === "partner" ? "Use Student Login for this account." : "Use Partner Login for this account.");
          return;
        }
        if (res.code === "two-factor-required") {
          setTwoFactorRequired(true);
          setUseRecoveryCode(false);
          setTwoFactorCode("");
          setInfo(null);
          return;
        }
        if (twoFactorRequired) {
          setError("That authentication code is not valid or has expired. Try another code.");
          setTwoFactorCode("");
          requestAnimationFrame(() => codeRefs.current[0]?.focus());
          return;
        }
        if (res.code === "pending") {
          setInfo("Your partner application and uploaded documents are awaiting review. We’ll email you when they are verified and your account is approved. Portal access is available after approval.");
          return;
        }
        if (res.code === "inactive") {
          setInfo("This account is deactivated. Contact your administrator to restore access.");
          return;
        }
        // NextAuth folds rate limiting and bad credentials into one error.
        setError("Invalid email or password. If you have tried several times, wait 15 minutes before retrying.");
        emailRef.current?.focus();
        return;
      }
      if (showWorkspaceLoading) setOpeningWorkspace(true);
      const session = await getSession();
      const role = session?.user?.role;
      if (!role) throw new Error("Session is unavailable");
      setTwoFactorRequired(false);
      const fallback = role === "STUDENT" ? "/student-home" : "/home";
      const next = safeNextPath(nextPath);
      const destination = role === "PLATFORM_STAFF" ? (next === "/support" || next?.startsWith("/support?") ? next : "/staff-workspace") : role === "SUPER_ADMIN" && !session.user.mfaVerified ? "/two-factor/setup" : next ?? fallback;
      if (showWorkspaceLoading) {
        window.location.replace(destination);
        navigating = true;
        return;
      }
      router.push(destination);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      if (!navigating) {
        setOpeningWorkspace(false);
        setLoading(false);
      }
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} className="space-y-4" aria-busy={loading} inert={openingWorkspace || undefined}>
      {openingWorkspace && createPortal(
        <div className={styles.workspaceLoading} role="status" aria-live="polite" aria-atomic="true">
          <Image src="/checkmyuni-full-logo.png" width={112} height={84} alt="CheckMyUni" unoptimized />
          <span className={styles.workspaceLoadingIndicator} aria-hidden="true" />
          <p>Opening your student workspace</p>
          <span>You’re signed in. We’re loading your dashboard.</span>
        </div>, document.body,
      )}
      {notice && (
        <div role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
          {notice}
        </div>
      )}
      {info && (
        <div role="status" className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-800 dark:bg-sky-900/30 dark:text-sky-200">
          {info}
        </div>
      )}
      <div aria-live="assertive">
        {error && !twoFactorRequired && (
          <div id="login-error" role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">
            {error}
          </div>
        )}
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          ref={emailRef}
          id="email"
          name="email"
          type="email"
          maxLength={254}
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "login-error" : undefined}
          placeholder="you@example.com"
        />
      </div>
      <div>
        <div className={styles.passwordLabel}>
          <Label htmlFor="password">Password</Label>
          <Link href={forgotHref} className={styles.recovery}>
            Forgot password?
          </Link>
        </div>
        <PasswordInput
          ref={passwordRef}
          id="password"
          name="password"
          autoComplete="current-password"
          maxLength={72}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "login-error" : undefined}
          placeholder="••••••••"
        />
      </div>
      <Button type="submit" className="w-full" disabled={loading} size="lg">
        {loading && <Spinner size={16} className="mr-1" />}
        {loading ? "Signing in…" : twoFactorRequired ? "Verify and sign in" : "Sign in"}
      </Button>
      <Dialog
        open={twoFactorRequired}
        onClose={() => { setTwoFactorRequired(false); setTwoFactorCode(""); setUseRecoveryCode(false); setError(null); }}
        title="Two-factor verification"
      >
        <div className="space-y-5">
          <p className="text-sm leading-6 text-ink-muted">Enter the six-digit code from your authenticator app to finish signing in.</p>
          {!useRecoveryCode ? <div role="group" aria-label="Six-digit authenticator code" className="flex justify-center gap-2 sm:gap-3">
            {Array.from({ length: 6 }, (_, index) => <Input
              key={index}
              ref={(element) => { codeRefs.current[index] = element; }}
              aria-label={`Authenticator digit ${index + 1}`}
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              maxLength={6}
              value={twoFactorCode[index] ?? ""}
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, "").slice(0, 6 - index);
                if (!digits) {
                  const next = twoFactorCode.split(""); next[index] = "";
                  setTwoFactorCode(next.join(""));
                  return;
                }
                const next = twoFactorCode.padEnd(6, " ").split("");
                for (let offset = 0; offset < digits.length; offset++) next[index + offset] = digits[offset];
                setTwoFactorCode(next.join("").replace(/\s+$/, ""));
                codeRefs.current[Math.min(index + digits.length, 5)]?.focus();
              }}
              onKeyDown={(event) => {
                if (event.key === "Backspace" && !twoFactorCode[index] && index > 0) codeRefs.current[index - 1]?.focus();
                if (event.key === "ArrowLeft" && index > 0) { event.preventDefault(); codeRefs.current[index - 1]?.focus(); }
                if (event.key === "ArrowRight" && index < 5) { event.preventDefault(); codeRefs.current[index + 1]?.focus(); }
                if (event.key === "Enter") { event.preventDefault(); if (twoFactorCode.length === 6 && !loading) void onSubmit(); }
              }}
              onPaste={(event) => {
                const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
                if (!digits) return;
                event.preventDefault(); setTwoFactorCode(digits); codeRefs.current[Math.min(digits.length, 5)]?.focus();
              }}
              className="h-14 min-w-0 w-11 px-0 text-center text-xl font-bold tabular-nums sm:w-12"
            />)}
          </div> : <div>
            <Label htmlFor="recovery-code">One-time recovery code</Label>
            <Input id="recovery-code" autoFocus autoComplete="one-time-code" maxLength={24} value={twoFactorCode} onChange={(event) => setTwoFactorCode(event.target.value.toUpperCase().replace(/[^A-F0-9-]/g, "").slice(0, 24))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); if (twoFactorCode.length >= 12 && !loading) void onSubmit(); } }} placeholder="ABCD-EF01-2345" className="mt-1 font-mono tracking-wider" />
          </div>}
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">{error}</p>}
          <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={() => { setUseRecoveryCode((value) => !value); setTwoFactorCode(""); setError(null); }} className="min-h-10 text-left text-sm font-semibold text-brand-700 underline underline-offset-2 dark:text-brand-300">{useRecoveryCode ? "Use an authenticator code" : "Use a recovery code instead"}</button>
            <Button type="button" onClick={() => void onSubmit()} disabled={loading || (useRecoveryCode ? twoFactorCode.length < 12 : twoFactorCode.length !== 6)}>
              {loading ? <><Spinner size={16} /> Verifying…</> : "Verify and sign in"}
            </Button>
          </div>
        </div>
      </Dialog>
    </form>
  );
}
