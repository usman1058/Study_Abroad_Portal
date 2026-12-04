"use client";

import { useEffect } from "react";

export function HomeMotion() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-home-entered", "");
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px -36px" });

    document.querySelectorAll("[data-home-reveal]").forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  return null;
}
