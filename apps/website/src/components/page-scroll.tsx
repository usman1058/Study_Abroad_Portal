"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function PageScroll() {
  const pathname = usePathname();
  const previous = useRef(pathname);

  useLayoutEffect(() => {
    if (!pathname || pathname === previous.current) return;
    previous.current = pathname;
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
