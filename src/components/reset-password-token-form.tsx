"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/reset-password-form";

export function ResetPasswordTokenForm() {
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = new URLSearchParams(url.hash.slice(1)).get("token") || url.searchParams.get("token");
    if (value) {
      window.history.replaceState(window.history.state, "", url.pathname);
      setToken(value);
    } else setToken("");
  }, []);

  if (token === null) return <p role="status" className="text-sm text-ink-muted">Checking your secure reset link…</p>;
  if (token) return <ResetPasswordForm token={token} />;
  return <div className="space-y-4">
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">The link is missing its reset token. Request a new email to continue.</p>
    <Link href="/forgot-password" className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-[#315bd5] via-[#4b55d0] to-[#7050c8] px-5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2">Request a new link</Link>
  </div>;
}
