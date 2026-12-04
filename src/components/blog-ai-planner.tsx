"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { generateBlogDraft } from "@/lib/blog-draft-client";
import { localDateTimeInZoneToDate } from "@/lib/time-zones";

type Slot = { topic: string; date: string; time: string };

export function BlogAiPlanner() {
  const [topics, setTopics] = useState("");
  const [startDate, setStartDate] = useState("");
  const [weeks, setWeeks] = useState(1);
  const [time, setTime] = useState("09:00");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [drafts, setDrafts] = useState<{ id: string; title: string }[]>([]);
  const [busy, setBusy] = useState<"plan" | "write" | null>(null);
  const [error, setError] = useState("");

  async function plan(event: React.FormEvent) {
    event.preventDefault();
    setBusy("plan");
    setError("");
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      const response = await fetch("/api/blog/ai-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topics: topics.split("\n").map((topic) => topic.trim()).filter(Boolean), startDate, weeks, times: [time], days: [0, 1, 2, 3, 4, 5, 6], timezone }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not plan your articles.");
      setSlots(result.data.items);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not plan your articles.");
    } finally {
      setBusy(null);
    }
  }

  async function writeDrafts() {
    setBusy("write");
    setError("");
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      for (const slot of slots) {
        const proposedAt = localDateTimeInZoneToDate(slot.date + "T" + slot.time, timezone);
        if (!proposedAt || proposedAt <= new Date()) throw new Error("Choose a valid future date and time for " + slot.topic + ".");
        const draft = await generateBlogDraft({ title: slot.topic, brief: slot.topic, category: "STUDY_GUIDE" }, proposedAt.toISOString());
        setDrafts((current) => [...current, draft]);
        setSlots((current) => current.slice(1));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not finish writing your drafts.");
    } finally {
      setBusy(null);
    }
  }

  return <div className="space-y-5">
    <form onSubmit={plan} className="portal-surface space-y-4 p-5">
      <label className="block space-y-2 text-sm font-semibold">Topics (one per line)
        <Textarea required maxLength={1448} minLength={10} rows={5} value={topics} onChange={(event) => setTopics(event.target.value)} />
      </label>
      <p className="text-sm text-ink-muted">Enter up to eight topics. Times follow your browser’s time zone.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block space-y-2 text-sm font-semibold">Start date<Input required type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label className="block space-y-2 text-sm font-semibold">Plan length in weeks<Input required type="number" min={1} max={8} value={weeks} onChange={(event) => setWeeks(Number(event.target.value))} /></label>
        <label className="block space-y-2 text-sm font-semibold">Preferred time<Input required type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label>
      </div>
      <Button disabled={Boolean(busy)}>{busy === "plan" ? "Preparing plan…" : "Ask AI to plan"}</Button>
    </form>
    {error && <p role="alert" className="rounded-lg border border-red-300 p-3 text-sm text-red-800 dark:text-red-200">{error}</p>}
    {slots.length > 0 && <section className="portal-surface space-y-4 p-5" aria-labelledby="plan-title">
      <h2 id="plan-title" className="text-lg font-bold">Suggested publishing plan</h2>
      {slots.map((slot, index) => <fieldset key={index} disabled={Boolean(busy)} className="grid items-end gap-2 border-b border-line py-3 sm:grid-cols-[1fr_10rem_8rem]">
        <legend className="sr-only">Article {index + 1}</legend>
        <label className="text-sm font-semibold">Topic<Input readOnly value={slot.topic} /></label>
        <label className="text-sm font-semibold">Proposed date<Input type="date" value={slot.date} onChange={(event) => setSlots((current) => current.map((item, i) => i === index ? { ...item, date: event.target.value } : item))} /></label>
        <label className="text-sm font-semibold">Proposed time<Input type="time" value={slot.time} onChange={(event) => setSlots((current) => current.map((item, i) => i === index ? { ...item, time: event.target.value } : item))} /></label>
      </fieldset>)}
      <Button disabled={Boolean(busy)} onClick={writeDrafts}>{busy === "write" ? "Writing drafts…" : "Generate drafts for review"}</Button>
    </section>}
    {drafts.length > 0 && <section className="portal-surface space-y-2 p-5" aria-labelledby="drafts-title">
      <h2 id="drafts-title" className="font-bold" role="status">{drafts.length} {drafts.length === 1 ? "draft is" : "drafts are"} ready for review</h2>
      <ul className="list-disc space-y-2 pl-5">{drafts.map((draft) => <li key={draft.id}><Link className="underline" href={"/blog/" + draft.id + "/edit"}>{draft.title}</Link></li>)}</ul>
    </section>}
  </div>;
}
