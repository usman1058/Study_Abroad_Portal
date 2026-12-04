"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AdSenseUnit } from "@/components/adsense-unit";
import type { PublicAdPlacement } from "@/lib/portal";

function dimensions(value: string, fallback: [number, number]): [number, number] {
  const match = /^(\d{2,4})x(\d{2,4})$/.exec(value);
  return match ? [Number(match[1]), Number(match[2])] : fallback;
}

declare global {
  interface Window { __checkmyuniAdsterraPopunders?: Set<string>; }
}

function isPlacementPage(key: string, pathname: string) {
  const detailPattern: Record<string, RegExp> = {
    "program.detail": /^\/applications\/[^/]+\/?$/,
    "scholarship.detail": /^\/scholarships\/[^/]+\/?$/,
    "blog.detail": /^\/blog\/[^/]+\/?$/,
  };
  const listPath: Record<string, string> = { "program.list": "/applications", "scholarship.list": "/scholarships", "blog.list": "/blog" };
  const scope = key.split(".").slice(0, 2).join(".");
  return detailPattern[scope]?.test(pathname) ?? pathname.replace(/\/$/, "") === listPath[scope];
}

function AdsterraPopunder({ placement }: { placement: PublicAdPlacement }) {
  const pathname = usePathname();
  useEffect(() => {
    const code = placement.desktopCode;
    if (!code || !isPlacementPage(placement.key, pathname)) return;
    const loaded = window.__checkmyuniAdsterraPopunders ??= new Set<string>();
    if (loaded.has(code)) return;
    const parsed = new DOMParser().parseFromString(code, "text/html");
    const sourceScripts = Array.from(parsed.querySelectorAll("script"));
    const scripts = sourceScripts.length ? sourceScripts : [null];
    loaded.add(code);
    for (const source of scripts) {
      const script = document.createElement("script");
      if (source) {
        for (const attribute of Array.from(source.attributes)) {
          if (/^on/i.test(attribute.name)) continue;
          if (attribute.name === "src") {
            try {
              const sourceUrl = new URL(attribute.value, window.location.href);
              if (sourceUrl.protocol !== "https:" && sourceUrl.protocol !== "http:") continue;
              script.src = sourceUrl.href;
            } catch { continue; }
          } else script.setAttribute(attribute.name, attribute.value);
        }
        if (!source.hasAttribute("async")) script.async = false;
        script.textContent = source.textContent;
      } else script.textContent = code;
      document.head.appendChild(script);
    }
  }, [pathname, placement.desktopCode, placement.key]);
  return null;
}

export function AdPlacementUnit({ placement, fallbackAdsenseSlot, label = "Advertisement" }: { placement?: PublicAdPlacement; fallbackAdsenseSlot?: string; label?: string }) {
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
  if (placement.format === "POPUNDER" || placement.format === "SOCIAL_BAR") return <AdsterraPopunder placement={placement} />;
  if (mobile === null) return null;
  const code = mobile ? (placement.mobileCode || (placement.useSameCodeOnMobile ? placement.desktopCode : "")) : placement.desktopCode;
  if (!code) return null;
  if (placement.format === "SMARTLINK") {
    let href: string;
    try { const url = new URL(code.trim()); if (url.protocol !== "https:") return null; href = url.href; } catch { return null; }
    return <aside aria-label={label} className="my-6 rounded-xl border border-slate-200 p-4 text-center"><p className="mb-2 text-xs text-slate-500">Advertisement</p><a href={href} target="_blank" rel="sponsored noopener noreferrer" className="font-semibold text-blue-700 underline">View sponsored offer</a></aside>;
  }
  const [width, height] = dimensions(mobile ? placement.mobileSize : placement.desktopSize, mobile ? [320, 50] : [728, 90]);
  return <aside aria-label={label} className="my-8 min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 px-3 py-4 dark:border-slate-700 dark:bg-slate-900/40"><p className="mb-2 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p><div className="mx-auto max-w-full overflow-hidden" style={{ width: `min(100%, ${width}px)`, minHeight: height }}><iframe title={label} sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin-when-cross-origin" loading="lazy" srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden">${code}</body></html>`} style={{ display: "block", border: 0, width, height, maxWidth: "100%" }} /></div></aside>;
}
