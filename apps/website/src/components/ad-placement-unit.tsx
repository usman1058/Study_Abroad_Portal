"use client";

import { useEffect, useRef, useState } from "react";
import { AdSenseUnit } from "@/components/adsense-unit";
import type { PublicAdPlacement } from "@/lib/portal";

function NativeBanner({ code, label }: { code: string; label: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    const host = container.current;
    if (!host) return;

    const snippet = new DOMParser().parseFromString(code, "text/html");
    const source = snippet.querySelector("script[src]");
    const url = URL.parse(source?.getAttribute("src") ?? "");
    const id = url && /\/([a-f0-9]{32})$/i.exec(url.pathname)?.[1];
    if (!url || url.origin !== "https://bicea.org" || !id || !snippet.getElementById(`container-${id}`)) return;

    const slot = document.createElement("div");
    slot.id = `container-${id}`;
    const script = document.createElement("script");
    script.src = url.href;
    script.async = true;
    script.setAttribute("data-cfasync", "false");

    const check = () => {
      setFilled(Boolean(slot.querySelector("a[href], img[src], video[src]")));
    };
    const creativeObserver = new MutationObserver(check);
    creativeObserver.observe(slot, { subtree: true, childList: true, attributes: true });
    const viewportObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || document.getElementById(slot.id)) return;
      viewportObserver.disconnect();
      host.append(slot, script);
    }, { rootMargin: "360px 0px" });
    viewportObserver.observe(host);

    return () => {
      viewportObserver.disconnect();
      creativeObserver.disconnect();
      script.remove();
      slot.remove();
    };
  }, [code]);

  return <aside aria-label={filled ? label : undefined} className={filled ? "my-4 min-w-0 rounded-xl border border-line bg-ivory py-2.5" : undefined}>
    {filled && <p className="mb-2 text-center text-xs text-muted">{label}</p>}
    <div ref={container} className="min-h-px min-w-0" />
  </aside>;
}

export function AdPlacementUnit({
  placement, fallbackAdsenseSlot, label = "Sponsored", desktopOnly = false, className = "",
}: {
  placement?: PublicAdPlacement; fallbackAdsenseSlot?: string; label?: string;
  desktopOnly?: boolean; className?: string;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ mobile: true, sidebar: false });

  useEffect(() => {
    const parent = anchor.current?.parentElement;
    if (!parent) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const sidebar = window.matchMedia("(min-width: 761px)");
    const update = () => {
      const next = {
        mobile: mobile.matches,
        sidebar: sidebar.matches,
      };
      setViewport((current) => current.mobile === next.mobile && current.sidebar === next.sidebar ? current : next);
    };
    mobile.addEventListener("change", update);
    sidebar.addEventListener("change", update);
    update();
    return () => {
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
      } else if (code && placement.format === "NATIVE") {
        content = <NativeBanner key={code} code={code} label={label} />;
      }
    }
  }
  return <div ref={anchor} className={content ? `min-w-0 ${className}` : "contents"}>{content}</div>;
}
