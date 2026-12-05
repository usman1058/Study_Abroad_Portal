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
