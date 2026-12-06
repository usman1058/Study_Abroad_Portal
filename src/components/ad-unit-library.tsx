"use client";

import Link from "next/link";
import { useState } from "react";
import { adsterraBannerSizes, adsterraFormatLabels, adsterraFormats, type AdsterraFormat, type AdsterraUnit } from "@/lib/ad-unit-definitions";
import { ConfirmRemoval } from "@/components/ui/confirm-removal";
import { Dialog } from "@/components/ui/dialog";

type UnitDraft = { id?: string; name: string; format: AdsterraFormat; size: string; code: string; active: boolean };
const blankDraft = (): UnitDraft => ({ name: "", format: "BANNER", size: "728x90", code: "", active: true });

export function AdUnitLibrary({ initial }: { initial: AdsterraUnit[] }) {
  const [units, setUnits] = useState(initial);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<UnitDraft>(blankDraft);
  const [editing, setEditing] = useState(false);
  const [removal, setRemoval] = useState<AdsterraUnit>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<"ALL" | AdsterraFormat>("ALL");

  const openNew = () => { setDraft(blankDraft()); setError(false); setNotice(""); setEditing(true); };
  const openEdit = (unit: AdsterraUnit) => { setDraft({ id: unit.id, name: unit.name, format: unit.format, size: unit.size, code: unit.code, active: unit.active }); setError(false); setNotice(""); setEditing(true); };
  const save = async () => {
    setBusy(true); setNotice(""); setError(false);
    try {
      const response = await fetch("/api/ad-units", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save this ad unit.");
      const unit = result.data as AdsterraUnit;
      setUnits((current) => [unit, ...current.filter((item) => item.id !== unit.id)]);
      setNotice(`${unit.name} saved to your ad library.`); setEditing(false);
    } catch (caught) { setError(true); setNotice(caught instanceof Error ? caught.message : "Could not save this ad unit."); }
    finally { setBusy(false); }
  };
  const remove = async (unit: AdsterraUnit) => {
    setBusy(true);
    setNotice(""); setError(false);
    try {
      const response = await fetch("/api/ad-units", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: unit.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete this ad unit.");
      setUnits((current) => current.filter((item) => item.id !== unit.id)); setNotice(`${unit.name} deleted.`); setRemoval(undefined);
    } catch (caught) { setError(true); setNotice(caught instanceof Error ? caught.message : "Could not delete this ad unit."); }
    finally { setBusy(false); }
  };
  const formatChange = (format: AdsterraFormat) => setDraft((current) => ({ ...current, format, size: format === "BANNER" ? "728x90" : "" }));
  const shown = units.filter((unit) => (filter === "ALL" || unit.format === filter) && `${unit.name} ${unit.size} ${adsterraFormatLabels[unit.format]}`.toLowerCase().includes(search.toLowerCase()));

  return <div className="space-y-6">
    <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Your ad library</p>
      <h2 className="mt-1 text-lg font-bold text-slate-950">Save each Adsterra code once</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">Create one entry for every banner size or ad type. Then assign those saved units to the places where they should appear.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3"><div className="rounded-xl border border-blue-100 bg-white p-3"><p className="text-xs font-semibold text-slate-500">Banner sizes</p><p className="mt-1 text-sm font-bold text-slate-900">6 standard sizes</p></div><div className="rounded-xl border border-blue-100 bg-white p-3"><p className="text-xs font-semibold text-slate-500">Other formats</p><p className="mt-1 text-sm font-bold text-slate-900">Native, Popunder, Social Bar, Smartlink</p></div><div className="rounded-xl border border-blue-100 bg-white p-3"><p className="text-xs font-semibold text-slate-500">Saved units</p><p className="mt-1 text-sm font-bold text-slate-900">{units.length} {units.length === 1 ? "unit" : "units"}</p></div></div>
    </section>

    {notice && !editing && !removal && <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>{notice}</p>}

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-slate-950">Ad units</h2><p className="mt-1 text-sm text-slate-500">Codes are stored privately and only sent to the website when assigned to an active spot.</p></div><button type="button" className="rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-800" onClick={openNew}>Add ad code</button></div>
      <label className="mt-4 block text-sm font-semibold text-slate-800">Find an ad unit<input className="field-control mt-1" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, format or size" /></label><div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter ad units">{(["ALL", ...adsterraFormats] as const).map((format) => <button type="button" key={format} aria-pressed={filter === format} onClick={() => setFilter(format)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${filter === format ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{format === "ALL" ? `All (${units.length})` : adsterraFormatLabels[format]}</button>)}</div>
      {shown.length ? <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map((unit) => <article key={unit.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{unit.name}</h3><p className="mt-1 text-xs font-medium text-slate-500">{adsterraFormatLabels[unit.format]}{unit.size ? ` · ${unit.size}` : ""}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${unit.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{unit.active ? "Available" : "Paused"}</span></div>{unit.legacy && <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs leading-5 text-amber-900">This code was already set on a page. Edit and save it here to add it to your reusable library.</p>}<Link href="/advertisements/placements" className="mt-3 block rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-800 hover:underline">Choose where this ad appears →</Link><div className="mt-3 flex justify-end gap-2"><button type="button" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50" onClick={() => openEdit(unit)}>Edit</button><button type="button" className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50" onClick={() => { setNotice(""); setError(false); setRemoval(unit); }}>Delete</button></div></article>)}</div> : <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center"><p className="font-semibold text-slate-800">{units.length ? "No ad units in this format yet" : "Your ad library is empty"}</p><p className="mt-1 text-sm text-slate-500">Add the code from your Adsterra dashboard, then assign it to a page spot.</p>{!units.length && <button type="button" className="mt-4 rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-bold text-white" onClick={openNew}>Add your first ad code</button>}</div>}
    </section>

    <ConfirmRemoval name={removal?.name} detail="This removes the unit from the library. Review any website placement that uses this unit." busy={busy} error={error ? notice : undefined} onClose={() => setRemoval(undefined)} onConfirm={() => { if (removal) void remove(removal); }} />
    <Dialog open={editing} onClose={() => setEditing(false)} dismissible={!busy} title={draft.id ? "Edit saved ad unit" : "Add an Adsterra unit"} wide>
      <div className="space-y-4">{error && notice && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{notice}</p>}
        <p className="text-sm leading-6 text-slate-600">Copy the code from your Adsterra publisher dashboard. Create separate banner units for each size you plan to use.</p>
        <label className="block text-sm font-semibold text-slate-800">Name this unit<input autoFocus className="field-control mt-1.5" maxLength={100} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Example: Scholarship sidebar banner" /></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold text-slate-800">Ad format<select className="field-control mt-1.5" value={draft.format} onChange={(event) => formatChange(event.target.value as AdsterraFormat)}>{adsterraFormats.map((format) => <option key={format} value={format}>{adsterraFormatLabels[format]}</option>)}</select></label>{draft.format === "BANNER" ? <label className="block text-sm font-semibold text-slate-800">Banner size<select className="field-control mt-1.5" value={draft.size} onChange={(event) => setDraft((current) => ({ ...current, size: event.target.value }))}>{adsterraBannerSizes.map((size) => <option key={size.value} value={size.value}>{size.label}</option>)}</select></label> : <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600"><strong className="text-slate-800">Size</strong><p className="mt-1">{draft.format === "NATIVE" ? "Flexible native layout" : "No fixed banner size required"}</p></div>}</div>
        <label className="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" className="mt-0.5" checked={draft.active} onChange={(event) => setDraft((current) => ({ ...current, active: event.target.checked }))} /><span><strong>Enable this ad unit</strong><span className="mt-0.5 block text-xs text-slate-500">Pausing also stops this unit on every page where it is assigned.</span></span></label>
        <label className="block text-sm font-semibold text-slate-800">{draft.format === "SMARTLINK" ? "Smartlink URL" : "Adsterra code"}<textarea className="field-control mt-1.5 min-h-48 font-mono text-xs font-normal" maxLength={32_000} value={draft.code} onChange={(event) => setDraft((current) => ({ ...current, code: event.target.value }))} placeholder="Paste the complete ad code from Adsterra here." /></label>
        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4"><button type="button" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100" disabled={busy} onClick={() => setEditing(false)}>Cancel</button><button type="button" className="rounded-lg bg-brand-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50" disabled={busy || !draft.name.trim() || !draft.code.trim()} onClick={() => void save()}>{busy ? "Saving…" : "Save ad unit"}</button></div>
      </div>
    </Dialog>
  </div>;
}
