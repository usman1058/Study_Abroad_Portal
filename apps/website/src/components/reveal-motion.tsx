"use client";

import { useEffect } from "react";

export function RevealMotion({ type = "home" }: { type?: "home" | "editorial" | "journey" }) {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const threshold = type === "journey" ? .24 : .1;
    const observer = new IntersectionObserver((entries) => {
      for (const { intersectionRatio, target } of entries) {
        if (intersectionRatio < threshold) continue;
        target.setAttribute(`data-${type}-entered`, "");
        observer.unobserve(target);
      }
    }, { rootMargin: type === "journey" ? "0px 0px -72px" : "0px 0px -56px", threshold });

    document.querySelectorAll(`[data-${type}-reveal]:not([data-${type}-entered])`).forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [type]);

  return null;
}
