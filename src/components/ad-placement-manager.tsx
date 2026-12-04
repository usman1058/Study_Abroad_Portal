"use client";

import Link from "next/link";
import { useState } from "react";
import type { AdPlacementConfig, AdPlacementKey, AdProvider, AdFormat } from "@/lib/ad-placements";
import { adPlacementDefinitions } from "@/lib/ad-placement-definitions";
import { adsterraFormatLabels, type AdsterraUnit } from "@/lib/ad-unit-definitions";

type AiSuggestion = { key: AdPlacementKey; desktopUnitId: string | null; mobileUnitId: string | null; reason: string };
type AiReply = { answer: string; suggestions: AiSuggestion[] };
const samePhoneUnit = "__same__";
const hidePhoneUnit = "__hide__";

function safeToReuseOnPhone(unit?: AdsterraUnit) {
  if (!unit) return false;
  if (unit.format === "NATIVE" || unit.format === "SMARTLINK") return true;
  const [width, height] = unit.size.split("x").map(Number);
  return width > 0 && height > 0 && width <= 320 && height <= 300;
}

export function AdPlacementManager({ initial, units }: { initial: AdPlacementConfig[]; units: AdsterraUnit[] }) {
  const [items, setItems] = useState(initial);
  const [savedItems, setSavedItems] = useState(initial);
  const [pageFilter, setPageFilter] = useState("All pages");
  const [openKey, setOpenKey] = useState<AdPlacementKey | null>(null);
  const [busyKey, setBusyKey] = useState<AdPlacementKey | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [question, setQuestion] = useState("");
  const [aiReply, setAiReply] = useState<AiReply | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");

  const change = (key: AdPlacementKey, patch: Partial<AdPlacementConfig>) => setItems((current) => current.map((item) => item.key === key ? { ...item, ...patch } : item));
  const save = async (config: AdPlacementConfig) => {
    setBusyKey(config.key); setNotice(""); setError(false);
    try {
      const response = await fetch("/api/ad-placements", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(config) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this ad spot.");
      const saved = result.data as AdPlacementConfig;
      setItems((current) => current.map((item) => item.key === saved.key ? saved : item));
      setSavedItems((current) => current.map((item) => item.key === saved.key ? saved : item));
      setNotice(`${adPlacementDefinitions.find((item) => item.key === saved.key)?.label} saved.`); setOpenKey(null);
    } catch (caught) { setError(true); setNotice(caught instanceof Error ? caught.message : "Could not save this ad spot."); }
    finally { setBusyKey(null); }
  };
  const rollback = (key: AdPlacementKey) => { const previous = savedItems.find((item) => item.key === key); if (previous) change(key, previous); setOpenKey(null); };
  const setUnit = (key: AdPlacementKey, id: string, device: "desktop" | "mobile") => {
    const unit = units.find((item) => item.id === id && item.active);
    const config = items.find((item) => item.key === key);
    if (!config) return;
    if (device === "mobile") {
      change(key, { mobileUnitId: id, mobileSize: unit?.size || config.mobileSize, useSameCodeOnMobile: false });
      return;
    }
    const phoneUnit = unit?.format === "BANNER" ? units.find((candidate) => candidate.active && candidate.format === "BANNER" && candidate.size === "320x50") : undefined;
    const reuseOnPhone = !phoneUnit && safeToReuseOnPhone(unit);
    change(key, {
      provider: "ADSTERRA", format: unit?.format ?? "BANNER", unitId: id, mobileUnitId: phoneUnit?.id ?? "",
      desktopCode: "", mobileCode: "", useSameCodeOnMobile: reuseOnPhone,
      desktopSize: unit?.size || config.desktopSize, mobileSize: config.mobileSize,
    });
  };
  const askAi = async () => {
    setAiBusy(true); setAiError(""); setAiReply(null);
    try {
      const response = await fetch("/api/ad-placements/suggest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The AI could not help with ad setup.");
      setAiReply(result.data as AiReply);
    } catch (caught) { setAiError(caught instanceof Error ? caught.message : "The AI could not help with ad setup."); }
    finally { setAiBusy(false); }
  };
  const applyAiSuggestion = (suggestion: AiSuggestion) => {
    if (!suggestion.desktopUnitId) return;
    const unit = units.find((item) => item.id === suggestion.desktopUnitId && item.active);
    const mobileUnit = suggestion.mobileUnitId ? units.find((item) => item.id === suggestion.mobileUnitId && item.active) : undefined;
    if (!unit) return;
    change(suggestion.key, {
      provider: "ADSTERRA", format: unit.format, unitId: unit.id, mobileUnitId: mobileUnit?.id ?? "",
      desktopCode: "", mobileCode: "", useSameCodeOnMobile: !mobileUnit && safeToReuseOnPhone(unit),
      desktopSize: unit.size || "300x250", mobileSize: mobileUnit?.size || unit.size || "300x250",
    });
    setOpenKey(suggestion.key); setNotice("AI suggestion added to the editor. Review it and save when ready."); setError(false);
  };

  const detailGroups = Array.from(new Set(adPlacementDefinitions.filter((item) => item.group !== "Optional list page placements").map((item) => item.group)));
  const groups = [...detailGroups, "Optional list page placements"];
  const activeUnits = units.filter((unit) => unit.active);
  const hasUnitSetup = activeUnits.length > 0;

  return <div className="space-y-7">
    <nav aria-label="Website ad settings" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3"><Link href="/advertisements/units" className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Ad code library</Link><span aria-current="page" className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-bold text-blue-800">Page placements</span></nav>

    <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Two simple steps</p>
      <h2 className="mt-1 text-lg font-bold text-slate-950">Save your ad codes, then choose where they show</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">Add each Adsterra format and banner size once in the library. Then assign the right unit to a page spot here. AdSense is still available too.</p>
      <div className="mt-4 flex flex-wrap gap-2"><Link href="/advertisements/units" className="inline-flex min-h-10 items-center rounded-lg bg-white px-4 text-sm font-bold text-blue-800 shadow-sm ring-1 ring-blue-100">1 · Add ad codes to library</Link><span className="inline-flex min-h-10 items-center rounded-lg border border-blue-100 bg-blue-50 px-4 text-sm font-bold text-slate-500">2 · Assign to a page spot below</span></div>
    </section>

    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><summary className="cursor-pointer font-bold text-slate-950">Size guide and recommended layout</summary><p className="mt-1 text-sm text-slate-600">Keep the page readable and begin with just one or two placements.</p><div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-500">Wide content area</p><p className="mt-1 text-sm font-bold text-slate-900">728 × 90 desktop</p><p className="text-xs text-slate-600">Pair with 320 × 50 on phones.</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-500">Sidebar</p><p className="mt-1 text-sm font-bold text-slate-900">300 × 250</p><p className="text-xs text-slate-600">A compact rectangle that fits a narrower column.</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-500">Less intrusive option</p><p className="mt-1 text-sm font-bold text-slate-900">Native banner</p><p className="text-xs text-slate-600">Use where it sits naturally between article sections.</p></div></div><p className="mt-3 text-xs leading-5 text-slate-500">Popunder and Social Bar are page-level formats. Keep them off unless you specifically want those experiences.</p></details>

    <details className="rounded-2xl border border-violet-200 bg-violet-50 p-5"><summary className="cursor-pointer font-bold text-violet-900">Ask AI for help choosing ads</summary>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">Optional AI helper</p><h2 className="mt-1 text-lg font-bold text-slate-950">Get help choosing your ad units</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Ask for a layout suggestion or ask a question. AI can only recommend saved, active units; it never changes your live settings by itself.</p></div><span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-violet-800 shadow-sm">Uses your Blog AI connection</span></div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row"><input aria-label="Question about ad placements" className="field-control flex-1 bg-white" maxLength={1000} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !aiBusy) void askAi(); }} placeholder="Ask a question, or leave blank for layout suggestions" /><button type="button" className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-800 disabled:opacity-50" disabled={aiBusy} onClick={() => void askAi()}>{aiBusy ? "Thinking…" : question.trim() ? "Ask AI" : "Suggest placements"}</button></div>
      {aiError && <p role="alert" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{aiError}{aiError.includes("Settings → Blog AI") && <> <Link className="font-bold underline" href="/blog/settings">Open Blog AI settings</Link></>}</p>}
      {aiReply && <div className="mt-4 space-y-3 rounded-xl border border-violet-100 bg-white p-4"><p className="text-sm leading-6 text-slate-700">{aiReply.answer}</p>{aiReply.suggestions.length > 0 && <div className="grid gap-3 md:grid-cols-2">{aiReply.suggestions.map((suggestion) => { const definition = adPlacementDefinitions.find((item) => item.key === suggestion.key); const desktopUnit = units.find((unit) => unit.id === suggestion.desktopUnitId); const mobileUnit = units.find((unit) => unit.id === suggestion.mobileUnitId); return <article key={suggestion.key} className="rounded-xl border border-slate-200 p-3"><p className="font-bold text-slate-900">{definition?.label ?? suggestion.key}</p><p className="mt-1 text-xs font-semibold text-blue-800">{desktopUnit ? `${desktopUnit.name}${mobileUnit ? ` · phone: ${mobileUnit.name}` : ""}` : "No matching saved unit"}</p><p className="mt-2 text-sm leading-5 text-slate-600">{suggestion.reason}</p>{desktopUnit && <button type="button" className="mt-3 rounded-lg border border-violet-200 px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-50" onClick={() => applyAiSuggestion(suggestion)}>Review this suggestion</button>}</article>; })}</div>}</div>}
    </details>

    {notice && <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{notice}</p>}

    <nav aria-label="Choose page category" className="flex flex-wrap gap-2">{["All pages", ...groups].map((group) => <button key={group} type="button" aria-pressed={pageFilter === group} onClick={() => setPageFilter(group)} className={`rounded-lg px-4 py-3 text-sm font-semibold ${pageFilter === group ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-700"}`}>{group === "Optional list page placements" ? "List pages" : group}</button>)}</nav>
    {groups.filter((group) => pageFilter === "All pages" || pageFilter === group).map((group) => {
      const definitions = adPlacementDefinitions.filter((item) => item.group === group);
      const optional = group === "Optional list page placements";
      return <section key={group} className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-lg font-bold text-slate-950">{optional ? "List pages" : group}</h2><p className="mt-1 text-sm text-ink-muted">{optional ? "Optional ads between search results. These start off and only show when enabled." : "Choose an ad unit for each spot on a detail page."}</p></div><span className="text-xs font-medium text-slate-500">{definitions.length} spots</span></div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {definitions.map((definition) => {
            const config = items.find((item) => item.key === definition.key)!;
            const saved = savedItems.find((item) => item.key === definition.key)!;
            const unit = units.find((item) => item.id === config.unitId);
            const savedUnit = units.find((item) => item.id === saved.unitId);
            const isOpen = openKey === config.key;
            const hasCode = config.provider === "ADSENSE" ? Boolean(config.adsenseSlot) : config.unitId ? Boolean(unit?.active) : Boolean(config.desktopCode);
            const ready = saved.enabled && (saved.provider === "ADSENSE" ? Boolean(saved.adsenseSlot) : saved.unitId ? Boolean(savedUnit?.active) : Boolean(saved.desktopCode));
            const formatName = saved.provider === "ADSENSE" ? "Google AdSense" : adsterraFormatLabels[savedUnit?.format ?? saved.format];
            const mobileOptions = activeUnits.filter((candidate) => (candidate.format === "BANNER" || candidate.format === "NATIVE") && candidate.format === unit?.format);
            return <article key={config.key} className={`rounded-2xl border bg-white p-4 shadow-sm transition ${isOpen ? "border-blue-300 ring-2 ring-blue-100 md:col-span-2 xl:col-span-3" : "border-slate-200"}`}>
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-bold text-slate-900">{definition.label}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{definition.position}</p></div><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${ready ? "bg-emerald-50 text-emerald-700" : saved.enabled ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{ready ? "Enabled" : saved.enabled ? "Needs setup" : "Off"}</span></div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><p className="truncate pr-2 text-xs text-slate-600">{saved.enabled ? `${formatName}${savedUnit ? ` · ${savedUnit.name}` : ""}` : "No ad showing"}</p><button type="button" className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50" onClick={() => { setNotice(""); setOpenKey(isOpen ? null : config.key); }}>{isOpen ? "Close" : saved.enabled || hasCode ? "Edit spot" : "Choose ad"}</button></div>

              {isOpen && <div className="mt-5 border-t border-slate-200 pt-5"><div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]"><div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4"><div><p className="font-semibold text-slate-900">Show ads in this spot</p><p className="mt-1 text-xs text-slate-500">This will take effect after you save.</p></div><button type="button" role="switch" aria-checked={config.enabled} aria-label={`Show ${definition.label}`} onClick={() => change(config.key, { enabled: !config.enabled })} className={`relative h-7 w-12 rounded-full transition ${config.enabled ? "bg-emerald-600" : "bg-slate-300"}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${config.enabled ? "left-6" : "left-1"}`} /></button></div>
                <label className="block text-sm font-semibold text-slate-800">Ad source<select className="field-control mt-1.5" value={config.provider} onChange={(event) => { const provider = event.target.value as AdProvider; change(config.key, { provider, unitId: "", mobileUnitId: "", ...(provider === "ADSENSE" ? { desktopCode: "", mobileCode: "" } : {}) }); }}><option value="ADSTERRA">Saved Adsterra unit</option><option value="ADSENSE">Google AdSense</option></select></label>
                {config.provider === "ADSENSE" ? <div className="space-y-4"><label className="block text-sm font-semibold text-slate-800">AdSense ad unit ID<input className="field-control mt-1.5" value={config.adsenseSlot} maxLength={40} onChange={(event) => change(config.key, { adsenseSlot: event.target.value })} placeholder="Paste the ad unit ID" /></label><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-800">Desktop size<input className="field-control mt-1.5" list={`ad-size-${config.key}`} value={config.desktopSize} onChange={(event) => change(config.key, { desktopSize: event.target.value })} placeholder="728x90" /></label><label className="text-sm font-semibold text-slate-800">Phone size<input className="field-control mt-1.5" list={`ad-size-${config.key}`} value={config.mobileSize} onChange={(event) => change(config.key, { mobileSize: event.target.value })} placeholder="320x50" /></label><datalist id={`ad-size-${config.key}`}>{["728x90", "970x90", "970x250", "300x250", "300x600", "160x600", "320x50", "320x100"].map((size) => <option key={size} value={size} />)}</datalist></div><p className="text-xs text-slate-500">AdSense continues to use your website’s existing publisher account.</p></div> : <div className="space-y-4"><label className="block text-sm font-semibold text-slate-800">Desktop ad unit<select className="field-control mt-1.5" value={config.unitId} onChange={(event) => setUnit(config.key, event.target.value, "desktop")}><option value="">Choose a saved unit</option>{activeUnits.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name} · {adsterraFormatLabels[candidate.format]}{candidate.size ? ` · ${candidate.size}` : ""}{candidate.legacy ? " · existing code" : ""}</option>)}</select></label>
                  {unit && (unit.format === "BANNER" || unit.format === "NATIVE") && <><label className="block text-sm font-semibold text-slate-800">Phone ad display<select className="field-control mt-1.5" value={config.mobileUnitId || (config.useSameCodeOnMobile ? samePhoneUnit : hidePhoneUnit)} onChange={(event) => { const value = event.target.value; if (value === samePhoneUnit) change(config.key, { mobileUnitId: "", useSameCodeOnMobile: true }); else if (value === hidePhoneUnit) change(config.key, { mobileUnitId: "", useSameCodeOnMobile: false }); else setUnit(config.key, value, "mobile"); }}><option value={samePhoneUnit}>Use the same code on phones</option><option value={hidePhoneUnit}>Hide this ad on phones</option>{mobileOptions.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name} · {candidate.size || "Responsive"}</option>)}</select><span className="mt-1.5 block text-xs font-normal text-slate-500">Adsterra’s 320 × 50 banner is a good companion for a wide desktop banner.</span></label><div className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">Desktop: {unit.size || "Flexible"}{config.mobileUnitId && units.find((candidate) => candidate.id === config.mobileUnitId) ? ` · Phone: ${units.find((candidate) => candidate.id === config.mobileUnitId)?.size || "Flexible"}` : config.useSameCodeOnMobile ? " · Same code on phones" : " · Hidden on phones"}</div></>}
                  {!hasUnitSetup && <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-700"><p className="font-semibold">Add your Adsterra code first</p><p className="mt-1 text-xs leading-5 text-slate-500">Save each banner size or format in the library. It will appear here as an option.</p><Link href="/advertisements/units" className="mt-3 inline-flex rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white">Open ad code library</Link></div>}</div>}
                </div><aside className="h-fit rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700"><p className="font-bold text-slate-900">Where this ad appears</p><p className="mt-1">{definition.position}</p><div className="my-3 border-t border-slate-200" /><p className="text-xs text-slate-600">{unit && ["POPUNDER", "SOCIAL_BAR"].includes(unit.format) ? `${adsterraFormatLabels[unit.format]} is a page-level format, so it won’t take up this content area. Use only one page-level unit per page type.` : unit ? `${unit.name}${config.mobileUnitId ? ` plus ${units.find((candidate) => candidate.id === config.mobileUnitId)?.name ?? "a phone unit"} on phones.` : " will be used here."}` : "Choose a unit that fits this area. You can change it at any time."}</p>{optional && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">List page ads are optional. Keep this off until you’re ready to show ads between results.</p>}</aside></div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4"><p className="text-xs text-slate-500">{config.enabled && (config.provider === "ADSENSE" ? !config.adsenseSlot : !config.unitId && !config.desktopCode) ? "Choose an ad unit or add your AdSense ID before saving this spot as on." : "AI suggestions and edits only go live after you save this spot."}</p><div className="flex gap-2"><button type="button" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100" onClick={() => rollback(config.key)}>Cancel</button><button type="button" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50" disabled={busyKey === config.key || (config.enabled && config.provider === "ADSENSE" && !config.adsenseSlot) || (config.enabled && config.provider === "ADSTERRA" && !config.unitId && !config.desktopCode)} onClick={() => void save(config)}>{busyKey === config.key ? "Saving…" : "Save placement"}</button></div></div>
              </div>}
            </article>;
          })}
        </div>
      </section>;
    })}
    <p className="rounded-xl bg-slate-50 p-4 text-xs leading-5 text-slate-600">Only ad codes assigned to an enabled spot are sent to the public website. AdSense stays available beside your Adsterra library.</p>
  </div>;
}
