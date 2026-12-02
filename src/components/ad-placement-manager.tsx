"use client";

import { useState } from "react";
import type { AdPlacementConfig, AdPlacementKey, AdProvider, AdFormat } from "@/lib/ad-placements";
import { adPlacementDefinitions } from "@/lib/ad-placement-definitions";

export function AdPlacementManager({ initial }: { initial: AdPlacementConfig[] }) {
  const [items, setItems] = useState(initial);
  const [busyKey, setBusyKey] = useState<AdPlacementKey | null>(null);
  const [notice, setNotice] = useState("");
  const save = async (config: AdPlacementConfig) => {
    setBusyKey(config.key); setNotice("");
    try {
      const response = await fetch("/api/ad-placements", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(config) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save placement");
      setItems((current) => current.map((item) => item.key === config.key ? config : item)); setNotice(`${adPlacementDefinitions.find((item) => item.key === config.key)?.label} saved.`);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save placement"); }
    finally { setBusyKey(null); }
  };
  const change = (key: AdPlacementKey, patch: Partial<AdPlacementConfig>) => setItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
  return <div className="space-y-8">
    <p className="text-sm text-ink-muted">Detail placements are ready to configure. List page placements start disabled and can be switched on independently. Ad code runs inside an isolated sandbox on the public site.</p>
    {notice && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{notice}</p>}
    {Array.from(new Set(adPlacementDefinitions.map((item) => item.group))).map((group) => <section key={group} className="space-y-4"><div><h2 className="text-lg font-semibold">{group}</h2><p className="text-sm text-ink-muted">{group === "Optional list page placements" ? "Control visibility independently on catalog pages." : "Shown on the corresponding content detail page when configured."}</p></div>
      <div className="grid gap-4">{adPlacementDefinitions.filter((definition) => definition.group === group).map((definition) => {
        const config = items.find((item) => item.key === definition.key)!;
        return <article key={config.key} className="space-y-4 rounded-xl border border-border bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><h3 className="font-semibold">{definition.label}</h3><p className="mt-1 text-sm text-ink-muted">{definition.position} · suggested desktop {config.desktopSize}, mobile {config.mobileSize}</p></div><label className="inline-flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={config.enabled} onChange={(event) => change(config.key, { enabled: event.target.checked })} /> Enabled</label></div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium">Provider<select className="field-control mt-1" value={config.provider} onChange={(event) => change(config.key, { provider: event.target.value as AdProvider })}><option value="ADSENSE">Google AdSense</option><option value="ADSTERRA">Adsterra</option></select></label>
            {config.provider === "ADSENSE" ? <label className="text-sm font-medium">AdSense slot ID<input className="field-control mt-1" value={config.adsenseSlot} maxLength={40} onChange={(event) => change(config.key, { adsenseSlot: event.target.value })} placeholder="Example: 1234567890" /></label> : <label className="text-sm font-medium">Adsterra format<select className="field-control mt-1" value={config.format} onChange={(event) => change(config.key, { format: event.target.value as AdFormat })}><option value="BANNER">Banner</option><option value="NATIVE">Native</option><option value="POPUNDER">Popunder</option></select></label>}
          </div>
          {config.provider === "ADSTERRA" && <div className="grid gap-4 md:grid-cols-2"><label className="text-sm font-medium">{config.format === "POPUNDER" ? "Popunder code" : "Desktop Adsterra code"}<textarea className="field-control mt-1 min-h-32 font-mono text-xs" maxLength={32000} value={config.desktopCode} onChange={(event) => change(config.key, { desktopCode: event.target.value })} placeholder="Paste the complete code supplied for this placement" /><span className="mt-1 block text-xs font-normal text-ink-muted">{config.format === "POPUNDER" ? "Loads from the page head only on this placement’s enabled page type." : "Use a separate Adsterra code for each placement."}</span></label>{config.format !== "POPUNDER" && <label className="text-sm font-medium">Mobile Adsterra code<textarea className="field-control mt-1 min-h-32 font-mono text-xs" maxLength={32000} value={config.mobileCode} onChange={(event) => change(config.key, { mobileCode: event.target.value })} placeholder="Paste a mobile-specific code, if supplied" /></label>}</div>}
          {config.provider === "ADSTERRA" && config.format !== "POPUNDER" && <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={config.useSameCodeOnMobile} onChange={(event) => change(config.key, { useSameCodeOnMobile: event.target.checked })} /> Reuse desktop code on mobile (responsive/native units)</label>}
          {(config.provider === "ADSENSE" || config.format !== "POPUNDER") && <div className="grid gap-4 md:grid-cols-2"><label className="text-sm font-medium">Desktop size<input className="field-control mt-1" list={`ad-size-presets-${config.key}`} value={config.desktopSize} pattern="[0-9]{2,4}x[0-9]{2,4}" onChange={(event) => change(config.key, { desktopSize: event.target.value })} /><span className="mt-1 block text-xs font-normal text-ink-muted">Choose a common size or enter width × height, for example 970x250.</span></label><label className="text-sm font-medium">Mobile size<input className="field-control mt-1" list={`ad-size-presets-${config.key}`} value={config.mobileSize} pattern="[0-9]{2,4}x[0-9]{2,4}" onChange={(event) => change(config.key, { mobileSize: event.target.value })} /></label><datalist id={`ad-size-presets-${config.key}`}><option value="728x90" /><option value="970x90" /><option value="970x250" /><option value="300x250" /><option value="300x600" /><option value="160x600" /><option value="320x50" /><option value="320x100" /></datalist></div>}
          {config.provider === "ADSENSE" && <p className="text-xs text-ink-muted">AdSense publisher client comes from the website’s existing NEXT_PUBLIC_ADSENSE_CLIENT setting.</p>}
          <button type="button" className="btn-primary" disabled={busyKey === config.key || (config.enabled && config.provider === "ADSENSE" && !config.adsenseSlot) || (config.enabled && config.provider === "ADSTERRA" && (!config.desktopCode || (config.format !== "POPUNDER" && !config.mobileCode && !config.useSameCodeOnMobile)))} onClick={() => void save(config)}>{busyKey === config.key ? "Saving…" : "Save placement"}</button>
        </article>;
      })}</div></section>)}
    <p className="text-xs leading-5 text-ink-muted">Use one Popunder code per page type. Popunder scripts load only when an enabled placement matches the current page. Adsterra’s optional publisher statistics API would require a server-side API key.</p>
  </div>;
}
