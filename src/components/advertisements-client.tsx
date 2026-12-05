"use client";

import { useState } from "react";
import { AdvertisementManager, type DashboardAd } from "@/components/advertisement-manager";
import { DashboardAdRail } from "@/components/dashboard-ad-rail";

/**
 * Holds the advertisement list once so the editor and the live preview never
 * disagree: saving, pausing or deleting updates both immediately.
 */
export function AdvertisementsClient({ initialAds }: { initialAds: DashboardAd[] }) {
  const [ads, setAds] = useState(initialAds);
  const [audience, setAudience] = useState<"STUDENT" | "AGENCY">("STUDENT");
  const previewAds = ads.filter(({ targetRoles }) => targetRoles.length === 0 || targetRoles.includes(audience));

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <AdvertisementManager initialAds={ads} onChange={setAds} />
      </div>
      <aside className="min-w-0 space-y-3 xl:sticky xl:top-20 xl:h-fit">
        <div>
          <h2 className="text-sm font-semibold">Preview</h2>
          <p className="text-xs text-ink-muted">Preview the active campaigns and the empty state each audience sees.</p>
        </div>
        <label className="grid gap-1 text-xs font-semibold">Preview audience
          <select className="min-h-10 rounded-lg border border-line-strong bg-white px-2 text-sm dark:bg-navy-900" value={audience} onChange={(event) => setAudience(event.target.value === "AGENCY" ? "AGENCY" : "STUDENT")}>
            <option value="STUDENT">Student</option><option value="AGENCY">Agency</option>
          </select>
        </label>
        <DashboardAdRail key={audience} ads={previewAds} variant={audience === "STUDENT" ? "student" : "hero"} />
      </aside>
    </div>
  );
}
