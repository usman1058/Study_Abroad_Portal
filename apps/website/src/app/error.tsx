"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function WebsiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return <section className="section-space">
    <div className="site-container">
      <h1 className="page-title">We couldn’t load this page</h1>
      <p className="mt-4 max-w-prose text-muted">Try loading the page again or return to the program catalog.</p>
      {error.digest && <p className="mt-2 text-sm text-muted">Support reference {error.digest}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" disabled={pending} className="btn-primary" onClick={() => startTransition(() => { router.refresh(); reset(); })}>{pending ? "Trying again…" : "Try again"}</button>
        <Link className="btn-secondary" href="/applications">Browse study programs</Link>
      </div>
    </div>
  </section>;
}
