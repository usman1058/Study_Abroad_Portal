"use client";

import { useEffect } from "react";

export function RevealMotion({ type = "home" }: { type?: "home" | "editorial" }) {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { intersectionRatio, target } of entries) {
        if (intersectionRatio < .1) continue;
        target.setAttribute(`data-${type}-entered`, "");
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px -56px", threshold: .1 });

    document.querySelectorAll(`[data-${type}-reveal]`).forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [type]);

  return null;
}
