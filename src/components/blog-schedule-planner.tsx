"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, Check, CirclePlus, Clock3, Lightbulb, LoaderCircle, Newspaper, RefreshCw, Sparkles, Trash2 } from "lucide-react";

type Draft = { id: string; title: string; slug: string; updatedAt: string };
type Scheduled = { id: string; title: string; slug: string; scheduledAt: string | null };
type Suggestion = { title: string; brief: string; category: string; sourceType: "scholarship" | "program" | "shortCourse"; sourceId: string };
type PlannedIdea = Suggestion & { scheduledAt: string; origin: "manual" | "suggestion" };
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
function localDateTime(date: string, time: string) { return new Date(`${date}T${time}:00`); }
function formattedDate(value: Date | string) { return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(typeof value === "string" ? new Date(value) : value); }

export function BlogSchedulePlanner({ drafts, scheduled }: { drafts: Draft[]; scheduled: Scheduled[] }) {
  const router = useRouter();
  const [sourceTab, setSourceTab] = useState<"DRAFTS" | "AI" | "WRITE">("DRAFTS");
  const [selected, setSelected] = useState<string[]>([]);
  const [start, setStart] = useState(() => dateValue(new Date(Date.now() + 86400000)));
  const [weeks, setWeeks] = useState(1);
  const [timeText, setTimeText] = useState("09:00, 16:00");
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [slotDate, setSlotDate] = useState(() => dateValue(new Date(Date.now() + 86400000)));
  const [slotTime, setSlotTime] = useState("09:00");
  const [manualTopic, setManualTopic] = useState("");
  const [ideas, setIdeas] = useState<PlannedIdea[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [suggestionsLoaded, setSuggestionsLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [suggestionsBusy, setSuggestionsBusy] = useState(false);
  const [matching, setMatching] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const timezone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "local time", []);
  const times = useMemo(() => [...new Set(timeText.split(/[ ,]+/).filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)))].sort(), [timeText]);
  const slots = useMemo(() => makeSlots(start, weeks, days, times, selected.length), [start, weeks, days, times, selected.length]);
  const currentSlot = localDateTime(slotDate, slotTime);
  const slotIsFuture = Number.isFinite(currentSlot.getTime()) && currentSlot.getTime() > Date.now();
  function toggleDay(value: number) { setDays((current) => current.includes(value) ? current.filter((day) => day !== value) : [...current, value].sort()); }
  function toggleDraft(id: string) { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : current.length >= 60 ? current : [...current, id]); }
  async function scheduleDrafts() {
    setBusy(true); setError(""); setMessage("");
    try {
      const items = selected.map((id, index) => ({ id, scheduledAt: slots[index]?.toISOString() }));
      if (items.some((item) => !item.scheduledAt)) throw new Error("The selected days and times do not provide enough future slots. Add another time or extend the range.");
      const response = await fetch("/api/blog/schedule/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not save this schedule.");
      setMessage(`${json.data.scheduled} article${json.data.scheduled === 1 ? "" : "s"} scheduled successfully.`); setSelected([]); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this schedule."); }
    finally { setBusy(false); }
  }
  async function loadSuggestions() {
    setSuggestionsBusy(true); setError("");
    try {
      const response = await fetch("/api/blog/suggestions", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not load AI ideas.");
      const loaded = json.data.suggestions as Suggestion[];
      setSuggestions(loaded); setSuggestionsLoaded(true);
      return loaded;
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load AI ideas."); return []; }
    finally { setSuggestionsBusy(false); }
  }
  function selectSourceTab(tab: "DRAFTS" | "AI" | "WRITE") {
    setSourceTab(tab);
    if (tab === "AI" && !suggestionsLoaded && !suggestionsBusy) void loadSuggestions();
  }
  function addIdea(item: Suggestion, origin: PlannedIdea["origin"]) {
    if (busy) return;
    if (!slotIsFuture) { setError("Choose a date and time in the future for this idea."); return; }
    if (ideas.length >= 8) { setError("Queue up to eight posts at a time so generation stays within the provider limit."); return; }
    setError(""); setMessage("");
    setIdeas((current) => [...current, { ...item, scheduledAt: currentSlot.toISOString(), origin }]);
  }
  function addManualIdea() {
    const topic = manualTopic.trim();
    if (topic.length < 10) { setError("Enter an article idea with at least 10 characters."); return; }
    if (!slotIsFuture || ideas.length >= 8) { setError(!slotIsFuture ? "Choose a future date and time first." : "Queue up to eight posts at a time."); return; }
    addIdea({ title: topic, brief: topic, category: "STUDY_GUIDE", sourceType: "program", sourceId: "" }, "manual");
    setManualTopic("");
  }
  async function createScheduledArticle(item: Suggestion, scheduledAt: string) {
    const generatedResponse = await fetch("/api/blog/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief: item.brief, category: item.category, sourceType: item.sourceId ? item.sourceType : undefined, sourceId: item.sourceId || undefined, automaticPublication: true }) });
    const generated = await generatedResponse.json();
    if (!generatedResponse.ok) throw new Error(generated.error ?? `Could not write “${item.title}”.`);
    const createResponse = await fetch("/api/blog", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: generated.data.title, slug: generated.data.slug, excerpt: generated.data.excerpt, contentMarkdown: generated.data.contentMarkdown, category: item.category, status: "SCHEDULED", scheduledAt, tags: generated.data.tags, seoTitle: generated.data.seoTitle, seoDescription: generated.data.seoDescription, adBreakAfterParagraph: generated.data.adBreakAfterParagraph }) });
    const created = await createResponse.json();
    if (!createResponse.ok) throw new Error(created.error ?? `Could not schedule “${item.title}”.`);
    return created.data as { title: string };
  }
  async function scheduleDraftAtSlot(id: string) {
    if (!slotIsFuture) { setError("Choose a future date and time before scheduling this draft."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/blog/schedule/bulk", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: [{ id, scheduledAt: currentSlot.toISOString() }] }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not schedule this draft.");
      setMessage(`Draft scheduled for ${formattedDate(currentSlot)}.`); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not schedule this draft."); }
    finally { setBusy(false); }
  }
  async function aiPickWriteAndScheduleSlot() {
    if (!slotIsFuture) { setError("Choose a future date and time before asking AI to fill this slot."); return; }
    setBusy(true); setMatching(true); setError(""); setMessage("");
    try {
      const available = suggestions.length ? suggestions : await loadSuggestions();
      if (!available.length) return;
      const response = await fetch("/api/blog/ai-slot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: slotDate, time: slotTime, scheduledAt: currentSlot.toISOString(), timezone, suggestions: available }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "AI could not choose an idea for this slot.");
      const suggestion = json.data.suggestion as Suggestion;
      setMessage(`AI chose “${suggestion.title}” and is writing it for this slot…`);
      const created = await createScheduledArticle(suggestion, currentSlot.toISOString());
      setMessage(`“${created.title}” is scheduled for ${formattedDate(currentSlot)}. It will publish on the next publishing worker run.`); router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "AI could not schedule this slot."); }
    finally { setBusy(false); setMatching(false); }
  }
  async function generateAndSchedule() {
    if (!ideas.length) return;
    setBusy(true); setError(""); setMessage("");
    let completed = 0;
    try {
      for (const item of ideas) {
        setMessage(`Writing article ${completed + 1} of ${ideas.length}: ${item.title}`);
        await createScheduledArticle(item, item.scheduledAt);
        completed += 1;
      }
      setMessage(`${completed} post${completed === 1 ? " is" : "s are"} scheduled. They will publish when the publishing worker next runs.`); setIdeas([]); setSuggestions([]); setSuggestionsLoaded(false); router.refresh();
    } catch (cause) { if (completed) setIdeas((current) => current.slice(completed)); setError(`${cause instanceof Error ? cause.message : "The schedule stopped."}${completed ? ` ${completed} article${completed === 1 ? " was" : "s were"} already scheduled.` : ""}`); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6 pb-8">
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200">{error}{error.includes("Settings") && <Link href="/blog/settings" className="ml-1 font-semibold underline">Open AI settings</Link>}</p>}
    {message && <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">{message}</p>}

    <section className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
      <div className="contents">
        <div className="order-1 min-w-0 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6 xl:col-start-1">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-300"><CalendarClock className="h-4 w-4" /> Step 1 · Choose a time</p>
          <h2 className="mt-2 text-xl font-bold">Pick a publishing slot</h2>
          <p className="mt-1 text-sm leading-5 text-ink-muted">Select when the post should go out. Then choose a draft, an AI topic, or write your own in the panel beside it.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">Publish date<input type="date" min={dateValue(new Date())} value={slotDate} onChange={(event) => setSlotDate(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /></label>
            <label className="text-sm font-semibold">Publish time<input type="time" value={slotTime} onChange={(event) => setSlotTime(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /><span className="mt-1 block text-xs font-normal text-ink-muted">Your local time · {timezone}</span></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-indigo-50/70 p-4 dark:bg-navy-950/60"><div><p className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">Selected slot</p><p className="mt-1 font-bold">{slotIsFuture ? formattedDate(currentSlot) : "Choose a future date and time"}</p></div><button type="button" disabled={!slotIsFuture || matching || busy} onClick={() => void aiPickWriteAndScheduleSlot()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-blue-700 px-4 text-sm font-bold text-white shadow-sm disabled:opacity-50">{matching ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{matching ? "AI is writing and scheduling…" : "Let AI pick, write & schedule this slot"}</button></div>
          <p className="mt-2 text-xs leading-5 text-ink-muted">One click asks AI to choose a catalog topic, write the post, and schedule it for this time. You can review it afterward from Articles.</p>
        </div>

        <section className="order-3 min-w-0 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6 xl:col-start-1" aria-labelledby="idea-queue-heading">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300"><Newspaper className="h-4 w-4" /> Step 3 · Review your queue</p><h2 id="idea-queue-heading" className="mt-1 text-xl font-bold">Posts to create <span className="text-sm font-medium text-ink-muted">({ideas.length})</span></h2></div>{ideas.length > 0 && <button type="button" disabled={busy} onClick={generateAndSchedule} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white disabled:opacity-50 dark:bg-brand-700">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? "Generating…" : `Generate and schedule ${ideas.length}`}</button>}</div>
          {ideas.length ? <ul className="mt-4 divide-y divide-line dark:divide-navy-700">{ideas.map((item, index) => <li key={`${item.title}-${item.scheduledAt}-${index}`} className="flex items-start justify-between gap-3 py-3"><div className="min-w-0"><p className="font-semibold">{item.title}</p><p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted"><span>{formattedDate(item.scheduledAt)}</span><span>·</span><span>{item.origin === "manual" ? "Your idea" : "AI topic"}</span></p></div><button type="button" aria-label={`Remove ${item.title} from queue`} disabled={busy} onClick={() => setIdeas((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="rounded-lg p-2 text-ink-muted hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:hover:bg-rose-950/30"><Trash2 className="h-4 w-4" /></button></li>)}</ul> : <div className="mt-4 rounded-xl border border-dashed border-line-strong px-4 py-7 text-center dark:border-navy-700"><p className="text-sm font-semibold">Your queue is empty</p><p className="mt-1 text-sm text-ink-muted">Choose an AI topic or add your own idea. Posts stay here until you generate and schedule them.</p></div>}
        </section>
      </div>

      <aside className="order-2 xl:col-start-2 xl:row-start-1 xl:row-span-2 overflow-hidden rounded-2xl border border-violet-200 bg-white shadow-sm dark:border-violet-900/60 dark:bg-navy-900" aria-label="Choose a post for this slot">
        <div className="border-b border-violet-100 bg-gradient-to-r from-violet-50 to-blue-50 p-5 dark:border-navy-700 dark:from-violet-950/30 dark:to-blue-950/30"><p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300"><Lightbulb className="h-4 w-4" /> Step 2 · Choose a post</p><h2 className="mt-1 text-lg font-bold">Add to this slot</h2><p className="mt-1 text-sm leading-5 text-ink-muted">Use a saved draft, pick a topic, or write one yourself.</p></div>
        <div role="group" aria-label="Post source" className="grid grid-cols-3 gap-1 border-b border-line p-2 dark:border-navy-700">{([{ id: "DRAFTS", label: "Drafts" }, { id: "AI", label: "AI topics" }, { id: "WRITE", label: "My idea" }] as const).map((tab) => <button key={tab.id} type="button" aria-pressed={sourceTab === tab.id} aria-controls="blog-post-source-panel" id={`blog-source-tab-${tab.id.toLowerCase()}`} onClick={() => selectSourceTab(tab.id)} className={`min-h-10 rounded-lg px-2 text-xs font-bold sm:text-sm ${sourceTab === tab.id ? "bg-violet-700 text-white" : "text-ink-muted hover:bg-canvas-subtle dark:hover:bg-navy-800"}`}>{tab.label}</button>)}</div>
        <div id="blog-post-source-panel" aria-labelledby={`blog-source-tab-${sourceTab.toLowerCase()}`} tabIndex={0} className="max-h-[38rem] overflow-y-auto p-4" role="region">
          {sourceTab === "DRAFTS" && <div className="space-y-3"><div className="flex items-center justify-between"><p className="text-sm font-semibold">Existing drafts</p><span className="rounded-full bg-canvas-subtle px-2.5 py-1 text-xs font-semibold text-ink-muted">{drafts.length}</span></div>{drafts.length ? drafts.map((post) => <article key={post.id} className="rounded-xl border border-line p-3 dark:border-navy-700"><p className="font-semibold leading-5">{post.title}</p><p className="mt-1 truncate text-xs text-ink-muted">/{post.slug}</p><button type="button" disabled={!slotIsFuture || busy} onClick={() => void scheduleDraftAtSlot(post.id)} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-line-strong px-3 text-xs font-semibold hover:bg-canvas-subtle disabled:opacity-50 dark:border-navy-700 dark:hover:bg-navy-800"><CalendarClock className="h-3.5 w-3.5" />Schedule for this time</button></article>) : <p className="rounded-xl bg-canvas-subtle p-4 text-sm text-ink-muted">No drafts yet. <Link href="/blog/new" className="font-semibold text-brand-700 underline">Write an article</Link> first.</p>}</div>}
          {sourceTab === "AI" && <div className="space-y-3"><div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold">Topics from your catalog</p><p className="mt-1 text-xs leading-5 text-ink-muted">Based on active programs, scholarships, and short courses.</p></div><button type="button" onClick={() => void loadSuggestions()} disabled={suggestionsBusy || busy} aria-label="Refresh AI topics" className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg border border-line-strong px-3 text-xs font-semibold hover:bg-canvas-subtle disabled:opacity-50 dark:border-navy-700"><RefreshCw className={`h-3.5 w-3.5 ${suggestionsBusy ? "animate-spin" : ""}`} />{suggestionsLoaded ? "Refresh" : "Load"}</button></div>{suggestionsBusy ? <p role="status" className="flex items-center gap-2 rounded-xl bg-canvas-subtle p-4 text-sm text-ink-muted"><LoaderCircle className="h-4 w-4 animate-spin" />Preparing topic ideas…</p> : suggestions.length ? suggestions.slice(0, 8).map((item) => <article key={`${item.sourceType}:${item.sourceId}:${item.title}`} className="rounded-xl border border-violet-100 bg-gradient-to-br from-white to-blue-50/50 p-3 dark:border-navy-700 dark:from-navy-900 dark:to-indigo-950/20"><p className="text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">{item.category.replaceAll("_", " ")}</p><h3 className="mt-1 font-semibold leading-5">{item.title}</h3><p className="mt-1.5 text-xs leading-5 text-ink-muted">{item.brief}</p><button type="button" disabled={!slotIsFuture || busy || matching} onClick={() => addIdea(item, "suggestion")} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg border border-violet-200 px-3 text-xs font-semibold text-violet-800 hover:bg-violet-50 disabled:opacity-50 dark:border-violet-900 dark:text-violet-200"><CirclePlus className="h-3.5 w-3.5" />Add topic at {slotTime}</button></article>) : <div className="rounded-xl bg-canvas-subtle p-4"><p className="text-sm font-semibold">{suggestionsLoaded ? "No topics found" : "See tailored topic ideas"}</p><p className="mt-1 text-xs leading-5 text-ink-muted">{suggestionsLoaded ? "Add active catalog items or refresh." : "Load AI suggestions based on your programs and scholarships."}</p></div>}</div>}
          {sourceTab === "WRITE" && <div className="space-y-3"><div><p className="text-sm font-semibold">Write your own topic</p><p className="mt-1 text-xs leading-5 text-ink-muted">Add a short idea. AI will turn it into a complete article for the selected time.</p></div><label htmlFor="manual-blog-topic" className="sr-only">Your article idea</label><textarea id="manual-blog-topic" value={manualTopic} onChange={(event) => setManualTopic(event.target.value)} rows={6} maxLength={500} placeholder="For example: A practical guide to comparing international university offers" className="w-full rounded-xl border border-line-strong bg-white p-3 text-sm leading-6 dark:border-navy-700 dark:bg-navy-950" /><div className="flex items-center justify-between gap-2"><span className="text-xs text-ink-muted">{manualTopic.length}/500 · minimum 10 characters</span><button type="button" disabled={!slotIsFuture || manualTopic.trim().length < 10 || busy} onClick={addManualIdea} className="inline-flex min-h-9 items-center gap-2 rounded-lg bg-navy-900 px-3 text-xs font-semibold text-white disabled:opacity-50 dark:bg-brand-700"><CirclePlus className="h-3.5 w-3.5" />Add to queue</button></div></div>}
        </div>
        <div className="border-t border-line bg-canvas-subtle/60 p-3 text-xs leading-5 text-ink-muted dark:border-navy-700"><Clock3 className="mr-1 inline h-3.5 w-3.5" />Selected time: {slotIsFuture ? formattedDate(currentSlot) : "choose a future time"}</div>
      </aside>
    </section>

    <details className="rounded-2xl border border-line bg-white shadow-sm dark:border-navy-700 dark:bg-navy-900"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden"><span><span className="block font-bold">Schedule several drafts</span><span className="mt-1 block text-sm text-ink-muted">Set publishing days and times, then distribute multiple drafts across future slots.</span></span><span className="shrink-0 rounded-full bg-canvas-subtle px-3 py-1 text-xs font-semibold text-ink-muted">Advanced</span></summary><div className="border-t border-line p-5 dark:border-navy-700 sm:p-6"><div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(280px,.72fr)]"><div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">Start date<input type="date" min={dateValue(new Date())} value={start} onChange={(event) => setStart(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /></label><label className="text-sm font-semibold">Plan length<select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950"><option value={1}>1 week</option><option value={2}>2 weeks</option><option value={4}>4 weeks</option><option value={8}>8 weeks</option></select></label><label className="text-sm font-semibold">Daily times<input value={timeText} onChange={(event) => setTimeText(event.target.value)} placeholder="09:00, 16:00" className="mt-1.5 h-11 w-full rounded-xl border border-line-strong bg-white px-3 dark:border-navy-700 dark:bg-navy-950" /><span className="mt-1 block text-xs font-normal text-ink-muted">24-hour, comma separated</span></label></div><div><p className="text-sm font-semibold">Publishing days</p><div className="mt-2 flex flex-wrap gap-2">{weekdays.map((day) => <button key={day.value} type="button" aria-pressed={days.includes(day.value)} onClick={() => toggleDay(day.value)} className={`min-h-10 rounded-xl border px-3 text-sm font-semibold ${days.includes(day.value) ? "border-brand-700 bg-brand-700 text-white" : "border-line-strong hover:bg-canvas-subtle dark:border-navy-700 dark:hover:bg-navy-800"}`}>{day.label}</button>)}</div><p className="mt-2 text-xs text-ink-muted">Times use {timezone}. {times.length ? `Slots: ${times.join(", ")}` : "Enter one or more valid HH:MM times."}</p></div><div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 dark:border-navy-700 dark:bg-navy-950/60"><p className="flex items-center gap-2 font-semibold"><CalendarClock className="h-4 w-4" /> Slot preview</p>{selected.length ? <ol className="mt-3 max-h-56 space-y-2 overflow-y-auto text-sm">{selected.map((id, index) => <li key={id} className="flex justify-between gap-3"><span className="truncate">{drafts.find((post) => post.id === id)?.title}</span><time className="shrink-0 text-ink-muted">{slots[index] ? formattedDate(slots[index]) : "No slot"}</time></li>)}</ol> : <p className="mt-2 text-sm text-ink-muted">Choose drafts to preview where they will land.</p>}</div><button type="button" disabled={busy || !selected.length || slots.length !== selected.length || !days.length || !times.length} onClick={scheduleDrafts} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{busy ? "Scheduling…" : `Schedule ${selected.length || "drafts"}`}</button></div><div className="max-h-[34rem] space-y-2 overflow-y-auto rounded-xl border border-line p-3 dark:border-navy-700">{drafts.length ? drafts.map((post) => <label key={post.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 transition hover:border-brand-300 dark:border-navy-700"><input type="checkbox" checked={selected.includes(post.id)} disabled={!selected.includes(post.id) && selected.length >= 60} onChange={() => toggleDraft(post.id)} className="mt-1 h-4 w-4 accent-indigo-700" /><span className="min-w-0"><span className="block text-sm font-semibold">{post.title}</span><span className="mt-1 block truncate text-xs text-ink-muted">/{post.slug}</span></span></label>) : <p className="py-8 text-center text-sm text-ink-muted"><Newspaper className="mx-auto mb-2 h-6 w-6" />No drafts available.</p>}</div></div></div></details>

    <section className="rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6" aria-labelledby="upcoming-heading"><div className="flex items-center justify-between gap-3"><div><h2 id="upcoming-heading" className="font-bold">Upcoming posts</h2><p className="mt-1 text-sm text-ink-muted">Scheduled articles waiting for their publishing time.</p></div><span className="rounded-full bg-canvas-subtle px-3 py-1 text-xs font-semibold text-ink-muted">{scheduled.length}</span></div><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{scheduled.length ? scheduled.map((post) => <article key={post.id} className="rounded-xl border border-line p-3 dark:border-navy-700"><p className="text-sm font-semibold">{post.title}</p><p className="mt-1 text-xs text-ink-muted">{post.scheduledAt ? formattedDate(post.scheduledAt) : "Time not set"}</p></article>) : <p className="py-4 text-sm text-ink-muted">No posts scheduled yet.</p>}</div></section>
    <p className="text-xs leading-5 text-ink-muted">Dates use {timezone}. Publishing currently runs once daily at 00:15 UTC (05:15 Pakistan time). Posts go live on the first run after the selected time.</p>
  </div>;
}
