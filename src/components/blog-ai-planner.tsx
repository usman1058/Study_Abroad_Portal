"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, LoaderCircle, Sparkles } from "lucide-react";

const weekdays = [{ value: 0, label: "Sun" }, { value: 1, label: "Mon" }, { value: 2, label: "Tue" }, { value: 3, label: "Wed" }, { value: 4, label: "Thu" }, { value: 5, label: "Fri" }, { value: 6, label: "Sat" }];
function dateValue(date: Date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
type Planned = { topic: string; date: string; time: string };
export function BlogAiPlanner() {
  const [topicText, setTopicText] = useState("");
  const [startDate, setStartDate] = useState(() => dateValue(new Date(Date.now() + 86400000)));
  const [weeks, setWeeks] = useState(2);
  const [timesText, setTimesText] = useState("09:00, 16:00");
  const [days, setDays] = useState([1, 2, 3, 4, 5]);
  const [plan, setPlan] = useState<Planned[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const timezone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", []);
  const topics = useMemo(() => [...new Set(topicText.split(/\n|,/).map((topic) => topic.trim()).filter(Boolean))], [topicText]);
  const times = useMemo(() => [...new Set(timesText.split(/[ ,]+/).filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)))], [timesText]);
  function toggleDay(day: number) { setDays((selected) => selected.includes(day) ? selected.filter((value) => value !== day) : [...selected, day].sort()); }
  async function buildPlan() {
    setBusy(true); setError(""); setStatus(""); setPlan([]);
    try {
      const response = await fetch("/api/blog/ai-plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topics, startDate, weeks, timezone, times, days }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "The AI could not create a schedule.");
      setPlan(json.data.items); setStatus("AI chose a date and time for each topic. Review the plan, then generate and queue the posts.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The AI could not create a schedule."); }
    finally { setBusy(false); }
  }
  async function generateAndQueue() {
    setBusy(true); setError(""); setStatus("");
    try {
      for (let index = 0; index < plan.length; index++) {
        const item = plan[index];
        setStatus(`Generating and scheduling ${index + 1} of ${plan.length}: ${item.topic}`);
        const generatedResponse = await fetch("/api/blog/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief: `Write an original, accurate study-abroad blog article about: ${item.topic}. Use this exact topic as the editorial focus.`, category: "STUDY_GUIDE", automaticPublication: true }) });
        const generated = await generatedResponse.json();
        if (!generatedResponse.ok) throw new Error(generated.error ?? `Could not generate “${item.topic}”.`);
        const localDate = new Date(`${item.date}T${item.time}:00`);
        const scheduledAt = localDate.toISOString();
        const createResponse = await fetch("/api/blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: generated.data.title, slug: generated.data.slug, excerpt: generated.data.excerpt, contentMarkdown: generated.data.contentMarkdown, category: "STUDY_GUIDE", status: "SCHEDULED", scheduledAt, tags: generated.data.tags, seoTitle: generated.data.seoTitle, seoDescription: generated.data.seoDescription, adBreakAfterParagraph: generated.data.adBreakAfterParagraph }) });
        const created = await createResponse.json();
        if (!createResponse.ok) throw new Error(created.error ?? `Could not schedule “${item.topic}”.`);
        setPlan((remaining) => remaining.slice(1));
      }
      setStatus(`${plan.length} AI article${plan.length === 1 ? " is" : "s are"} scheduled. They will publish when the publishing worker next runs.`); setPlan([]); setTopicText("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The AI plan stopped before all posts were scheduled."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-5xl space-y-6 pb-8">
    <header className="rounded-2xl border border-violet-200 bg-gradient-to-r from-white via-violet-50 to-blue-50 p-5 shadow-sm dark:border-violet-900/60 dark:from-navy-900 dark:via-violet-950/30 dark:to-blue-950/30 sm:p-7"><Link href="/blog/schedule" className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"><ArrowLeft className="h-4 w-4" /> Publishing calendar</Link><p className="mt-5 flex items-center gap-2 text-sm font-semibold text-violet-700 dark:text-violet-300"><Sparkles className="h-4 w-4" /> AI publishing studio</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Plan and queue articles with AI</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">Choose topics or let the AI pick suitable slots within your publishing window. Review the schedule, then generate articles and queue them. The publishing worker publishes queued posts automatically.</p></header>
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}{status && <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">{status}</p>}
    <section className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-7">
      <label className="block text-sm font-semibold">Topics <span className="font-normal text-ink-muted">(one per line or comma separated, up to 8 per plan)</span><textarea rows={7} value={topicText} onChange={(event) => setTopicText(event.target.value)} placeholder={"How to compare international university offers\nScholarships for postgraduate students\nStudent visa preparation checklist"} className="mt-2 w-full rounded-xl border border-line-strong bg-white p-3 leading-6 dark:border-navy-700 dark:bg-navy-950" /></label>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><label className="text-sm font-semibold">Start date<input type="date" min={dateValue(new Date())} value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /></label><label className="text-sm font-semibold">Duration<select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950">{[1, 2, 3, 4, 6, 8].map((value) => <option key={value} value={value}>{value} {value === 1 ? "week" : "weeks"}</option>)}</select></label><label className="text-sm font-semibold sm:col-span-2">Allowed daily times<input value={timesText} onChange={(event) => setTimesText(event.target.value)} placeholder="09:00, 16:00" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /><span className="mt-1 block text-xs font-normal text-ink-muted">24-hour local time, separated by commas. Time zone: {timezone}</span></label></div>
      <div><p className="text-sm font-semibold">Allowed publishing days</p><div className="mt-2 flex flex-wrap gap-2">{weekdays.map((day) => <button key={day.value} type="button" aria-pressed={days.includes(day.value)} onClick={() => toggleDay(day.value)} className={`min-h-10 rounded-xl border px-3 text-sm font-semibold ${days.includes(day.value) ? "border-violet-700 bg-violet-700 text-white" : "border-line-strong hover:bg-canvas-subtle dark:border-navy-700"}`}>{day.label}</button>)}</div></div>
      <button type="button" disabled={busy || !topics.length || !days.length || !times.length} onClick={buildPlan} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-blue-700 px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />}{busy ? "Planning…" : "Ask AI to plan"}</button>
    </section>
    {plan.length > 0 && <section className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-7"><h2 className="text-lg font-bold">Suggested publishing plan</h2><ol className="mt-4 divide-y divide-line dark:divide-navy-700">{plan.map((item, index) => <li key={`${item.topic}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-3"><span className="font-medium">{item.topic}</span><time className="text-sm text-ink-muted">{new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(`${item.date}T${item.time}:00`))}</time></li>)}</ol><button type="button" disabled={busy} onClick={generateAndQueue} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-blue-700 px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{busy ? "Generating and scheduling…" : `Generate and schedule ${plan.length} posts`}</button></section>}
    <p className="text-xs leading-5 text-ink-muted">AI content is created and scheduled directly after you choose “Generate and schedule.” Posts become publicly available when the scheduled publishing worker runs. Check your AI provider, cron configuration, and publishing cadence in Blog AI settings and Vercel.</p>
  </div>;
}
