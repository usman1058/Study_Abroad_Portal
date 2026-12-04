"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, ImagePlus, LoaderCircle, Plus, RefreshCw, Save, Sparkles, Trash2 } from "lucide-react";
import { blogBlocksText, parseBlogBlocks, serializeBlogBlocks, type BlogBlock } from "@/lib/blog-blocks";
import { canConvertImageToWebP, prepareUploadFile } from "@/lib/upload-image";

type Options = {
  scholarships: { id: string; name: string }[];
  programs: { id: string; name: string; universityName: string }[];
  shortCourses: { id: string; title: string }[];
};
type Post = {
  id?: string; title: string; slug: string; excerpt: string; contentMarkdown: string; coverImageUrl: string | null;
  authorName: string | null;
  category: string; status: string; featured: boolean; tags: string[]; seoTitle: string | null; seoDescription: string | null;
  scheduledAt: string | null; adBreakAfterParagraph: number; scholarshipId: string | null; programId: string | null; shortCourseId: string | null;
};
type Form = Omit<Post, "id" | "scheduledAt" | "contentMarkdown"> & { scheduledLocal: string; brief: string; sourceType: string; sourceId: string };
type ArticleSuggestion = { title: string; brief: string; category: string; sourceType: "scholarship" | "program" | "shortCourse"; sourceId: string };
const categories = [{ id: "STUDY_GUIDE", label: "Study guide" }, { id: "SCHOLARSHIP", label: "Scholarship" }, { id: "PROGRAM", label: "Program" }, { id: "SHORT_COURSE", label: "Short course" }, { id: "NEWS", label: "News" }];
const inputClass = "min-h-11 w-full rounded-xl border border-line-strong bg-white px-3 text-sm text-ink outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-navy-700 dark:bg-navy-950 dark:text-slate-100";
const areaClass = `${inputClass} min-h-28 py-3 leading-6`;
const labelClass = "mb-1.5 block text-sm font-semibold";

function localDate(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}
function slugify(value: string) { return value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120); }
function fieldText(content: string) { return content.split(/\n{2,}/).map((chunk) => chunk.replace(/^#{1,6}\s*/, "").replace(/[*_`]/g, "")).filter(Boolean); }
function newBlock(type: BlogBlock["type"]): BlogBlock {
  const id = crypto.randomUUID();
  return type === "image" ? { id, type, imageUrl: "", alt: "", caption: "" } : type === "list" ? { id, type, text: "", ordered: false } : { id, type, text: "" };
}
function insertGeneratedImage(blocks: BlogBlock[], idea: { afterHeading: string; imageUrl: string; alt: string; caption: string }) {
  const target = idea.afterHeading.trim().toLocaleLowerCase();
  let index = blocks.findIndex((block) => block.type === "heading" && block.text.trim().toLocaleLowerCase() === target);
  if (index < 0) index = blocks.findIndex((block, blockIndex) => block.type === "heading" && blockIndex > 0);
  if (index < 0) index = Math.max(0, blocks.findIndex((block) => block.type === "paragraph"));
  const image: BlogBlock = { id: crypto.randomUUID(), type: "image", imageUrl: idea.imageUrl, alt: idea.alt, caption: idea.caption };
  return [...blocks.slice(0, index + 1), image, ...blocks.slice(index + 1)];
}
function dataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read this image."));
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.readAsDataURL(file);
  });
}

