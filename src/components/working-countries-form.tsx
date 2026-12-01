"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { canConvertImageToWebP, prepareUploadFile } from "@/lib/upload-image";
import { defaultCountryImage, type CountryImage } from "@/lib/country-images";

type CountryRow = { id: string; country: string; imageUrl: string; sourceUrl?: string; attribution?: string };

function toDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read this image."));
    reader.onerror = () => reject(new Error("Could not read this image."));
    reader.readAsDataURL(file);
  });
}

function initialRows(countries: string[], images: Record<string, CountryImage>): CountryRow[] {
  return countries.map((country) => {
    const image = images[country] ?? Object.entries(images).find(([name]) => name.toLocaleLowerCase() === country.toLocaleLowerCase())?.[1];
    return { id: crypto.randomUUID(), country, imageUrl: image?.imageUrl ?? "", sourceUrl: image?.sourceUrl, attribution: image?.attribution };
  });
}

export function WorkingCountriesForm({ initial, initialImages }: { initial: string[]; initialImages: Record<string, CountryImage> }) {
  const router = useRouter();
  const [rows, setRows] = useState(() => initialRows(initial, initialImages));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);
  const [maxImageBytes, setMaxImageBytes] = useState(5 * 1024 * 1024);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/public/upload-settings", { cache: "no-store" }).then((response) => response.ok ? response.json() : null)
      .then((result) => { if (typeof result?.maxUploadSizeMB === "number") setMaxImageBytes(result.maxUploadSizeMB * 1024 * 1024); }).catch(() => {});
  }, []);

  function updateRow(id: string, patch: Partial<CountryRow>) {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
  }

  async function uploadImage(id: string, file?: File) {
    if (!file) return;
    setUploading(id); setMessage("");
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choose a JPG, PNG, or WebP image.");
      const prepared = await prepareUploadFile(file, maxImageBytes);
      if (prepared.file.size > maxImageBytes) throw new Error(`Image exceeds the ${Math.floor(maxImageBytes / (1024 * 1024))} MB upload limit.`);
      const response = await fetch("/api/country-images", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl: await toDataUrl(prepared.file) }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not upload this image.");
      updateRow(id, { imageUrl: result.data.imageUrl, sourceUrl: undefined, attribution: "Image provided by CheckMyUni" });
      setMessage(prepared.convertedToWebP ? "Image optimized and uploaded." : "Image uploaded.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not upload this image.");
    } finally { setUploading(null); }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const countries = rows.map((row) => row.country.trim()).filter(Boolean);
      const countryImages = Object.fromEntries(rows.filter((row) => row.country.trim()).map((row) => [row.country.trim(), { imageUrl: row.imageUrl, sourceUrl: row.sourceUrl, attribution: row.attribution }]));
      const response = await fetch("/api/working-countries", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ countries, countryImages }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { setMessage(result.error ?? "Could not save countries."); return; }
      setRows(initialRows(result.data.countries, result.data.countryImages ?? {}));
      setMessage("Destination countries and images saved."); router.refresh();
    } catch { setMessage("Network error. Please retry."); }
    finally { setBusy(false); }
  }

  return <form onSubmit={save} className="space-y-4">
    <div><p className="text-sm text-ink-muted">Add each supported destination and choose its title image. If you leave the image blank for a new country, we’ll find a matching Wikimedia Commons image when you save; a built-in online travel image is used if no match is available.</p></div>
    <div className="space-y-4">
      {rows.map((row) => {
        const previewUrl = row.imageUrl || defaultCountryImage(row.country || "Study abroad").imageUrl;
        return <div key={row.id} className="grid gap-4 rounded-2xl border border-line bg-canvas-subtle/50 p-4 dark:border-navy-700 dark:bg-navy-900/50 sm:grid-cols-[minmax(0,1fr)_minmax(15rem,.9fr)]">
          <div className="space-y-3">
            <label className="block text-sm font-semibold">Country name<input required minLength={2} maxLength={80} value={row.country} onChange={(event) => updateRow(row.id, { country: event.target.value })} placeholder="For example, Malaysia" className="mt-1 min-h-11 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-950" /></label>
            <label className="block text-sm font-semibold">Title image URL <span className="font-normal text-ink-muted">(optional)</span><input type="url" value={row.imageUrl} onChange={(event) => updateRow(row.id, { imageUrl: event.target.value, sourceUrl: undefined, attribution: "Image provided by CheckMyUni" })} placeholder="Paste an https:// image URL or upload below" className="mt-1 min-h-11 w-full rounded-lg border border-line-strong bg-white px-3 text-sm dark:bg-navy-950" /></label>
            <div className="flex flex-wrap items-center gap-3"><label htmlFor={`country-image-${row.id}`} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-line-strong bg-white px-3 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700 dark:bg-navy-950"><ImagePlus aria-hidden="true" className="h-4 w-4" />{uploading === row.id ? "Uploading…" : row.imageUrl ? "Replace image" : "Upload image"}</label><input id={`country-image-${row.id}`} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading !== null || busy} onChange={(event) => { void uploadImage(row.id, event.target.files?.[0]); event.currentTarget.value = ""; }} /><span className="text-xs text-ink-muted">JPG, PNG, or WebP · up to {Math.floor(maxImageBytes / (1024 * 1024))} MB</span></div>
            {row.sourceUrl && row.attribution && <p className="text-xs text-ink-muted">Online image: <a href={row.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">{row.attribution}</a></p>}
          </div>
          <div className="relative min-h-40 overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-violet-100"><Image src={previewUrl} alt={`${row.country || "Destination"} title image preview`} fill unoptimized sizes="(max-width: 640px) 100vw, 500px" className="object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-navy/60 via-transparent to-transparent" /><p className="absolute bottom-3 left-4 font-display text-xl font-extrabold text-white drop-shadow">{row.country || "Country title image"}</p></div>
          <button type="button" onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))} className="inline-flex min-h-9 items-center gap-2 text-sm font-semibold text-red-700 hover:text-red-800 sm:col-span-2"><Trash2 aria-hidden="true" className="h-4 w-4" />Remove country</button>
        </div>;
      })}
    </div>
    <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setRows((current) => [...current, { id: crypto.randomUUID(), country: "", imageUrl: "" }])} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line-strong px-4 text-sm font-semibold hover:bg-canvas-subtle dark:border-navy-700"><Plus aria-hidden="true" className="h-4 w-4" />Add country</button><button disabled={busy || uploading !== null} className="min-h-10 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save countries"}</button></div>
    {message && <p role="status" className="text-sm text-ink-muted">{message}</p>}
  </form>;
}
