"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function CourseScheduleRefresh({ windows }: { windows: { startsAt: string; endsAt: string }[] }) {
  const router = useRouter();

  useEffect(() => {
    if (!windows.length) return;
    function refreshNearClass() {
      const now = Date.now();
      if (document.visibilityState === "visible" && windows.some(({ startsAt, endsAt }) => now >= Date.parse(startsAt) - 20 * 60_000 && now < Date.parse(endsAt))) {
        router.refresh();
      }
    }
    const interval = window.setInterval(refreshNearClass, 30_000);
    window.addEventListener("focus", refreshNearClass);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshNearClass);
    };
  }, [router, windows]);

  return null;
}
