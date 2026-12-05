"use client";

import { useEffect, useRef } from "react";
import styles from "../app/editorial.module.css";

export function ArticleProgress() {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const article = document.getElementById("guide-article-body");
    const indicator = bar.current;
    if (!article || !indicator || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const update = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const bounds = article.getBoundingClientRect();
        const start = indicator.getBoundingClientRect().bottom;
        const distance = Math.max(1, bounds.height - window.innerHeight + start);
        const progress = Math.max(0, Math.min(1, (start - bounds.top) / distance));
        indicator.style.transform = `scaleX(${progress})`;
      });
    };
    const observer = "ResizeObserver" in window ? new ResizeObserver(update) : null;
    observer?.observe(article);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return <div aria-hidden="true" ref={bar} className={styles.progress} data-reading-progress />;
}
