"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Check, LoaderCircle, Newspaper, Sparkles } from "lucide-react";

type Draft = { id: string; title: string; slug: string; updatedAt: string };
type Scheduled = { id: string; title: string; slug: string; scheduledAt: string | null };
const weekdays = [{ value: 0, label: "Sun" }, { value: 1, label: "Mon" }, { value: 2, label: "Tue" }, { value: 3, label: "Wed" }, { value: 4, label: "Thu" }, { value: 5, label: "Fri" }, { value: 6, label: "Sat" }];
function dateValue(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
function makeSlots(start: string, weeks: number, days: number[], times: string[], count: number) {
  const [year, month, day] = start.split("-").map(Number);
  const end = new Date(year, month - 1, day + weeks * 7);
  const slots: Date[] = [];
  for (const cursor = new Date(year, month - 1, day); cursor < end && slots.length < count; cursor.setDate(cursor.getDate() + 1)) {
    if (!days.includes(cursor.getDay())) continue;
    for (const time of times) {
      const [hour, minute] = time.split(":").map(Number);
      const slot = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), hour, minute);
      if (slot.getTime() > Date.now()) slots.push(slot);
      if (slots.length >= count) break;
    }
  }
  return slots;
}

export function BlogSchedulePlanner({ drafts, scheduled }: { drafts: Draft[]; scheduled: Scheduled[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [start, setStart] = useState(() => dateValue(new Date(Date.now() + 86400000)));
  const [weeks, setWeeks] = useState(1);
  const [timeText, setTimeText] = useState("09:00, 16:00");
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const timezone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "local time", []);
  const times = useMemo(() => [...new Set(timeText.split(/[ ,]+/).filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)))].sort(), [timeText]);
  const slots = useMemo(() => makeSlots(start, weeks, days, times, selected.length), [start, weeks, days, times, selected.length]);
  function toggleDay(value: number) { setDays((current) => current.includes(value) ? current.filter((day) => day !== value) : [...current, value].sort()); }
  function toggleDraft(id: string) { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length >= 60 ? current : [...current, id]); }
  async function schedule() {
    setBusy(true); setError(""); setMessage("");
    try {
      const items = selected.map((id, index) => ({ id, scheduledAt: slots[index]?.toISOString() }));
      if (items.some((item) => !item.scheduledAt)) throw new Error("The selected days and times do not provide enough future slots. Add another time or extend the range.");
      const response = await fetch("/api/blog/schedule/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not save this schedule.");
      setMessage(`${json.data.scheduled} article${json.data.scheduled === 1 ? "" : "s"} scheduled successfully.`); setSelected([]); window.location.reload();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this schedule."); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,.75fr)]">
    <section className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">Build a publishing plan</h2><p className="mt-1 text-sm text-ink-muted">Choose drafts and fill publishing slots in chronological order. Multiple posts can go live each day.</p></div><Link href="/blog/ai" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-blue-700 px-4 text-sm font-semibold text-white"><Sparkles className="h-4 w-4" /> AI planner</Link></div>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{error}</p>}{message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{message}</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="text-sm font-semibold">Start date<input type="date" min={dateValue(new Date())} value={start} onChange={(event) => setStart(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /></label>
        <label className="text-sm font-semibold">Plan length<select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950"><option value={1}>1 week</option><option value={2}>2 weeks</option><option value={4}>4 weeks</option><option value={8}>8 weeks</option></select></label>
        <label className="text-sm font-semibold">Daily publish times<input type="text" value={timeText} onChange={(event) => setTimeText(event.target.value)} placeholder="09:00, 16:00" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /><span className="mt-1 block text-xs font-normal text-ink-muted">24-hour times separated by commas</span></label>
      </div>
      <div><p className="text-sm font-semibold">Publishing days</p><div className="mt-2 flex flex-wrap gap-2">{weekdays.map((day) => <button key={day.value} type="button" aria-pressed={days.includes(day.value)} onClick={() => toggleDay(day.value)} className={`min-h-10 rounded-xl border px-3 text-sm font-semibold ${days.includes(day.value) ? "border-brand-700 bg-brand-700 text-white" : "border-line-strong hover:bg-canvas-subtle dark:border-navy-700 dark:hover:bg-navy-800"}`}>{day.label}</button>)}</div><p className="mt-2 text-xs text-ink-muted">Times use {timezone}. Valid times: {times.join(", ") || "none — enter HH:MM values"}.</p></div>
      <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 dark:border-navy-700 dark:bg-navy-950/60"><p className="flex items-center gap-2 font-semibold"><CalendarClock className="h-4 w-4" />Schedule preview</p>{selected.length ? <ol className="mt-3 max-h-64 space-y-2 overflow-y-auto text-sm">{selected.map((id, index) => <li key={id} className="flex justify-between gap-3"><span className="truncate">{drafts.find((post) => post.id === id)?.title}</span><time className="shrink-0 text-ink-muted">{slots[index] ? new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(slots[index]) : "No slot"}</time></li>)}</ol> : <p className="mt-2 text-sm text-ink-muted">Select drafts below to preview their publishing dates.</p>}</div>
      <button type="button" disabled={busy || !selected.length || slots.length !== selected.length || !days.length || !times.length} onClick={schedule} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? "Scheduling…" : `Schedule ${selected.length || "articles"}`}</button>
    </section>
    <aside className="space-y-5"><section className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900"><h2 className="font-bold">Draft articles <span className="text-sm font-medium text-ink-muted">({drafts.length})</span></h2><div className="mt-3 max-h-[28rem] space-y-2 overflow-y-auto">{drafts.length ? drafts.map((post) => <label key={post.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 hover:border-brand-300 dark:border-navy-700"><input type="checkbox" checked={selected.includes(post.id)} disabled={!selected.includes(post.id) && selected.length >= 60} onChange={() => toggleDraft(post.id)} className="mt-1 h-4 w-4 accent-indigo-700" /><span className="min-w-0"><span className="block text-sm font-semibold">{post.title}</span><span className="mt-1 block truncate text-xs text-ink-muted">/{post.slug}</span></span></label>) : <p className="py-8 text-center text-sm text-ink-muted"><Newspaper className="mx-auto mb-2 h-6 w-6" />No draft articles. <Link href="/blog/new" className="font-semibold text-brand-700 underline">Create one</Link></p>}</div></section>
    <section className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900"><h2 className="font-bold">Upcoming articles <span className="text-sm font-medium text-ink-muted">({scheduled.length})</span></h2><div className="mt-3 max-h-72 space-y-3 overflow-y-auto">{scheduled.length ? scheduled.map((post) => <div key={post.id} className="border-l-2 border-indigo-400 pl-3"><p className="text-sm font-semibold">{post.title}</p><p className="mt-1 text-xs text-ink-muted">{post.scheduledAt ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(post.scheduledAt)) : "Time not set"}</p></div>) : <p className="py-4 text-sm text-ink-muted">No articles scheduled yet.</p>}</div></section></aside>
  </div>;
}
