export function programSelection(value: string | string[] | null | undefined) {
  return typeof value === "string" && /^[\w-]{1,64}$/.test(value) ? value : undefined;
}

export function studentEntryPath(programId?: string) {
  return programId ? `/apply?programId=${encodeURIComponent(programId)}` : "/student-home";
}

export function studentLoginPath(programId?: string) {
  const params = new URLSearchParams({ next: studentEntryPath(programId) });
  return `/student/login?${params}`;
}

export function studentShortlistPath(programId: string) {
  return `/shortlist-add?programId=${encodeURIComponent(programId)}`;
}

export function publicWebsiteOrigins() {
  const configured = process.env.PUBLIC_WEBSITE_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [];
  const origins = new Set(["https://checkmyuni.com", "https://www.checkmyuni.com", ...configured]);
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3001");
    origins.add("http://127.0.0.1:3001");
  }
  return origins;
}
