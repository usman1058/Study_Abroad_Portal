"use client";

import { useRef, useState } from "react";
import { UploadProgress } from "@/components/ui/upload-progress";
import { uploadWithProgress } from "@/lib/upload-progress";
import { ConfirmRemoval } from "@/components/ui/confirm-removal";
import { useRouter } from "next/navigation";
import { CalendarDays, Download, FileText, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { localDateTimeInZoneToDate, toDatetimeLocal, formatInTimeZone } from "@/lib/time-zones";
import { useUploadLimit } from "@/hooks/use-upload-limit";
import { formatUploadSizeMB } from "@/lib/upload-limits";
import { canConvertImageToWebP, prepareUploadFile } from "@/lib/upload-image";

const COMMON_TIME_ZONES = [
  "Asia/Kuala_Lumpur",
  "Asia/Karachi",
  "Asia/Singapore",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
];

export type ShortCourseSessionInfo = {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
  meetingLink: string | null;
};

export type ShortCourseMaterialInfo = {
  id: string;
  title: string;
  description: string | null;
  topic: string | null;
  fileName: string;
  contentType: string;
  fileSize: number;
  published: boolean;
  createdAt: string;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const blankMaterial = { title: "", description: "", topic: "", published: false };

export function ShortCourseStudio({
  courseId,
  sessions,
  materials,
  view = "all",
  hasCourseMeetingLink = false,
}: {
  courseId: string;
  sessions: ShortCourseSessionInfo[];
  materials: ShortCourseMaterialInfo[];
  view?: "all" | "sessions" | "materials";
  hasCourseMeetingLink?: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const sessionTitleRef = useRef<HTMLInputElement>(null);
  const [editingSession, setEditingSession] = useState<string>();
  const [linkEditor, setLinkEditor] = useState<{ id: string; value: string }>();
  const [session, setSession] = useState({ title: "", startsAt: "", endsAt: "", timeZone: "Asia/Kuala_Lumpur", meetingLink: "" });
  const [material, setMaterial] = useState(blankMaterial);
  const [editingMaterial, setEditingMaterial] = useState<string>();
  const materialTitleRef = useRef<HTMLInputElement>(null);
  const [removal, setRemoval] = useState<{ endpoint: string; label: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadFraction, setUploadFraction] = useState<number | null>(null);
  const [materialVisibility, setMaterialVisibility] = useState("all");
  const visibleMaterials = materials.filter((item) => materialVisibility === "all" || item.published === (materialVisibility === "published"));
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const { maxUploadSizeMB, maxUploadSizeBytes } = useUploadLimit();
  const [feedback, setFeedback] = useState<string | null>(null);

  async function saveSession(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const start = localDateTimeInZoneToDate(session.startsAt, session.timeZone.trim());
      const end = localDateTimeInZoneToDate(session.endsAt, session.timeZone.trim());
      if (!start || !end) {
        setError("Check the date, time, and time zone. This local time may not exist because of a clock change.");
        return;
      }
      if (end <= start) {
        setError("The end time must be later than the start time.");
        return;
      }
      const endpoint = `/api/short-courses/${courseId}/sessions` + (editingSession ? "/" + editingSession : "");
      const response = await fetch(endpoint, {
        method: editingSession ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: session.title,
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
          timeZone: session.timeZone.trim(),
          meetingLink: session.meetingLink.trim() || null,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error ?? "The class session could not be saved.");
        return;
      }
      setSession((current) => ({ ...current, title: "", startsAt: "", endsAt: "", meetingLink: "" }));
      setFeedback(editingSession ? "Class session updated." : "Class session added.");
      setEditingSession(undefined);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function editSession(item: ShortCourseSessionInfo) {
    setLinkEditor(undefined);
    setEditingSession(item.id);
    setError(null);
    setSession({ title: item.title, timeZone: item.timeZone, startsAt: toDatetimeLocal(item.startsAt, item.timeZone), endsAt: toDatetimeLocal(item.endsAt, item.timeZone), meetingLink: item.meetingLink ?? "" });
    sessionTitleRef.current?.focus();
  }

  async function saveMeetingLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!linkEditor) return;
    const meetingLink = linkEditor.value.trim() || null;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const response = await fetch(`/api/short-courses/${courseId}/sessions/${linkEditor.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingLink }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not save the meeting link.");
      setLinkEditor(undefined);
      setFeedback(meetingLink ? "Meeting link posted for enrolled students." : "Session meeting link cleared.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the meeting link.");
    } finally {
      setBusy(false);
    }
  }

  async function addMaterial(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingMaterial) {
      const { title, topic, description } = material;
      await updateMaterial(editingMaterial, { title, topic, description }, "Material details saved.", () => {
        setEditingMaterial(undefined);
        setMaterial(blankMaterial);
      });
      return;
    }
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Choose a study material file first.");
      return;
    }
    if (file.size > maxUploadSizeBytes && !canConvertImageToWebP(file)) {
      setError(`Choose a file no larger than ${formatUploadSizeMB(maxUploadSizeMB)}. PDF and Word files cannot be automatically compressed.`);
      return;
    }
    setBusy(true);
    setError(null);
    setUploadNotice(null);
    setUploadFraction(null);
    setUploading(true);
    setFeedback(null);
    try {
      const prepared = await prepareUploadFile(file, maxUploadSizeBytes);
      if (prepared.file.size > maxUploadSizeBytes) {
        setError(`Choose a file no larger than ${formatUploadSizeMB(maxUploadSizeMB)}.`);
        return;
      }
      if (prepared.convertedToWebP) setUploadNotice(`Image optimized to WebP (${formatUploadSizeMB(prepared.file.size / (1024 * 1024))}).`);
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(prepared.file);
      });
      const result = await uploadWithProgress(`/api/short-courses/${courseId}/materials`, {
        ...material, fileName: prepared.file.name, base64,
      }, setUploadFraction);
      if (!result.ok) throw new Error(result.error ?? "The study material could not be uploaded.");
      setMaterial(blankMaterial);
      if (fileRef.current) fileRef.current.value = "";
      setFeedback(`${prepared.convertedToWebP ? "Image optimized as WebP. " : ""}${material.published ? "Study material uploaded and published for enrolled students." : "Study material uploaded as a draft."}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not prepare the selected file.");
    } finally {
      setUploading(false);
      setBusy(false);
    }
  }

  async function updateMaterial(id: string, data: Partial<typeof blankMaterial>, message: string, onSuccess?: () => void) {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const response = await fetch(`/api/short-courses/${courseId}/materials/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not update the material.");
      onSuccess?.();
      setFeedback(message);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the material.");
    } finally {
      setBusy(false);
    }
  }

  function editMaterial(item: ShortCourseMaterialInfo) {
    setEditingMaterial(item.id);
    setError(null);
    setFeedback(null);
    setUploadNotice(null);
    setMaterial({ title: item.title, topic: item.topic ?? "", description: item.description ?? "", published: item.published });
    materialTitleRef.current?.focus();
  }

  async function remove(endpoint: string, label: string) {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const response = await fetch(endpoint, { method: "DELETE" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(result.error ?? `Could not remove ${label}.`);
        return;
      }
      setRemoval(undefined);
      setFeedback(`${label} removed.`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="course-studio-heading" className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700 dark:text-brand-300">Classroom management</p>
        <h2 id="course-studio-heading" className="mt-1 text-2xl font-bold">{view === "sessions" ? "Class schedule" : view === "materials" ? "Learning materials" : "Course classroom setup"}</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">{view === "sessions" ? "Set clear class times and secure meeting links. Enrolled students see the link when access is confirmed." : view === "materials" ? "Organize files into a useful learning library. Published materials are available to enrolled students." : "Manage the learning schedule and resource library in dedicated classroom sections."}</p>
      </div>
      <ConfirmRemoval name={removal?.label} detail="Students will no longer see this item in the classroom." busy={busy} error={error ?? undefined} onClose={() => setRemoval(undefined)} onConfirm={() => { if (removal) void remove(removal.endpoint, removal.label); }} />
      {!removal && error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200">{error}</p>}
      {uploadNotice && <p role="status" className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800 dark:bg-brand-900/30 dark:text-brand-200">{uploadNotice}</p>}
      {feedback && <p role="status" aria-live="polite" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200">{feedback}</p>}

      <div className={view === "all" ? "grid gap-5 xl:grid-cols-2" : "space-y-5"}>
        {(view === "all" || view === "sessions") && <div className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h3 className="font-semibold">{editingSession ? "Edit class details" : "Schedule a class"}</h3>
          </div>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <form onSubmit={saveSession} aria-busy={busy} className="grid gap-3 rounded-xl border border-line p-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label htmlFor="session-title">Class or lesson title</Label><Input ref={sessionTitleRef} id="session-title" required maxLength={120} value={session.title} onChange={(e) => setSession({ ...session, title: e.target.value })} placeholder="Week 1: Course introduction" /></div>
            <div><Label htmlFor="session-start">Starts</Label><Input id="session-start" required type="datetime-local" value={session.startsAt} onChange={(e) => setSession({ ...session, startsAt: e.target.value })} /></div>
            <div><Label htmlFor="session-end">Ends</Label><Input id="session-end" required type="datetime-local" value={session.endsAt} onChange={(e) => setSession({ ...session, endsAt: e.target.value })} /></div>
            <div><Label htmlFor="session-zone">Class time zone</Label><Input id="session-zone" required maxLength={80} list="short-course-time-zones" value={session.timeZone} onChange={(e) => setSession({ ...session, timeZone: e.target.value })} placeholder="Asia/Kuala_Lumpur" /><datalist id="short-course-time-zones">{COMMON_TIME_ZONES.map((zone) => <option key={zone} value={zone} />)}</datalist></div>
            <div><Label htmlFor="session-link">Meeting link (optional)</Label><Input id="session-link" type="url" maxLength={300} value={session.meetingLink} onChange={(e) => setSession({ ...session, meetingLink: e.target.value })} placeholder="https://meet.example.com/..." /></div>
            <p className="sm:col-span-2 text-xs text-ink-muted">Use the local time for the selected time zone. Add a meeting link now or post it from the class list when you are ready.</p>
            <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" disabled={busy}>{busy ? "Saving…" : editingSession ? "Save session changes" : "Add class session"}</Button>{editingSession && <Button type="button" variant="outline" disabled={busy} onClick={() => { setEditingSession(undefined); setError(null); setSession((current) => ({ ...current, title: "", startsAt: "", endsAt: "", meetingLink: "" })); }}>Cancel editing</Button>}</div>
          </form>
          <div className="divide-y divide-line dark:divide-navy-700">
            {sessions.length === 0 ? <p className="py-4 text-sm text-ink-muted">No class sessions yet.</p> : sessions.map((item) => (
              <div key={item.id} className="grid gap-3 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><p className="break-words font-semibold">{item.title}</p><Badge tone={item.meetingLink || hasCourseMeetingLink ? "green" : "amber"}>{item.meetingLink ? "Link posted" : hasCourseMeetingLink ? "Uses course link" : "Link pending"}</Badge></div>
                  <p className="text-sm text-ink-muted">{formatInTimeZone(item.startsAt, item.timeZone)} – {formatInTimeZone(item.endsAt, item.timeZone)} ({item.timeZone})</p>
                </div>
                {linkEditor?.id === item.id && <form onSubmit={saveMeetingLink} className="grid gap-2 rounded-lg border border-line bg-canvas-subtle p-3">
                  <Label htmlFor={`class-link-${item.id}`}>Class meeting URL</Label>
                  <Input id={`class-link-${item.id}`} type="url" maxLength={300} value={linkEditor.value} onChange={(event) => setLinkEditor({ id: item.id, value: event.target.value })} placeholder="https://meet.example.com/class" autoFocus />
                  <div className="flex flex-wrap gap-2"><Button type="submit" size="sm" disabled={busy}>{linkEditor.value.trim() ? "Post meeting link" : "Clear meeting link"}</Button><Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setLinkEditor(undefined)}>Cancel</Button></div>
                </form>}
                <div className="flex flex-wrap gap-1">{linkEditor?.id !== item.id && <Button type="button" variant="outline" size="sm" disabled={busy || editingSession === item.id} onClick={() => { setError(null); setFeedback(null); setLinkEditor({ id: item.id, value: item.meetingLink ?? "" }); }} aria-label={`${item.meetingLink ? "Update" : "Add"} meeting link for ${item.title}`}>{item.meetingLink ? "Update meeting link" : "Add meeting link"}</Button>}<Button type="button" variant="outline" size="sm" onClick={() => editSession(item)} disabled={busy} aria-label={"Edit " + item.title}>Edit</Button>
                <button type="button" disabled={busy} onClick={() => { setError(null); setRemoval({ endpoint: `/api/short-courses/${courseId}/sessions/${item.id}`, label: `class session “${item.title}”` }); }} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-900/30" aria-label={`Remove ${item.title}`}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                </button></div>
              </div>
            ))}
          </div>
          </div>
        </div>}

        {(view === "all" || view === "materials") && <div className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-sm dark:border-navy-700 dark:bg-navy-900 sm:p-6">
          <div className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h3 className="font-semibold">{editingMaterial ? "Edit material" : "Add a study file"}</h3>
          </div>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <form onSubmit={addMaterial} aria-busy={busy} className="space-y-3 rounded-xl border border-line p-4">
            <div><Label htmlFor="material-title">Material title</Label><Input ref={materialTitleRef} id="material-title" required maxLength={160} value={material.title} onChange={(e) => setMaterial({ ...material, title: e.target.value })} placeholder="Lecture notes" /></div>
            <div><Label htmlFor="material-topic">Topic (optional)</Label><Input id="material-topic" maxLength={80} list="short-course-material-topics" value={material.topic} onChange={(e) => setMaterial({ ...material, topic: e.target.value })} placeholder="Week 1 · Getting started" /><datalist id="short-course-material-topics">{[...new Set(materials.flatMap((item) => item.topic ? [item.topic] : []))].sort().map((topic) => <option key={topic} value={topic} />)}</datalist></div>
            <div><Label htmlFor="material-description">Description (optional)</Label><Textarea id="material-description" rows={2} maxLength={1000} value={material.description} onChange={(e) => setMaterial({ ...material, description: e.target.value })} /></div>
            {!editingMaterial && <div><Label htmlFor="material-file">File (PDF, JPEG, PNG, WebP, DOC, DOCX)</Label><Input ref={fileRef} id="material-file" required type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,application/pdf,image/jpeg,image/png,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" aria-describedby="material-file-size-help" onChange={(event) => {
              const selected = event.target.files?.[0];
              setUploadNotice(null);
              setError(selected && selected.size > maxUploadSizeBytes && !canConvertImageToWebP(selected)
                ? `Choose a file no larger than ${formatUploadSizeMB(maxUploadSizeMB)}. PDF and Word files cannot be automatically compressed.`
                : null);
              if (selected && selected.size > maxUploadSizeBytes && canConvertImageToWebP(selected)) {
                setUploadNotice(`This image will be resized/compressed to WebP before upload (maximum ${formatUploadSizeMB(maxUploadSizeMB)}).`);
              }
            }} /><p id="material-file-size-help" className="text-xs text-ink-muted">Maximum file size: {formatUploadSizeMB(maxUploadSizeMB)}. JPG/PNG images are optimized to WebP.</p></div>}
            {!editingMaterial && <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" checked={material.published} onChange={(e) => setMaterial({ ...material, published: e.target.checked })} /> Publish now so enrolled students can access it</label>}
            {uploading && <UploadProgress fraction={uploadFraction} />}
            <div className="flex flex-wrap gap-2"><Button type="submit" disabled={busy}>{editingMaterial ? "Save material details" : uploading ? "Uploading material…" : "Upload material"}</Button>{editingMaterial && <Button type="button" variant="outline" disabled={busy} onClick={() => { setEditingMaterial(undefined); setMaterial(blankMaterial); setError(null); }}>Cancel editing</Button>}</div>
          </form>
          <div className="min-w-0 space-y-3">
          <label className="flex flex-wrap items-center gap-2 text-sm font-semibold">Material visibility<select value={materialVisibility} onChange={(event) => setMaterialVisibility(event.target.value)} className="h-10 rounded-lg border border-line bg-white px-3 dark:bg-navy-900"><option value="all">All materials</option><option value="draft">Drafts</option><option value="published">Published</option></select></label>
          <div className="divide-y divide-line dark:divide-navy-700">
            {visibleMaterials.length === 0 ? <p className="py-4 text-sm text-ink-muted">No study materials in this view.</p> : visibleMaterials.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="flex min-w-0 items-start gap-2">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="break-words font-medium">{item.title}</p>
                    <p className="break-words text-xs text-ink-muted">{item.topic ? `${item.topic} · ` : ""}{item.fileName} · {formatBytes(item.fileSize)} · {item.published ? "Published" : "Draft"}</p>
                    {item.description && <p className="mt-1 text-sm text-ink-muted">{item.description}</p>}
                    <a href={`/api/short-courses/${courseId}/materials/${item.id}`} aria-label={`Download ${item.title}`} className="mt-1 inline-flex min-h-8 items-center gap-1 text-sm font-medium text-brand-700 underline dark:text-brand-300"><Download className="h-3.5 w-3.5" aria-hidden="true" /> Download</a>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1"><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => editMaterial(item)} aria-label={`Edit ${item.title}`}>Edit</Button><Button type="button" variant="outline" size="sm" disabled={busy || editingMaterial === item.id} onClick={() => void updateMaterial(item.id, { published: !item.published }, item.published ? "Material returned to drafts." : "Material published for enrolled students.")} aria-label={(item.published ? "Unpublish " : "Publish ") + item.title}>{item.published ? "Unpublish" : "Publish"}</Button><button type="button" disabled={busy || editingMaterial === item.id} onClick={() => { setError(null); setRemoval({ endpoint: `/api/short-courses/${courseId}/materials/${item.id}`, label: `study material “${item.title}”` }); }} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:bg-red-900/30" aria-label={`Remove ${item.title}`}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                </button></div>
              </div>
            ))}
          </div>
          </div>
          </div>
        </div>}
      </div>
    </section>
  );
}
