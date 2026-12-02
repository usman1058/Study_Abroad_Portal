"use client";

import { useState } from "react";
import type { AdPlacementConfig, AdPlacementKey, AdProvider, AdFormat } from "@/lib/ad-placements";
import { adPlacementDefinitions } from "@/lib/ad-placement-definitions";

const sizePresets = ["728x90", "970x90", "970x250", "300x250", "300x600", "160x600", "320x50", "320x100"];

export function AdPlacementManager({ initial }: { initial: AdPlacementConfig[] }) {
  const [items, setItems] = useState(initial);
  const [savedItems, setSavedItems] = useState(initial);
  const [openKey, setOpenKey] = useState<AdPlacementKey | null>(null);
  const [busyKey, setBusyKey] = useState<AdPlacementKey | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);

  const change = (key: AdPlacementKey, patch: Partial<AdPlacementConfig>) => {
    setItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
  };

  const save = async (config: AdPlacementConfig) => {
    setBusyKey(config.key); setNotice(""); setError(false);
    try {
      const response = await fetch("/api/ad-placements", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(config) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this ad spot.");
      setItems((current) => current.map((item) => item.key === config.key ? config : item));
      setSavedItems((current) => current.map((item) => item.key === config.key ? config : item));
      setNotice(`${adPlacementDefinitions.find((item) => item.key === config.key)?.label} saved.`);
      setOpenKey(null);
    } catch (caught) {
      setError(true); setNotice(caught instanceof Error ? caught.message : "Could not save this ad spot.");
    } finally { setBusyKey(null); }
  };

  const rollback = (key: AdPlacementKey) => {
    const previous = savedItems.find((item) => item.key === key);
    if (previous) change(key, previous);
    setOpenKey(null);
  };

  const detailGroups = Array.from(new Set(adPlacementDefinitions.filter((d) => d.group !== "Optional list page placements").map((d) => d.group)));
  const groups = [...detailGroups, "Optional list page placements"];
  const labelFor = (key: AdPlacementKey) => adPlacementDefinitions.find((definition) => definition.key === key)?.label ?? key;

  return <div className="space-y-7">
    <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Quick setup</p>
      <h2 className="mt-1 text-lg font-bold text-slate-950">Add an ad in four simple steps</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">Choose where it appears, select AdSense or Adsterra, paste the code you received, then save. Your ad won’t appear until its spot is switched on.</p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
        {["1. Choose a spot", "2. Pick a provider", "3. Paste your code", "4. Save and switch on"].map((step) => <span key={step} className="rounded-full border border-blue-100 bg-white px-3 py-2">{step}</span>)}
      </div>
    </section>

    {notice && <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{notice}</p>}

    {groups.map((group) => {
      const definitions = adPlacementDefinitions.filter((item) => item.group === group);
      const optional = group === "Optional list page placements";
      return <section key={group} className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 className="text-lg font-bold text-slate-950">{optional ? "List pages" : group.replace(" pages", " pages")}</h2><p className="mt-1 text-sm text-ink-muted">{optional ? "Optional ads between search results. These are off until you turn them on." : "Ads shown while someone is reading a single page."}</p></div>
          <span className="text-xs font-medium text-slate-500">{definitions.length} ad spots</span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {definitions.map((definition) => {
            const config = items.find((item) => item.key === definition.key)!;
            const saved = savedItems.find((item) => item.key === definition.key)!;
            const isOpen = openKey === config.key;
            const hasCode = config.provider === "ADSENSE" ? Boolean(config.adsenseSlot) : Boolean(config.desktopCode);
            const ready = saved.enabled && hasCode;
            return <article key={config.key} className={`rounded-2xl border bg-white p-4 shadow-sm transition ${isOpen ? "border-blue-300 ring-2 ring-blue-100 md:col-span-2 xl:col-span-3" : "border-slate-200"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><h3 className="font-bold text-slate-900">{definition.label}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{definition.position}</p></div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${ready ? "bg-emerald-50 text-emerald-700" : saved.enabled ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{ready ? "Live" : saved.enabled ? "Needs setup" : "Off"}</span>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <p className="text-xs text-slate-600">{saved.enabled ? `${saved.provider === "ADSENSE" ? "AdSense" : "Adsterra"} · ${saved.format === "POPUNDER" ? "Popunder" : saved.format === "NATIVE" ? "Native" : "Banner"}` : "No ad showing"}</p>
                <button type="button" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={() => { setNotice(""); setOpenKey(isOpen ? null : config.key); }}>{isOpen ? "Close" : saved.enabled || hasCode ? "Edit ad" : "Set up ad"}</button>
              </div>

              {isOpen && <div className="mt-5 border-t border-slate-200 pt-5">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4"><div><p className="font-semibold text-slate-900">Show this ad spot</p><p className="mt-1 text-xs text-slate-500">Turn it off any time to hide the ad.</p></div><button type="button" role="switch" aria-checked={config.enabled} aria-label={`Show ${definition.label}`} onClick={() => change(config.key, { enabled: !config.enabled })} className={`relative h-7 w-12 rounded-full transition ${config.enabled ? "bg-emerald-600" : "bg-slate-300"}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${config.enabled ? "left-6" : "left-1"}`} /></button></div>
                    <label className="block text-sm font-semibold text-slate-800">Ad provider<select className="field-control mt-1.5" value={config.provider} onChange={(event) => change(config.key, { provider: event.target.value as AdProvider })}><option value="ADSTERRA">Adsterra</option><option value="ADSENSE">Google AdSense</option></select></label>
                    {config.provider === "ADSENSE" ? <label className="block text-sm font-semibold text-slate-800">AdSense ad unit ID<input className="field-control mt-1.5" value={config.adsenseSlot} maxLength={40} onChange={(event) => change(config.key, { adsenseSlot: event.target.value })} placeholder="Paste the ad unit ID" /><span className="mt-1.5 block text-xs font-normal text-slate-500">Your AdSense publisher account is already connected to the website.</span></label> : <label className="block text-sm font-semibold text-slate-800">Ad type<select className="field-control mt-1.5" value={config.format} onChange={(event) => change(config.key, { format: event.target.value as AdFormat })}><option value="BANNER">Banner</option><option value="NATIVE">Native</option><option value="POPUNDER">Popunder</option></select></label>}
                    {config.provider === "ADSTERRA" && <label className="block text-sm font-semibold text-slate-800">{config.format === "POPUNDER" ? "Popunder code" : "Desktop ad code"}<textarea className="field-control mt-1.5 min-h-36 font-mono text-xs font-normal" maxLength={32000} value={config.desktopCode} onChange={(event) => change(config.key, { desktopCode: event.target.value })} placeholder="In Adsterra, copy the code for this ad unit and paste it here." /><span className="mt-1.5 block text-xs font-normal leading-5 text-slate-500">Paste the full code Adsterra gave you. Each ad spot needs its own code.</span></label>}
                    {config.provider === "ADSTERRA" && config.format !== "POPUNDER" && <>
                      <label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" className="mt-0.5" checked={config.useSameCodeOnMobile} onChange={(event) => change(config.key, { useSameCodeOnMobile: event.target.checked })} /><span><strong>Use this code on phones too</strong><span className="mt-0.5 block text-xs text-slate-500">Choose this if Adsterra gave you one responsive ad code.</span></span></label>
                      {!config.useSameCodeOnMobile && <label className="block text-sm font-semibold text-slate-800">Phone ad code<textarea className="field-control mt-1.5 min-h-28 font-mono text-xs font-normal" maxLength={32000} value={config.mobileCode} onChange={(event) => change(config.key, { mobileCode: event.target.value })} placeholder="Paste the separate mobile code, if Adsterra supplied one." /></label>}
                    </>}
                    {config.provider === "ADSENSE" && <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-800">Desktop size<input className="field-control mt-1.5" list={`ad-size-${config.key}`} value={config.desktopSize} onChange={(event) => change(config.key, { desktopSize: event.target.value })} placeholder="728x90" /></label><label className="text-sm font-semibold text-slate-800">Phone size<input className="field-control mt-1.5" list={`ad-size-${config.key}`} value={config.mobileSize} onChange={(event) => change(config.key, { mobileSize: event.target.value })} placeholder="320x50" /></label><datalist id={`ad-size-${config.key}`}>{sizePresets.map((size) => <option key={size} value={size} />)}</datalist></div>}
                    {config.provider === "ADSTERRA" && config.format !== "POPUNDER" && <div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-800">Desktop size<input className="field-control mt-1.5" list={`ad-size-${config.key}`} value={config.desktopSize} onChange={(event) => change(config.key, { desktopSize: event.target.value })} placeholder="728x90" /></label><label className="text-sm font-semibold text-slate-800">Phone size<input className="field-control mt-1.5" list={`ad-size-${config.key}`} value={config.mobileSize} onChange={(event) => change(config.key, { mobileSize: event.target.value })} placeholder="320x50" /></label><datalist id={`ad-size-${config.key}`}>{sizePresets.map((size) => <option key={size} value={size} />)}</datalist></div>}
                  </div>
                  <aside className="h-fit rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700"><p className="font-bold text-slate-900">Where this ad appears</p><p className="mt-1">{definition.position}</p><div className="my-3 border-t border-slate-200" /><p className="text-xs text-slate-600">{config.format === "POPUNDER" && config.provider === "ADSTERRA" ? "Popunder scripts are loaded for this page type when the ad spot is on." : `Suggested sizes: ${config.desktopSize} on desktop · ${config.mobileSize} on phones.`}</p>{optional && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">List page ads are optional. Keep this off until you’re ready to show ads between results.</p>}</aside>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                  <p className="text-xs text-slate-500">{config.enabled && (config.provider === "ADSENSE" ? !config.adsenseSlot : !config.desktopCode || (config.format !== "POPUNDER" && !config.mobileCode && !config.useSameCodeOnMobile)) ? "Add the required ad code before saving this spot as on." : "Your change takes effect on the website after saving."}</p>
                  <div className="flex gap-2"><button type="button" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100" onClick={() => rollback(config.key)}>Cancel</button><button type="button" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50" disabled={busyKey === config.key || (config.enabled && config.provider === "ADSENSE" && !config.adsenseSlot) || (config.enabled && config.provider === "ADSTERRA" && (!config.desktopCode || (config.format !== "POPUNDER" && !config.mobileCode && !config.useSameCodeOnMobile)))} onClick={() => void save(config)}>{busyKey === config.key ? "Saving…" : "Save ad spot"}</button></div>
                </div>
              </div>}
            </article>;
          })}
        </div>
      </section>;
    })}
    <p className="rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-600">AdSense stays available alongside Adsterra. The optional Adsterra statistics connection is not needed to show ads.</p>
  </div>;
}
