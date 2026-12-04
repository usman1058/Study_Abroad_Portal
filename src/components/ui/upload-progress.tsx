export function UploadProgress({ fraction }: { fraction: number | null }) {
  const label = fraction === null ? "Preparing file…" : fraction === 1 ? "Finishing upload…" : "Uploading file…";
  return <div className="mb-3 space-y-1">
    <p role="status" className="text-sm text-ink-muted">{label}</p>
    <progress aria-label="Upload progress" value={fraction === null || fraction === 1 ? undefined : fraction} max={1} className="block h-2 w-full accent-brand-600" />
  </div>;
}
