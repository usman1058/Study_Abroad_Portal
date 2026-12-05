"use client";

import { useState } from "react";

const BRAND_LOGO = "/checkmyuni-full-logo.png";

/** Shows the supplied institution mark, then falls back to CheckMyUni if absent or unavailable. */
export function FallbackLogo({ src, alt, className }: { src?: string | null; alt: string; className: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const logoSrc = src?.trim();
  const usingBrandFallback = !logoSrc || failedSrc === logoSrc;
  return <img src={usingBrandFallback ? BRAND_LOGO : logoSrc} alt={usingBrandFallback ? "CheckMyUni logo" : alt} onError={usingBrandFallback ? undefined : () => setFailedSrc(logoSrc)} className={className} />;
}