export function BlogEditor({ initial, options, viewerId }: { initial?: Post; options: Options; viewerId: string }) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<BlogBlock[]>(() => parseBlogBlocks(initial?.contentMarkdown ?? ""));
  const [maxImageBytes, setMaxImageBytes] = useState(5 * 1024 * 1024);
  const [uploadingBlock, setUploadingBlock] = useState<string | null>(null);
  const [form, setForm] = useState<Form>({
    title: initial?.title ?? "", slug: initial?.slug ?? "", excerpt: initial?.excerpt ?? "", authorName: initial?.authorName ?? "",
    coverImageUrl: initial?.coverImageUrl ?? "", category: initial?.category ?? "STUDY_GUIDE", status: initial?.status ?? "DRAFT",
    featured: initial?.featured ?? false, tags: initial?.tags ?? [], seoTitle: initial?.seoTitle ?? "", seoDescription: initial?.seoDescription ?? "",
    scheduledLocal: localDate(initial?.scheduledAt ?? null), adBreakAfterParagraph: initial?.adBreakAfterParagraph ?? 4,
    scholarshipId: initial?.scholarshipId ?? "", programId: initial?.programId ?? "", shortCourseId: initial?.shortCourseId ?? "",
    brief: "", sourceType: initial?.scholarshipId ? "scholarship" : initial?.programId ? "program" : initial?.shortCourseId ? "shortCourse" : "", sourceId: initial?.scholarshipId ?? initial?.programId ?? initial?.shortCourseId ?? "",
  });
  const [working, setWorking] = useState<"save" | "ai" | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [generateDraftImages, setGenerateDraftImages] = useState(true);
  const [imageProgress, setImageProgress] = useState("");
  const [preview, setPreview] = useState(false);
  const [aiReviewRequired, setAiReviewRequired] = useState(false);
  const [reviewedAiSnapshot, setReviewedAiSnapshot] = useState("");
  const [suggestions, setSuggestions] = useState<ArticleSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);
  const [suggestionsError, setSuggestionsError] = useState("");
  const [recoverable, setRecoverable] = useState<{ form: Form; blocks: BlogBlock[]; aiReviewRequired: boolean } | null>(null);
  const [locallySaved, setLocallySaved] = useState(false);
  const [confirmedPublication, setConfirmedPublication] = useState(false);
  const draftKey = "checkmyuni:article:" + viewerId + ":" + (initial?.id ?? "new");
  const snapshot = JSON.stringify({ form, blocks, aiReviewRequired });
  const savedSnapshot = useRef(snapshot);
  const publishes = (form.status === "SCHEDULED" || form.status === "PUBLISHED") && form.status !== initial?.status;

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem(draftKey);
      if (cached) setRecoverable(JSON.parse(cached));
    } catch { /* The editor still works when browser storage is unavailable. */ }
  }, [draftKey]);

  useEffect(() => {
    if (recoverable || savedSnapshot.current === snapshot) return;
    try {
      sessionStorage.setItem(draftKey, snapshot);
      setLocallySaved(true);
    } catch { setLocallySaved(false); }
  }, [draftKey, recoverable, snapshot]);

  function discardRecovery() {
    try { sessionStorage.removeItem(draftKey); } catch { /* Browser storage is optional. */ }
    setRecoverable(null);
    setLocallySaved(false);
  }

  function restoreDraft() {
    if (!recoverable) return;
    setForm(recoverable.form);
    setBlocks(recoverable.blocks);
    setAiReviewRequired(recoverable.aiReviewRequired);
    setConfirmedPublication(false);
    setRecoverable(null);
  }
  useEffect(() => {
    fetch("/api/public/upload-settings", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then((result) => {
      if (typeof result?.maxUploadSizeMB === "number") setMaxImageBytes(result.maxUploadSizeMB * 1024 * 1024);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/blog/suggestions", { cache: "no-store" }).then(async (response) => {
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not load AI suggestions.");
      if (active) setSuggestions(json.data.suggestions as ArticleSuggestion[]);
    }).catch((cause) => {
      if (active) setSuggestionsError(cause instanceof Error ? cause.message : "Could not load AI suggestions.");
    }).finally(() => { if (active) setSuggestionsLoading(false); });
    return () => { active = false; };
  }, []);
  const [slugEdited, setSlugEdited] = useState(Boolean(initial?.slug));
  function update<K extends keyof Form>(key: K, value: Form[K]) { setForm((current) => ({ ...current, [key]: value })); }
  function changeTitle(title: string) { setForm((current) => ({ ...current, title, ...(!slugEdited ? { slug: slugify(title) } : {}) })); }
  function changeSource(type: string, id: string) {
    setForm((current) => ({ ...current, sourceType: type, sourceId: id, scholarshipId: type === "scholarship" ? id : "", programId: type === "program" ? id : "", shortCourseId: type === "shortCourse" ? id : "", ...(type === "scholarship" ? { category: "SCHOLARSHIP" } : type === "program" ? { category: "PROGRAM" } : type === "shortCourse" ? { category: "SHORT_COURSE" } : {}) }));
  }
  function useSuggestion(suggestion: ArticleSuggestion) {
    changeSource(suggestion.sourceType, suggestion.sourceId);
    setForm((current) => ({ ...current, brief: suggestion.brief, category: suggestion.category, sourceType: suggestion.sourceType, sourceId: suggestion.sourceId, scholarshipId: suggestion.sourceType === "scholarship" ? suggestion.sourceId : "", programId: suggestion.sourceType === "program" ? suggestion.sourceId : "", shortCourseId: suggestion.sourceType === "shortCourse" ? suggestion.sourceId : "" }));
    setSuccess(`“${suggestion.title}” is ready as your AI article direction. Generate the draft when you’re ready.`);
    document.getElementById("ai-brief")?.focus();
  }
  async function refreshSuggestions() {
    setSuggestionsLoading(true); setSuggestionsError("");
    try {
      const response = await fetch("/api/blog/suggestions", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not load AI suggestions.");
      setSuggestions(json.data.suggestions as ArticleSuggestion[]);
    } catch (cause) { setSuggestionsError(cause instanceof Error ? cause.message : "Could not load AI suggestions."); }
    finally { setSuggestionsLoading(false); }
  }

  function updateBlock(id: string, patch: Partial<BlogBlock>) {
    setBlocks((current) => current.map((block) => block.id === id ? { ...block, ...patch } as BlogBlock : block));
  }
  function moveBlock(id: string, direction: -1 | 1) {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  }
  async function uploadImage(blockId: string, file?: File) {
    if (!file) return;
    setUploadingBlock(blockId); setError(""); setSuccess("");
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choose a JPG, PNG, or WebP image.");
      const prepared = await prepareUploadFile(file, maxImageBytes);
      if (prepared.file.size > maxImageBytes) throw new Error(`Image exceeds the current upload limit of ${Math.floor(maxImageBytes / (1024 * 1024))} MB.`);
      const response = await fetch("/api/blog/images", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl: await dataUrl(prepared.file) }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not upload this image.");
      updateBlock(blockId, { imageUrl: json.data.imageUrl, alt: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") });
      setSuccess(prepared.convertedToWebP ? "Image optimized to WebP and uploaded." : "Image uploaded and ready to place in the article.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not upload this image."); }
    finally { setUploadingBlock(null); }
  }

  async function generateDraft() {
    setWorking("ai"); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/blog/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ brief: form.brief, category: form.category, sourceType: form.sourceType, sourceId: form.sourceId, generateImages: generateDraftImages }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not generate a draft.");
      const draft = json.data as { title: string; slug: string; excerpt: string; contentMarkdown: string; seoTitle: string; seoDescription: string; tags: string[]; adBreakAfterParagraph: number; images: { prompt: string; alt: string; caption: string; afterHeading: string }[] };
      setForm((current) => ({ ...current, title: draft.title, slug: slugEdited ? current.slug : slugify(draft.slug || draft.title), excerpt: draft.excerpt, seoTitle: draft.seoTitle, seoDescription: draft.seoDescription, tags: draft.tags, adBreakAfterParagraph: draft.adBreakAfterParagraph }));
      let generatedBlocks = parseBlogBlocks(draft.contentMarkdown);
      setBlocks(generatedBlocks);
      setAiReviewRequired(true);
      setReviewedAiSnapshot("");
      if (!slugEdited) setSlugEdited(false);
      const imageIdeas = generateDraftImages ? draft.images.slice(0, 2) : [];
      let imageError = "";
      for (const [index, idea] of imageIdeas.entries()) {
        setImageProgress(`Creating article image ${index + 1} of ${imageIdeas.length}…`);
        try {
          const imageResponse = await fetch("/api/blog/generate-image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: idea.prompt }) });
          const imageJson = await imageResponse.json();
          if (!imageResponse.ok) throw new Error(imageJson.error ?? "Could not generate an article image.");
          generatedBlocks = insertGeneratedImage(generatedBlocks, { ...idea, imageUrl: imageJson.data.imageUrl });
          setBlocks(generatedBlocks);
        } catch (cause) {
          imageError = cause instanceof Error ? cause.message : "Could not generate an article image.";
          break;
        }
      }
      setSuccess(`Complete draft added to the editor${imageIdeas.length && !imageError ? ` with ${imageIdeas.length} generated image${imageIdeas.length === 1 ? "" : "s"} placed in the suggested sections` : generateDraftImages && !imageIdeas.length ? ". No image directions were returned, so no images were created" : ""}. Verify the details below, then confirm your review before saving.`);
      if (imageError) setError(`The article draft is ready, but image generation stopped: ${imageError}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not generate a draft."); }
    finally { setWorking(null); setImageProgress(""); }
  }

  // Confirmation tracks generated editorial content. Changing the publishing
  // status or schedule time should not invalidate an already reviewed draft.
  const editorialSnapshot = JSON.stringify({ title: form.title, slug: form.slug, excerpt: form.excerpt, category: form.category, coverImageUrl: form.coverImageUrl, seoTitle: form.seoTitle, seoDescription: form.seoDescription, tags: form.tags, adBreakAfterParagraph: form.adBreakAfterParagraph, scholarshipId: form.scholarshipId, programId: form.programId, shortCourseId: form.shortCourseId, blocks });
  const aiDraftReviewed = !aiReviewRequired || reviewedAiSnapshot === editorialSnapshot;

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSuccess("");
    if (!aiDraftReviewed) {
      setError("Review the generated article and confirm the review checklist before saving or scheduling.");
      document.getElementById("ai-review-confirm")?.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("ai-review-confirm")?.focus({ preventScroll: true });
      return;
    }
    if (publishes && !confirmedPublication) { setError("Confirm that you are ready for this article to go live."); return; }
    setWorking("save");
    const scheduledAt = form.status !== "PUBLISHED" && form.scheduledLocal ? new Date(form.scheduledLocal).toISOString() : null;
    const articleText = blogBlocksText(blocks);
    if (articleText.length < 100) { setError("Add at least 100 characters of article text before saving."); setWorking(null); return; }
    const payload = { title: form.title, slug: form.slug, excerpt: form.excerpt, authorName: form.authorName?.trim() || null, contentMarkdown: serializeBlogBlocks(blocks), coverImageUrl: form.coverImageUrl || null, category: form.category, status: form.status, featured: form.featured, tags: form.tags, seoTitle: form.seoTitle || null, seoDescription: form.seoDescription || null, scheduledAt, adBreakAfterParagraph: form.adBreakAfterParagraph, scholarshipId: form.scholarshipId || null, programId: form.programId || null, shortCourseId: form.shortCourseId || null };
    try {
      const response = await fetch(initial?.id ? `/api/blog/${initial.id}` : "/api/blog", { method: initial?.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error ?? "Could not save the article.");
      savedSnapshot.current = snapshot;
      discardRecovery();
      setSuccess("Article saved.");
      if (!initial?.id && json.data?.id) router.replace(`/blog/${json.data.id}/edit`);
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save the article."); }
    finally { setWorking(null); }
  }

  const sourceOptions = form.sourceType === "scholarship" ? options.scholarships.map((item) => ({ id: item.id, label: item.name })) : form.sourceType === "program" ? options.programs.map((item) => ({ id: item.id, label: `${item.name} — ${item.universityName}` })) : form.sourceType === "shortCourse" ? options.shortCourses.map((item) => ({ id: item.id, label: item.title })) : [];

  return <div className="space-y-5 pb-8">
    <Link href="/blog" className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"><ArrowLeft className="h-4 w-4" /> Back to blog studio</Link>
    <header className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-sm font-semibold text-brand-700 dark:text-brand-300">Editorial workspace</p><h1 className="mt-1 text-3xl font-bold">{initial ? "Edit article" : "Create an article"}</h1><p className="mt-2 text-sm text-ink-muted">Write it yourself or let AI prepare a fact-based draft from your catalog.</p></div><button type="button" onClick={() => setPreview((value) => !value)} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line-strong px-3 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700 dark:hover:bg-navy-800"><Eye className="h-4 w-4" />{preview ? "Hide preview" : "Preview"}</button></header>
    {recoverable && <div className="portal-surface flex flex-wrap items-center gap-3 p-4"><p className="flex-1 text-sm">This tab has unsaved article changes.</p><button type="button" className="portal-primary" onClick={restoreDraft}>Restore edits</button><button type="button" className="portal-secondary" onClick={discardRecovery}>Discard saved edits</button></div>}
    {locallySaved && !recoverable && <p role="status" className="text-sm text-ink-muted">Unsaved changes are backed up in this tab.</p>}
    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/30 dark:text-rose-200">{error}</p>}
    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-200">{success}</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.7fr)]">
      <form onSubmit={save} className="space-y-5">
        <section className="overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-blue-50/70 to-violet-100/70 shadow-sm dark:border-indigo-900/60 dark:from-navy-900 dark:via-blue-950/25 dark:to-violet-950/30">
          <div className="flex items-start gap-4 border-b border-indigo-100/80 p-5 dark:border-navy-700 sm:p-7"><span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-blue-700 to-violet-700 text-white shadow-md"><Sparkles className="h-6 w-6" /></span><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700 dark:text-brand-300">AI writing assistant · optional</p><h2 className="mt-1 text-2xl font-bold">Start with an idea. Get a complete draft.</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-ink-muted">AI fills the headline, URL, summary, article sections, search metadata, tags, and a suggested ad position. Nothing is saved or published until you review it. Pick a catalog-based idea below, or keep writing your own direction.</p></div></div>
          <div className="space-y-5 p-5 sm:p-7">
            <div className="rounded-2xl border border-indigo-100 bg-white/80 p-4 dark:border-navy-700 dark:bg-navy-900/70 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold">Ideas from your catalog</h3><p className="mt-1 text-xs leading-5 text-ink-muted">Suggestions appear after your saved AI provider responds successfully.</p></div><button type="button" onClick={refreshSuggestions} disabled={suggestionsLoading} className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-line-strong px-3 text-xs font-semibold hover:bg-canvas-subtle disabled:opacity-60 dark:border-navy-700 dark:hover:bg-navy-800"><RefreshCw className={`h-3.5 w-3.5 ${suggestionsLoading ? "animate-spin" : ""}`} /> Refresh ideas</button></div>
              {suggestionsLoading ? <p role="status" className="mt-4 flex items-center gap-2 text-sm text-ink-muted"><LoaderCircle className="h-4 w-4 animate-spin" />Checking the AI connection and preparing article ideas…</p> : suggestionsError ? <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200"><p>{suggestionsError}</p>{suggestionsError.includes("Settings") && <Link href="/blog/settings" className="mt-1 inline-block font-semibold underline">Open AI settings</Link>}{suggestionsError.toLowerCase().includes("two-factor") && <Link href="/two-factor/setup" className="mt-1 inline-block font-semibold underline">Set up Super Admin two-factor authentication</Link>}</div> : <div className="mt-4 grid gap-3 sm:grid-cols-2">{suggestions.map((suggestion) => <button key={`${suggestion.sourceType}:${suggestion.sourceId}:${suggestion.title}`} type="button" onClick={() => useSuggestion(suggestion)} className="rounded-xl border border-indigo-100 bg-gradient-to-br from-white to-blue-50/70 p-4 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm dark:border-navy-700 dark:from-navy-950 dark:to-indigo-950/30"><span className="text-[11px] font-bold uppercase tracking-wide text-brand-700 dark:text-brand-300">{categories.find((item) => item.id === suggestion.category)?.label ?? "Study abroad"} · choose idea</span><span className="mt-1.5 block font-semibold leading-5">{suggestion.title}</span><span className="mt-1.5 line-clamp-3 block text-xs leading-5 text-ink-muted">{suggestion.brief}</span></button>)}</div>}
            </div>
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
            <div><label htmlFor="ai-brief" className={labelClass}>What should this article help readers understand?</label><textarea id="ai-brief" className={`${areaClass} min-h-32 resize-y`} maxLength={3000} value={form.brief} onChange={(event) => update("brief", event.target.value)} placeholder="Example: Explain the student visa process for international students applying to Malaysia, including what to prepare and which details must be confirmed with official sources." /><p className="mt-1 text-right text-xs text-ink-muted">{form.brief.length}/3000 · at least 10 characters</p></div>
            <div><label htmlFor="ai-category" className={labelClass}>Article category</label><select id="ai-category" className={inputClass} value={form.category} onChange={(event) => update("category", event.target.value)}>{categories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select><label htmlFor="source-type" className={`${labelClass} mt-4`}>Use verified catalog details <span className="font-normal text-ink-muted">(optional)</span></label><select id="source-type" className={inputClass} value={form.sourceType} onChange={(event) => changeSource(event.target.value, "")}><option value="">Topic only</option><option value="scholarship">Scholarship</option><option value="program">Study program</option><option value="shortCourse">Short course</option></select></div>
            {form.sourceType && <div className="md:col-span-2"><label htmlFor="source-id" className={labelClass}>Select the catalog item</label><select id="source-id" className={inputClass} value={form.sourceId} onChange={(event) => changeSource(form.sourceType, event.target.value)}><option value="">Choose an item</option>{sourceOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></div>}
          </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-100/80 bg-white/55 px-4 py-4 dark:border-navy-700 dark:bg-navy-950/25 sm:px-6"><div className="flex flex-wrap items-center gap-x-5 gap-y-2"><button type="button" onClick={generateDraft} disabled={working !== null || form.brief.trim().length < 10 || (Boolean(form.sourceType) && !form.sourceId)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-55">{working === "ai" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{working === "ai" ? imageProgress || "Writing your draft…" : "Generate complete draft"}</button><label className="flex items-start gap-2 text-xs leading-5 text-ink-muted"><input type="checkbox" checked={generateDraftImages} onChange={(event) => setGenerateDraftImages(event.target.checked)} disabled={working !== null} className="mt-1 h-4 w-4 accent-indigo-700" /><span><strong className="text-ink">Create up to 2 images</strong><br />AI image usage may incur provider charges.</span></label></div><p className="text-xs leading-5 text-ink-muted">Or skip AI and write manually below. Drafting can take a moment.</p></div>
          {aiReviewRequired && <div id="ai-review-confirm" tabIndex={-1} className={`border-t px-4 py-4 outline-none focus:ring-2 focus:ring-indigo-500/50 sm:px-6 ${aiDraftReviewed ? "border-emerald-200 bg-emerald-50/80 dark:border-emerald-900/60 dark:bg-emerald-950/20" : "border-amber-200 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/20"}`}><label className="flex cursor-pointer items-start gap-3 text-sm leading-6"><input type="checkbox" checked={aiDraftReviewed} onChange={(event) => setReviewedAiSnapshot(event.target.checked ? editorialSnapshot : "")} className="mt-1 h-4 w-4 shrink-0 accent-indigo-700" /><span><strong>{aiDraftReviewed ? "Draft review confirmed" : "Review required before saving"}</strong><span className="mt-1 block text-ink-muted">Check the headline, URL, summary, every article section, SEO text, tags, related source, and ad placement. Verify time-sensitive claims with official sources. If you edit generated article content after confirming, review it again. Setting the publishing time does not reset this confirmation.</span></span></label></div>}
        </section>
        <section className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-white via-blue-50/60 to-violet-50/70 p-4 shadow-sm dark:border-navy-700 dark:from-navy-900 dark:via-blue-950/20 dark:to-violet-950/20 sm:p-6">
          <h2 className="text-lg font-bold">Article content</h2><p className="mt-1 text-sm text-ink-muted">Keep the title specific, the introduction useful, and the advice practical.</p>
          <div className="mt-5 space-y-4"><div><label htmlFor="post-title" className={labelClass}>Headline</label><input id="post-title" className={inputClass} required minLength={8} maxLength={180} value={form.title} onChange={(event) => changeTitle(event.target.value)} placeholder="A clear, useful article title" /></div>
            <div><label htmlFor="post-slug" className={labelClass}>Article URL</label><div className="flex items-center rounded-xl border border-line-strong bg-white pl-3 text-sm text-ink-muted dark:border-navy-700 dark:bg-navy-950"><span className="shrink-0">/blog/</span><input id="post-slug" className="h-10 min-w-0 flex-1 rounded-r-xl bg-transparent px-2 text-ink outline-none dark:text-slate-100" required value={form.slug} onChange={(event) => { setSlugEdited(true); update("slug", slugify(event.target.value)); }} /></div></div>
            <div><label htmlFor="post-author-name" className={labelClass}>Author display name</label><input id="post-author-name" className={inputClass} maxLength={120} value={form.authorName ?? ""} onChange={(event) => update("authorName", event.target.value)} placeholder="CheckMyUni Editorial Team" /><p className="mt-1 text-xs text-ink-muted">Leave blank to show CheckMyUni Editorial Team, or enter the author name you want readers to see.</p></div>
            <div><label htmlFor="post-excerpt" className={labelClass}>Summary</label><textarea id="post-excerpt" className={areaClass} required minLength={30} maxLength={500} value={form.excerpt} onChange={(event) => update("excerpt", event.target.value)} placeholder="A concise summary for article cards and search results" /><p className="mt-1 text-right text-xs text-ink-muted">{form.excerpt.length}/500</p></div>
            <div>
              <div className="flex flex-wrap items-end justify-between gap-3"><div><p className={labelClass}>Article blocks</p><p className="text-xs leading-5 text-ink-muted">Build the article section by section. Add images where they belong, then move each block into place.</p></div><span className="text-xs text-ink-muted">{blogBlocksText(blocks).length} text characters</span></div>
              <div className="mt-3 space-y-3">
                {blocks.map((block, index) => <section key={block.id} className="rounded-xl border border-line-strong bg-white p-3 shadow-sm dark:border-navy-700 dark:bg-navy-950 sm:p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-gradient-to-r from-blue-100 to-violet-100 px-3 py-1 text-xs font-bold text-blue-950 dark:from-blue-950 dark:to-violet-950 dark:text-blue-100">{index + 1}. {block.type === "list" ? block.ordered ? "Numbered list" : "Bulleted list" : block.type.charAt(0).toUpperCase() + block.type.slice(1)}</span><div className="flex gap-1">{block.type === "list" && <select aria-label="List marker style" value={block.ordered ? "numbered" : "bulleted"} onChange={(event) => updateBlock(block.id, { ordered: event.target.value === "numbered" })} className="mr-1 rounded-lg border border-line bg-white px-2 text-xs font-semibold dark:border-navy-700 dark:bg-navy-950"><option value="bulleted">Bullets</option><option value="numbered">Numbers</option></select>}<button type="button" aria-label={`Move block ${index + 1} up`} disabled={index === 0} onClick={() => moveBlock(block.id, -1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-40 dark:border-navy-700"><ArrowUp className="h-4 w-4" /></button><button type="button" aria-label={`Move block ${index + 1} down`} disabled={index === blocks.length - 1} onClick={() => moveBlock(block.id, 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-40 dark:border-navy-700"><ArrowDown className="h-4 w-4" /></button><button type="button" aria-label={`Remove block ${index + 1}`} onClick={() => setBlocks((current) => current.filter((item) => item.id !== block.id))} className="grid h-9 w-9 place-items-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"><Trash2 className="h-4 w-4" /></button></div></div>
                  {block.type === "image" ? <div className="space-y-3"><div className="flex flex-wrap items-center gap-3"><label htmlFor={`image-file-${block.id}`} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-line-strong px-3 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700 dark:hover:bg-navy-800"><ImagePlus className="h-4 w-4" />{uploadingBlock === block.id ? "Uploading…" : block.imageUrl ? "Replace image" : "Upload image"}</label><input id={`image-file-${block.id}`} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploadingBlock !== null} onChange={(event) => { void uploadImage(block.id, event.target.files?.[0]); event.currentTarget.value = ""; }} /><span className="text-xs text-ink-muted">JPG, PNG, or WebP · up to {Math.floor(maxImageBytes / (1024 * 1024))} MB</span></div><div><label htmlFor={`image-url-${block.id}`} className={labelClass}>Image URL</label><input id={`image-url-${block.id}`} type="url" className={inputClass} value={block.imageUrl} onChange={(event) => updateBlock(block.id, { imageUrl: event.target.value })} placeholder="Upload an image or paste an https:// image URL" /></div>{block.imageUrl && <div className="relative aspect-[16/8] max-w-2xl overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-violet-100"><Image src={block.imageUrl} alt={block.alt} fill unoptimized sizes="(max-width: 768px) 100vw, 700px" className="object-cover" /></div>}<div><label htmlFor={`image-alt-${block.id}`} className={labelClass}>Alternative text</label><input id={`image-alt-${block.id}`} required minLength={3} className={inputClass} maxLength={180} value={block.alt} onChange={(event) => updateBlock(block.id, { alt: event.target.value })} placeholder="Describe what the image shows" /></div><div><label htmlFor={`image-caption-${block.id}`} className={labelClass}>Caption <span className="font-normal text-ink-muted">(optional)</span></label><input id={`image-caption-${block.id}`} className={inputClass} maxLength={250} value={block.caption} onChange={(event) => updateBlock(block.id, { caption: event.target.value })} placeholder="A short caption shown below the image" /></div></div>
                    : <div><label htmlFor={`block-text-${block.id}`} className={labelClass}>{block.type === "heading" ? "Section heading" : block.type === "quote" ? "Callout text" : block.type === "list" ? "One list item per line" : "Paragraph text"}</label><textarea id={`block-text-${block.id}`} className={areaClass} required={block.type !== "paragraph" || index === 0} maxLength={block.type === "heading" ? 180 : 5000} value={block.text} onChange={(event) => updateBlock(block.id, { text: event.target.value })} placeholder={block.type === "heading" ? "A clear section heading" : block.type === "quote" ? "A useful takeaway or short quotation" : block.type === "list" ? "First point\nSecond point\nThird point" : "Write a focused paragraph"} /></div>}
                </section>)}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">{(["heading", "paragraph", "list", "quote", "image"] as const).map((type) => <button key={type} type="button" onClick={() => setBlocks((current) => [...current, newBlock(type)])} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold hover:border-blue-300 hover:bg-blue-50 dark:border-navy-700 dark:bg-navy-950 dark:hover:bg-navy-800"><Plus className="h-4 w-4" />Add {type === "list" ? "list" : type}</button>)}</div>
              <p className="mt-2 text-xs text-ink-muted">Article text must be at least 100 characters. Choose bullet or number markers for lists; image blocks can be reordered with the arrow buttons.</p>
            </div>
            <div><label htmlFor="post-cover" className={labelClass}>Cover image URL <span className="font-normal text-ink-muted">(optional)</span></label><input id="post-cover" type="url" className={inputClass} value={form.coverImageUrl ?? ""} onChange={(event) => update("coverImageUrl", event.target.value)} placeholder="https://…" /></div>
          </div>
        </section>


        <section className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6"><h2 className="text-lg font-bold">Classification and search</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><div><label htmlFor="post-tags" className={labelClass}>Tags <span className="font-normal text-ink-muted">(comma separated)</span></label><input id="post-tags" className={inputClass} value={form.tags.join(", ")} onChange={(event) => update("tags", event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 12))} placeholder="Malaysia, student visa, funding" /></div><div className="sm:col-span-2"><label htmlFor="related-item" className={labelClass}>Related catalog listing <span className="font-normal text-ink-muted">(optional)</span></label><select id="related-item" className={inputClass} value={form.sourceType ? `${form.sourceType}:${form.sourceId}` : ""} onChange={(event) => { const [type, ...parts] = event.target.value.split(":"); changeSource(type ?? "", parts.join(":")); }}><option value="">No linked listing</option><optgroup label="Scholarships">{options.scholarships.map((item) => <option key={item.id} value={`scholarship:${item.id}`}>{item.name}</option>)}</optgroup><optgroup label="Study programs">{options.programs.map((item) => <option key={item.id} value={`program:${item.id}`}>{item.name} — {item.universityName}</option>)}</optgroup><optgroup label="Short courses">{options.shortCourses.map((item) => <option key={item.id} value={`shortCourse:${item.id}`}>{item.title}</option>)}</optgroup></select></div><label className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3 text-sm font-semibold dark:border-navy-700"><input type="checkbox" checked={form.featured} onChange={(event) => update("featured", event.target.checked)} className="h-4 w-4 accent-indigo-700" />Feature this article at the top of the blog</label><div><label htmlFor="ad-break" className={labelClass}>Article ad placement</label><input aria-describedby="ad-break-help" id="ad-break" type="number" min={2} max={12} className={inputClass} value={form.adBreakAfterParagraph} onChange={(event) => update("adBreakAfterParagraph", Number(event.target.value))} /><p id="ad-break-help" className="mt-1 text-xs text-ink-muted">Show one in-article ad after this paragraph. AI suggests a starting position.</p></div></div></section>

        <section className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6"><h2 className="text-lg font-bold">SEO and publishing</h2><div className="mt-4 grid gap-4"><div><label htmlFor="seo-title" className={labelClass}>Search title</label><input id="seo-title" className={inputClass} maxLength={70} value={form.seoTitle ?? ""} onChange={(event) => update("seoTitle", event.target.value)} placeholder="Defaults to your article headline" /></div><div><label htmlFor="seo-description" className={labelClass}>Search description</label><textarea id="seo-description" className={areaClass} maxLength={180} value={form.seoDescription ?? ""} onChange={(event) => update("seoDescription", event.target.value)} placeholder="A short description used in search results" /></div><div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="post-status" className={labelClass}>Publishing status</label><select id="post-status" className={inputClass} value={form.status} onChange={(event) => { update("status", event.target.value); setConfirmedPublication(false); }}><option value="DRAFT">Save as draft</option><option value="SCHEDULED">Schedule</option><option value="PUBLISHED">Publish now</option><option value="ARCHIVED">Archive</option></select></div>{form.status === "SCHEDULED" && <div><label htmlFor="post-scheduled-at" className={labelClass}>Publish date and time</label><input id="post-scheduled-at" type="datetime-local" required className={inputClass} value={form.scheduledLocal} onChange={(event) => { update("scheduledLocal", event.target.value); setConfirmedPublication(false); }} /><p className="mt-1 text-xs text-ink-muted">Times use your browser’s time zone.</p></div>}</div>{publishes && <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmedPublication} onChange={(event) => setConfirmedPublication(event.target.checked)} className="mt-1" /> I reviewed this article and confirmed its publishing status.</label>}</div><div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4 dark:border-navy-700"><button type="submit" disabled={working !== null} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 px-5 text-sm font-semibold text-white shadow-sm disabled:opacity-60">{working === "save" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{working === "save" ? "Saving…" : form.status === "PUBLISHED" ? "Publish article" : form.status === "SCHEDULED" ? "Schedule article" : "Save article"}</button>{aiReviewRequired && !aiDraftReviewed && <span className="self-center text-xs text-amber-800 dark:text-amber-300">Confirm the review checklist above to schedule this AI draft.</span>}<Link href="/blog" className="inline-flex min-h-11 items-center rounded-lg border border-line-strong px-4 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700 dark:hover:bg-navy-800">Cancel</Link></div></section>
      </form>
      <aside className={`${preview ? "block" : "hidden xl:block"} space-y-4`}><div className="sticky top-20 rounded-2xl border border-violet-200 bg-gradient-to-br from-white via-violet-50/70 to-blue-50 p-5 shadow-sm dark:border-violet-900/60 dark:from-navy-900 dark:via-violet-950/20 dark:to-blue-950/20"><p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700 dark:text-brand-300">{preview ? "Live preview" : "Search preview"}</p><p className="mt-4 truncate text-sm text-emerald-800 dark:text-emerald-300">checkmyuni.com/blog/{form.slug || "article-url"}</p><h2 className="mt-1 text-xl font-semibold text-blue-900 dark:text-blue-200">{form.seoTitle || form.title || "Your article headline"}</h2><p className="mt-2 text-sm leading-6 text-ink-muted">{form.seoDescription || form.excerpt || "Your article summary will appear in search results here."}</p>{preview && <div className="mt-6 border-t border-violet-200 pt-5 dark:border-violet-900/70"><h3 className="text-2xl font-bold">{form.title || "Article title"}</h3><p className="mt-3 text-ink-muted">{form.excerpt}</p><div className="mt-5 space-y-4">{blocks.map((block) => block.type === "image" ? block.imageUrl ? <figure key={block.id}><Image src={block.imageUrl} alt={block.alt} width={960} height={480} unoptimized className="h-auto w-full rounded-xl" />{block.caption && <figcaption className="mt-1 text-xs text-ink-muted">{block.caption}</figcaption>}</figure> : null : block.type === "heading" ? <h4 key={block.id} className="text-lg font-bold">{block.text || "Section heading"}</h4> : block.type === "list" ? <ul key={block.id} className="list-disc space-y-1 pl-5">{block.text.split("\n").filter(Boolean).map((item) => <li key={item}>{item}</li>)}</ul> : block.type === "quote" ? <blockquote key={block.id} className="border-l-4 border-violet-500 pl-3 italic">{block.text}</blockquote> : <p key={block.id} className="leading-7 text-ink-muted">{fieldText(block.text).join(" ")}</p>)}</div></div>}</div><div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100"><strong>Editorial review:</strong> AI-generated content is not published automatically. Confirm facts, policy details, eligibility, and deadlines before publishing.</div></aside>
    </div>
  </div>;
}
