"use client";

import { useEffect, useRef, useState } from "react";
import { AdSenseUnit } from "@/components/adsense-unit";
import type { PublicAdPlacement } from "@/lib/portal";

type AsyncBannerOptions = { key: string; format: "js"; async: true; container: string; params: Record<string, never> };

function displayTag(code: string, size: string) {
  const dimensions = /^(\d{2,4})x(\d{2,4})$/.exec(size);
  const key = /\bkey:\s*['"]([a-f0-9]{32})['"]/i.exec(code)?.[1];
  if (!dimensions || !key || !code.includes("atAsyncOptions.push(") ||
      !code.includes(`https://bicea.org/22/${key}`) || !code.includes(`id="atContainer-${key}"`)) return;
  return { key, width: Number(dimensions[1]), height: Number(dimensions[2]) };
}

function DisplayBanner({ adKey, width, height, label }: { adKey: string; width: number; height: number; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const container = host.current;
    if (!container) return;

    const slot = document.createElement("div");
    slot.id = `atContainer-${adKey}`;
    slot.style.width = `${width}px`;
    const script = document.createElement("script");
    script.src = `https://bicea.org/22/${adKey}`;
    script.async = true;
    script.setAttribute("data-cfasync", "false");

    const check = () => setFilled(Boolean(slot.querySelector("a[href], img[src], video[src], iframe[src]")));
    const creativeObserver = new MutationObserver(check);
    creativeObserver.observe(slot, { subtree: true, childList: true, attributes: true });

    const options: AsyncBannerOptions = { key: adKey, format: "js", async: true, container: slot.id, params: {} };
    const page = window as Window & { atAsyncOptions?: AsyncBannerOptions[] };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.getElementById(slot.id)) return;
      observer.disconnect();
      container.append(slot);
      if (!Array.isArray(page.atAsyncOptions)) page.atAsyncOptions = [];
      page.atAsyncOptions.push(options);
      document.head.append(script);
    }, { rootMargin: "320px 0px" });
    observer.observe(container);

    return () => {
      observer.disconnect();
      creativeObserver.disconnect();
      if (Array.isArray(page.atAsyncOptions)) {
        const index = page.atAsyncOptions.indexOf(options);
        if (index !== -1) page.atAsyncOptions.splice(index, 1);
      }
      script.remove();
      slot.remove();
    };
  }, [adKey, width]);

  return <aside aria-label={filled ? label : undefined} className="min-w-0 overflow-hidden text-center">
    {filled && <p className="mb-2 text-xs text-muted">{label}</p>}
    <div ref={host} className="mx-auto min-h-px max-w-full overflow-hidden"
      style={{ width, maxHeight: height }} />
  </aside>;
}

export function AdPlacementUnit({
  placement, fallbackAdsenseSlot, label = "Sponsored", desktopOnly = false, className = "",
}: {
  placement?: PublicAdPlacement; fallbackAdsenseSlot?: string; label?: string;
  desktopOnly?: boolean; className?: string;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ mobile: true, sidebar: false, width: 0 });

  useEffect(() => {
    const parent = anchor.current?.parentElement;
    if (!parent) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const sidebar = window.matchMedia("(min-width: 761px)");
    const update = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(parent);
      const next = {
        width: parent.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
        mobile: mobile.matches,
        sidebar: sidebar.matches,
      };
      setViewport((current) => current.width === next.width && current.mobile === next.mobile && current.sidebar === next.sidebar ? current : next);
    };
    const resize = new ResizeObserver(update);
    resize.observe(parent);
    mobile.addEventListener("change", update);
    sidebar.addEventListener("change", update);
    update();
    return () => {
      resize.disconnect();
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
      const mobile = placement.mobileCode || (placement.useSameCodeOnMobile ? placement.desktopCode : "");
      const code = viewport.mobile ? mobile : placement.desktopCode || mobile;
      if (code && placement.format === "SMARTLINK") {
        try {
          const url = new URL(code.trim());
          if (url.protocol === "https:") content = <aside aria-label={label} className="my-6 rounded-xl border border-line bg-ivory p-4 text-center">
            <p className="mb-2 text-xs text-muted">Advertisement</p>
            <a href={url.href} target="_blank" rel="sponsored noopener noreferrer" className="font-semibold underline">View sponsored offer</a>
          </aside>;
        } catch { /* A malformed sponsor URL should leave the layout empty. */ }
      } else if (placement.format === "BANNER") {
        const small = displayTag(mobile, placement.mobileCode ? placement.mobileSize : placement.desktopSize);
        const large = displayTag(placement.desktopCode, placement.desktopSize);
        const banner = (viewport.mobile ? [small] : [large, small]).find(tag => tag && tag.width <= viewport.width);
        if (banner) content = <DisplayBanner key={banner.key} adKey={banner.key} width={banner.width} height={banner.height} label={label} />;
      }
    }
  }
  return <div ref={anchor} className={content ? `min-w-0 ${className}` : "contents"}>{content}</div>;
}
