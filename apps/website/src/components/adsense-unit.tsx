"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";
import styles from "./adsense-unit.module.css";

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
  return <>
    <Script id="google-adsense" async strategy="afterInteractive" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} crossOrigin="anonymous" />
    <div className={styles.unit}>
      <p className={styles.label}>{label}</p>
      <ins ref={adRef} className="adsbygoogle" style={{ display: "block", width: "100%" }}
        data-ad-client={client} data-ad-slot={resolvedSlot} data-ad-format="auto" data-full-width-responsive="true" />
    </div>
  </>;
}
