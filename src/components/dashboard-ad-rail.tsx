"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, ExternalLink, Megaphone, Pencil, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { AdvertisementManager, adImageSrc, type DashboardAd } from "@/components/advertisement-manager";

export type { DashboardAd };

export function DashboardAdRail({
  ads,
  canManage = false,
  variant = "rail",
  id,
}: {
  ads: DashboardAd[];
  canManage?: boolean;
  variant?: "rail" | "hero" | "image" | "student";
  id?: string;
}) {
  const [allItems, setAllItems] = useState(ads);
  const titleId = useId();
  const [index, setIndex] = useState(0);
  const [controlsReady, setControlsReady] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const now = Date.now();
  const items = allItems.filter(
    (item) =>
      item.active &&
      (!item.startsAt || new Date(item.startsAt).getTime() <= now) &&
      (!item.endsAt || new Date(item.endsAt).getTime() >= now),
  );

  useEffect(() => {
    setAllItems(ads);
    setIndex(0);
    setControlsReady(true);
  }, [ads]);

  const ad = items[index];
  const move = (direction: number) => setIndex((current) => (current + direction + items.length) % items.length);
  const imageOnly = variant === "image";
  const student = variant === "student";

  if (student) return (
    <aside id={id} className="student-ad-panel" aria-labelledby={titleId}>
      <div className="student-ad-heading">
        <Megaphone aria-hidden="true" className="size-4" />
        <h2 id={titleId}>Featured announcements</h2>
      </div>
      <div className="student-ad-story" aria-live="polite" aria-atomic="true">
        {ad?.imageUrl && <AdImage ad={ad} className="student-ad-image" />}
        {!ad && <div className="student-ad-empty-art" aria-hidden="true">
          <span className="student-ad-calendar"><CalendarDays /></span>
          <span className="student-ad-megaphone"><Megaphone /></span>
          <Sparkles className="student-ad-sparkles" />
        </div>}
        <div className="student-ad-copy">
          <span className="student-ad-kicker">{ad ? "Featured" : "Coming up"}</span>
          <h3>{ad?.title ?? "Nothing featured yet"}</h3>
          {ad?.body ? <p>{ad.body}</p> : !ad && <p>New offers, intake dates, and funding announcements will appear here when published.</p>}
          {ad?.linkUrl ? <a href={ad.linkUrl} target="_blank" rel="noreferrer" className="student-ad-link">{ad.ctaLabel || "Learn more"}<ExternalLink aria-hidden="true" className="size-3.5" /></a> : !ad && <Link href="/scholarships" className="student-ad-link">Explore scholarships<ChevronRight aria-hidden="true" className="size-4" /></Link>}
        </div>
      </div>
      {items.length > 1 && <div className="student-ad-controls">
        <button type="button" disabled={!controlsReady} onClick={() => move(-1)} aria-label="Previous announcement"><ChevronLeft aria-hidden="true" className="size-5" /></button>
        <span>{index + 1} of {items.length}</span>
        <button type="button" disabled={!controlsReady} onClick={() => move(1)} aria-label="Next announcement"><ChevronRight aria-hidden="true" className="size-5" /></button>
      </div>}
    </aside>
  );

  return (
    <aside
      id={id}
      className="h-fit overflow-hidden rounded-2xl border border-line bg-white shadow-sm dark:border-navy-700 dark:bg-navy-900"
      aria-label="Announcements"
    >
      {!imageOnly && (
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 dark:border-navy-700">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Megaphone className="h-4 w-4 text-brand-600" /> {variant === "hero" ? "Featured updates" : "Announcements"}
            </div>
            {variant === "hero" && <p className="mt-0.5 text-xs text-ink-muted">News, offers, and important deadlines</p>}
          </div>
          {canManage && (
            <Button size="sm" variant="ghost" onClick={() => setManageOpen(true)} aria-label="Manage advertisements">
              <Pencil className="h-3.5 w-3.5" /> Manage ads
            </Button>
          )}
        </div>
      )}
      {!ad ? (
        <div
          className={
            imageOnly
              ? "flex h-40 items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 p-4 text-center text-sm text-white sm:h-64 sm:p-5"
              : "p-5 text-sm text-ink-muted"
          }
        >
          {imageOnly
            ? "New updates will appear here."
            : canManage
              ? "No active announcements. Add one to highlight an offer, partner, or deadline."
              : "No announcements right now. New updates from your team will appear here."}
        </div>
      ) : (
        <div className="relative">
          {imageOnly ? (
            ad.linkUrl ? (
              <a href={ad.linkUrl} target="_blank" rel="noreferrer" aria-label={ad.title} className="block">
                <AdImage ad={ad} className="h-40 sm:h-64" />
              </a>
            ) : (
              <AdImage ad={ad} className="h-40 sm:h-64" />
            )
          ) : (
            <AdImage ad={ad} className={variant === "hero" ? "h-36 sm:h-60" : "h-28"} />
          )}
          {!imageOnly && (
            <div className="space-y-2 p-3 sm:space-y-3 sm:p-4">
              <div>
                <p aria-live="polite" className="text-sm font-semibold">{ad.title}</p>
                {ad.body && <p className="mt-1 text-xs leading-5 text-ink-muted">{ad.body}</p>}
              </div>
              {ad.linkUrl && (
                <a
                  href={ad.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                >
                  {ad.ctaLabel || "Learn more"}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
          {items.length > 1 &&
            (imageOnly ? (
              <>
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label="Previous announcement"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-navy-950/55 p-2 text-white transition hover:bg-navy-950/80"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => move(1)}
                  aria-label="Next announcement"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-navy-950/55 p-2 text-white transition hover:bg-navy-950/80"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="flex items-center justify-between border-t border-line px-3 py-2 dark:border-navy-700">
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label="Previous announcement"
                  className="rounded-md p-1.5 text-ink-muted hover:bg-canvas-subtle dark:hover:bg-navy-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-ink-muted">
                    {index + 1} of {items.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => move(1)}
                  aria-label="Next announcement"
                  className="rounded-md p-1.5 text-ink-muted hover:bg-canvas-subtle dark:hover:bg-navy-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ))}
        </div>
      )}
      {canManage && (
        <Dialog open={manageOpen} onClose={() => setManageOpen(false)} title="Manage dashboard announcements" wide>
          <AdvertisementManager
            initialAds={allItems}
            headingLevel="h3"
            onChange={(next) => {
              setAllItems(next);
              setIndex(0);
            }}
          />
        </Dialog>
      )}
    </aside>
  );
}

function AdImage({ ad, className }: { ad: DashboardAd; className: string }) {
  const src = adImageSrc(ad);
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={ad.title} className={`w-full object-cover ${className}`} />
  ) : (
    <div className={`bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 ${className}`} />
  );
}
