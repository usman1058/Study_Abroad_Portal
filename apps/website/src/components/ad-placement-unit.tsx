"use client";

import { useEffect, useRef, useState } from "react";
import { AdSenseUnit } from "@/components/adsense-unit";
import type { PublicAdPlacement } from "@/lib/portal";

function dimensions(value: string, fallback: [number, number]): [number, number] {
  const match = /^(\d{2,4})x(\d{2,4})$/.exec(value);
  return match ? [Number(match[1]), Number(match[2])] : fallback;
}

// A downloaded script can return successfully without inserting a banner.
const detectBanner = `<script>
  addEventListener("DOMContentLoaded", () => {
    const check = () => {
      const media = [...document.querySelectorAll("iframe[src], img, video, object, embed")];
      const hasTextCreative = [...document.querySelectorAll("a[href]")].some((link) => link.innerText.trim() && link.getBoundingClientRect().height > 0);
      if (!hasTextCreative && !media.some((item) => {
        const bounds = item.getBoundingClientRect();
        return bounds.width > 10 && bounds.height > 10 && (!(item instanceof HTMLImageElement) || item.naturalWidth > 0);
      })) return;
      observer.disconnect();
      parent.postMessage("checkmyuni-banner-rendered", "*");
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    document.addEventListener("load", check, true);
    check();
  });
</script>`;

function BannerFrame({ code, format, width, height, label, onEmpty }: {
  code: string; format: PublicAdPlacement["format"]; width: number; height: number; label: string; onEmpty: (code: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [requested, setRequested] = useState(false);
  const [filled, setFilled] = useState(false);
  // Fixed-size tags can write their creative during HTML parsing. Keep their
  // external script parser-blocking inside the isolated ad document.
  const markup = format === "BANNER"
    ? code.replace(/<script\b([^>]*\bsrc\s*=[^>]*)>/gi, (_, attributes: string) =>
      `<script${attributes.replace(/\s+(?:async|defer)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?(?=\s|$)/gi, "")}>`)
    : code;

  useEffect(() => {
    if (!container.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setRequested(true);
    }, { rootMargin: "360px 0px" });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (filled) return;
    const rendered = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data !== "checkmyuni-banner-rendered") return;
      setFilled(true);
    };
    window.addEventListener("message", rendered);
    const timeout = requested ? window.setTimeout(() => onEmpty(code), 12000) : undefined;
    return () => {
      window.removeEventListener("message", rendered);
      window.clearTimeout(timeout);
    };
  }, [requested, filled, code, onEmpty]);

  return <div ref={container} className={filled ? "my-4 min-w-0 rounded-xl border border-line bg-ivory py-2.5" : requested ? "min-w-0 overflow-hidden" : "h-px"}
    role={filled ? "complementary" : undefined} aria-label={filled ? label : undefined}>
    {filled && <p className="mb-2 text-center text-xs text-muted">{label}</p>}
    {requested && <iframe ref={frame} title={label} sandbox="allow-scripts allow-popups" referrerPolicy="strict-origin-when-cross-origin"
      aria-hidden={!filled} tabIndex={filled ? undefined : -1}
      srcDoc={`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">${detectBanner}</head><body style="margin:0;overflow:hidden">${markup}</body></html>`}
      className={filled ? "mx-auto block" : "pointer-events-none mx-auto block"}
      style={{ blockSize: height, inlineSize: width, border: 0 }} />}
  </div>;
}

export function AdPlacementUnit({
  placement, fallbackAdsenseSlot, label = "Sponsored", desktopOnly = false, className = "",
}: {
  placement?: PublicAdPlacement; fallbackAdsenseSlot?: string; label?: string;
  desktopOnly?: boolean; className?: string;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, mobile: true, sidebar: false });
  const [emptyCode, setEmptyCode] = useState<string>();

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
      const candidates = viewport.mobile ? [mobile] : [desktop, mobile];
      const selected = candidates.find((item) => item?.code && (placement.format === "SMARTLINK" || item.size[0] + 2 <= viewport.width));
      if (selected && placement.format === "SMARTLINK") {
        try {
          const url = new URL(selected.code.trim());
          if (url.protocol === "https:") content = <aside aria-label={label} className="my-6 rounded-xl border border-line bg-ivory p-4 text-center">
            <p className="mb-2 text-xs text-muted">Advertisement</p>
            <a href={url.href} target="_blank" rel="sponsored noopener noreferrer" className="font-semibold underline">View sponsored offer</a>
          </aside>;
        } catch { /* A malformed sponsor URL should leave the layout empty. */ }
      } else if (selected && selected.code !== emptyCode) {
        const [width, height] = selected.size;
        content = <BannerFrame key={selected.code} code={selected.code} format={placement.format} width={width} height={height} label={label}
          onEmpty={setEmptyCode} />;
      }
    }
  }
  return <div ref={anchor} className={content ? `min-w-0 ${className}` : "contents"}>{content}</div>;
}
