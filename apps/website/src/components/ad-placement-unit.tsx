"use client";

import { useEffect, useRef, useState } from "react";
import { AdSenseUnit } from "@/components/adsense-unit";
import type { PublicAdPlacement } from "@/lib/portal";

function dimensions(value: string, fallback: [number, number]): [number, number] {
  const match = /^(\d{2,4})x(\d{2,4})$/.exec(value);
  return match ? [Number(match[1]), Number(match[2])] : fallback;
}

export function AdPlacementUnit({
  placement, fallbackAdsenseSlot, label = "Sponsored", desktopOnly = false, className = "",
}: {
  placement?: PublicAdPlacement; fallbackAdsenseSlot?: string; label?: string;
  desktopOnly?: boolean; className?: string;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, mobile: true, sidebar: false });

  useEffect(() => {
    const parent = anchor.current?.parentElement;
    if (!parent) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const sidebar = window.matchMedia("(min-width: 761px)");
    const update = () => {
      const style = getComputedStyle(parent);
      const next = {
        width: parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
        mobile: mobile.matches,
        sidebar: sidebar.matches,
      };
      setViewport((current) => current.width === next.width && current.mobile === next.mobile && current.sidebar === next.sidebar ? current : next);
    };
    const observer = new ResizeObserver(update);
    observer.observe(parent);
    mobile.addEventListener("change", update);
    sidebar.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      mobile.removeEventListener("change", update);
      sidebar.removeEventListener("change", update);
    };
  }, [placement, fallbackAdsenseSlot]);

  if ((!placement && !fallbackAdsenseSlot) || (placement && !placement.enabled)) return null;
  if (placement?.format === "POPUNDER" || placement?.format === "SOCIAL_BAR") return null;

  let content = null;
  if (!desktopOnly || viewport.sidebar) {
    if (!placement || placement.provider === "ADSENSE") {
      const slot = placement?.adsenseSlot || fallbackAdsenseSlot;
      if (slot) content = <AdSenseUnit slot={slot} label={label} />;
    } else {
      const desktop = { code: placement.desktopCode, size: dimensions(placement.desktopSize, [728, 90]) };
      const mobile = placement.mobileCode
        ? { code: placement.mobileCode, size: dimensions(placement.mobileSize, [320, 50]) }
        : placement.useSameCodeOnMobile ? desktop : null;
      const candidates = viewport.mobile ? [mobile] : desktop.code ? [desktop, mobile] : [];
      const selected = candidates.find((item) => item?.code && (placement.format === "SMARTLINK" || item.size[0] + 2 <= viewport.width));
      if (selected && placement.format === "SMARTLINK") {
        try {
          const url = new URL(selected.code.trim());
          if (url.protocol === "https:") content = <aside aria-label={label} className="my-6 rounded-xl border border-line bg-ivory p-4 text-center">
            <p className="mb-2 text-xs text-muted">Advertisement</p>
            <a href={url.href} target="_blank" rel="sponsored noopener noreferrer" className="font-semibold underline">View sponsored offer</a>
          </aside>;
        } catch { /* A malformed sponsor URL should leave the layout empty. */ }
      } else if (selected) {
        const [width, height] = selected.size;
        content = <aside aria-label={label} className="my-4 min-w-0 rounded-xl border border-line bg-ivory py-2.5">
          <p className="mb-2 text-center text-xs text-muted">{label}</p>
          <iframe title={label} sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin-when-cross-origin" loading="lazy"
            srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;overflow:hidden">${selected.code}</body></html>`}
            style={{ blockSize: height, inlineSize: width, marginInline: "auto", display: "block", border: 0 }} />
        </aside>;
      }
    }
  }
  return <div ref={anchor} className={content ? `min-w-0 ${className}` : "contents"}>{content}</div>;
}
