"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type UniversityRow = { id: string; name: string; country: string; city: string | null; website: string | null; isActive: boolean; _count: { programs: number } };

export function UniversityManager({ universities, countries }: { universities: UniversityRow[]; countries: string[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [form, setForm] = useState({ name: "", country: countries[0] ?? "", city: "", website: "", logoUrl: "" });
  const listedCountries = [...new Set(universities.map((university) => university.country.trim()).filter(Boolean))].sort((left, right) => left.localeCompare(right));
  const visibleUniversities = countryFilter === "ALL" ? universities : universities.filter((university) => university.country.toLocaleLowerCase() === countryFilter.toLocaleLowerCase());
  async function setStatus(id: string, isActive: boolean) {
    setBusyId(id); setMessage("");
    try {
      const response = await fetch("/api/universities", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, isActive }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setMessage(result.error ?? "Could not update university status."); return; }
      setMessage(isActive ? "University is now visible in the catalog." : "University is now hidden from the catalog.");
      router.refresh();
    } catch { setMessage("Network error. Please retry."); } finally { setBusyId(""); }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/universities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setMessage(result.error ?? "Could not add university."); return; }
      setForm({ name: "", country: countries[0] ?? "", city: "", website: "", logoUrl: "" }); setOpen(false); setMessage("University added."); router.refresh();
    } catch { setMessage("Network error. Please retry."); } finally { setBusy(false); }
  }
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-ink-muted">Manage the university catalog first, then select a university when you add each program.</p><button onClick={() => setOpen((value) => !value)} className="min-h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">{open ? "Close form" : "+ Add university"}</button></div>
    {open && <form onSubmit={submit} className="grid gap-4 rounded-xl border border-line bg-white p-5 sm:grid-cols-2 dark:border-navy-700 dark:bg-navy-900">
      <label className="text-sm font-medium">University name<input required minLength={2} maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 min-h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-900" /></label>
      <label className="text-sm font-medium">Country<select required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="mt-1 min-h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-900"><option value="" disabled>Select destination</option>{countries.map((country) => <option key={country} value={country}>{country}</option>)}</select>{countries.length === 0 && <span className="mt-1 block text-xs text-amber-700">Configure working countries in Settings before adding a university.</span>}</label>
      <label className="text-sm font-medium">City (optional)<input maxLength={120} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 min-h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-900" /></label>
      <label className="text-sm font-medium">Website (optional)<input type="url" maxLength={300} value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://…" className="mt-1 min-h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-900" /></label>
      <label className="text-sm font-medium sm:col-span-2">Logo URL (optional)<input type="url" maxLength={500} value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://…" className="mt-1 min-h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-900" /></label>
      <div className="sm:col-span-2"><button disabled={busy || countries.length === 0} className="min-h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save university"}</button></div>
    </form>}
    {message && <p role="status" className="text-sm text-ink-muted">{message}</p>}
    {universities.length === 0 ? <div className="rounded-xl border border-dashed border-line-strong p-10 text-center text-sm text-ink-muted">No universities have been added yet. Add a destination country in Settings, then add your first university.</div> : <section className="space-y-3"><div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-line bg-white p-4 dark:border-navy-700 dark:bg-navy-900"><label htmlFor="university-country-filter" className="min-w-56 flex-1 text-sm font-semibold">Filter universities by country<select id="university-country-filter" value={countryFilter} onChange={(event) => setCountryFilter(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:border-navy-700 dark:bg-navy-900"><option value="ALL">All countries ({universities.length})</option>{listedCountries.map((country) => <option key={country} value={country}>{country} ({universities.filter((university) => university.country.toLocaleLowerCase() === country.toLocaleLowerCase()).length})</option>)}</select></label><p className="text-sm text-ink-muted" aria-live="polite">Showing {visibleUniversities.length} of {universities.length} universities</p></div>{visibleUniversities.length ? <div className="overflow-x-auto rounded-xl border border-line dark:border-navy-700"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-canvas-subtle text-xs uppercase tracking-wide text-ink-muted dark:bg-navy-800"><tr><th className="px-4 py-3">University</th><th className="px-4 py-3">Country</th><th className="px-4 py-3">City</th><th className="px-4 py-3">Programs</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Website</th></tr></thead><tbody className="divide-y divide-line dark:divide-navy-700">{visibleUniversities.map((university) => <tr key={university.id} className="hover:bg-canvas-subtle/60 dark:hover:bg-navy-800/50"><td className="px-4 py-3 font-semibold"><Link href={`/universities/${university.id}`} className="inline-flex min-h-10 items-center text-brand-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-brand-300">{university.name}<span className="sr-only">: view university details</span></Link></td><td className="px-4 py-3">{university.country}</td><td className="px-4 py-3">{university.city || "—"}</td><td className="px-4 py-3">{university._count.programs}</td><td className="px-4 py-3"><div className="flex flex-wrap items-center gap-2"><span className={`inline-flex min-h-6 items-center rounded-full px-2 text-xs font-semibold ${university.isActive ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "bg-slate-200 text-slate-700 dark:bg-navy-700 dark:text-slate-200"}`}>{university.isActive ? "Active" : "Hidden"}</span><button type="button" onClick={() => setStatus(university.id, !university.isActive)} disabled={busyId === university.id} className="min-h-7 rounded-md border border-line-strong px-2 text-xs font-semibold hover:bg-canvas-subtle disabled:opacity-50 dark:border-navy-700 dark:hover:bg-navy-800">{busyId === university.id ? "Saving…" : university.isActive ? "Hide" : "Activate"}</button></div></td><td className="px-4 py-3">{university.website ? <a className="text-brand-700 underline dark:text-brand-300" href={university.website} target="_blank" rel="noreferrer">Visit site</a> : "—"}</td></tr>)}</tbody></table></div> : <div className="rounded-xl border border-dashed border-line-strong p-8 text-center text-sm text-ink-muted">No universities are listed for {countryFilter}.</div>}</section>}
  </div>;
}
