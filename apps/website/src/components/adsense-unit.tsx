"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";

declare global {
  interface Window { adsbygoogle?: Record<string, unknown>[]; }
}

const client = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "ca-pub-2083425084959044";

export function AdSenseUnit({ slot, label = "Sponsored" }: { slot?: string; label?: string }) {
  const adRef = useRef<HTMLModElement>(null);
  const resolvedSlot = slot || process.env.NEXT_PUBLIC_ADSENSE_BLOG_SLOT;
  useEffect(() => {
    if (!resolvedSlot || adRef.current?.dataset.requested === "true") return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      if (adRef.current) adRef.current.dataset.requested = "true";
    } catch { /* Ad blockers and unapproved accounts can prevent ad requests. */ }
  }, [resolvedSlot]);
  if (!resolvedSlot) return null;
  return <><Script id="google-adsense" async strategy="afterInteractive" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} crossOrigin="anonymous" /><aside aria-label={label} className="my-8 w-full min-w-0 overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-3 py-4 dark:border-slate-700 dark:bg-slate-900/40"><p className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p><ins ref={adRef} className="adsbygoogle block min-h-24 w-full" style={{ display: "block", minHeight: "96px" }} data-ad-client={client} data-ad-slot={resolvedSlot} data-ad-format="auto" data-full-width-responsive="true" /></aside></>;
}
