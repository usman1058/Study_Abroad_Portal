"use client";

import { useEffect, useState } from "react";
import { AdSenseUnit } from "@/components/adsense-unit";
import type { PublicAdPlacement } from "@/lib/portal";

function dimensions(value: string, fallback: [number, number]): [number, number] {
  const match = /^(\d{2,4})x(\d{2,4})$/.exec(value);
  return match ? [Number(match[1]), Number(match[2])] : fallback;
}

export function AdPlacementUnit({ placement, fallbackAdsenseSlot, label = "Sponsored" }: { placement?: PublicAdPlacement; fallbackAdsenseSlot?: string; label?: string }) {
  const [mobile, setMobile] = useState<boolean | null>(null);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (!placement) return fallbackAdsenseSlot ? <AdSenseUnit slot={fallbackAdsenseSlot} label={label} /> : null;
  if (!placement.enabled) return null;
  if (placement.provider === "ADSENSE") return placement.adsenseSlot ? <AdSenseUnit slot={placement.adsenseSlot} label={label} /> : null;
  if (placement.format === "POPUNDER" || placement.format === "SOCIAL_BAR") return null;
  const desktopCode = placement.desktopCode;
  const mobileCode = placement.mobileCode || (placement.useSameCodeOnMobile ? desktopCode : "");
  const code = mobile === null ? "" : mobile ? mobileCode : desktopCode;
  if (placement.format === "SMARTLINK") {
    let href: string;
    try { const url = new URL(code.trim()); if (url.protocol !== "https:") return null; href = url.href; } catch { return null; }
    return <aside aria-label={label} className="my-6 rounded-xl border border-slate-200 p-4 text-center"><p className="mb-2 text-xs text-slate-500">Advertisement</p><a href={href} target="_blank" rel="sponsored noopener noreferrer" className="font-semibold text-blue-700 underline">View sponsored offer</a></aside>;
  }
  if (!desktopCode && !mobileCode) return null;
  const desktopSize = dimensions(placement.desktopSize, [728, 90]);
  const mobileSize = dimensions(placement.mobileSize, [320, 50]);
  const [width, height] = mobile ? mobileSize : desktopSize;
  return (
    <aside aria-label={label} className={`my-6 min-w-0 overflow-hidden rounded-xl border border-line bg-ivory p-3 ${desktopCode ? "" : "md:hidden"} ${mobileCode ? "" : "max-md:hidden"}`}>
      <p className="mb-2 text-center text-sm text-muted">{label}</p>
      <div className="mx-auto overflow-hidden">
        <div className="md:hidden" style={{ minHeight: mobileSize[1] }}>{mobile === true && code && (
          <iframe title={label} sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin-when-cross-origin" loading="lazy" srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden">${code}</body></html>`} style={{ marginInline: "auto", display: "block", border: 0, width, height, maxWidth: "100%" }} />
        )}</div>
        <div aria-hidden={mobile === true || undefined} className="hidden md:block" style={{ minHeight: desktopSize[1] }}>{mobile === false && code && (
          <iframe title={label} sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin-when-cross-origin" loading="lazy" srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden">${code}</body></html>`} style={{ marginInline: "auto", display: "block", border: 0, width, height, maxWidth: "100%" }} />
        )}</div>
      </div>
    </aside>
  );
}
