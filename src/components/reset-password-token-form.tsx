"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/reset-password-form";

export function ResetPasswordTokenForm() {
  const [token, setToken] = useState<string | null>(null);
  const [signInPath, setSignInPath] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = new URLSearchParams(url.hash.slice(1)).get("token") || url.searchParams.get("token");
    if (value) {
      window.history.replaceState(window.history.state, "", url.pathname);
      setToken(value);
    } else setToken("");
  }, []);

  return <AuthShell
    title={signInPath ? "Your password is set" : "Choose a new password"}
    subtitle={signInPath ? "You can now sign in with your new password." : "Pick something you have not used before."}
    success={Boolean(signInPath)}
  >
    {signInPath ? (
      <Link href={signInPath} className="portal-primary w-full">Go to sign in <ArrowRight className="size-4" aria-hidden="true" /></Link>
    ) : token === null ? (
      <p role="status" className="text-sm text-ink-muted">Checking your secure reset link…</p>
    ) : token ? (
      <ResetPasswordForm token={token} onSuccess={setSignInPath} />
    ) : <div className="space-y-4">
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">The link is missing its reset token. Request a new email to continue.</p>
      <Link href="/forgot-password" className="portal-primary w-full">Request a new link</Link>
    </div>}
  </AuthShell>;
}
