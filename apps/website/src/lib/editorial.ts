export const guideTopics = [
  { value: "", label: "All topics" },
  { value: "STUDY_GUIDE", label: "Study guides" },
  { value: "SCHOLARSHIP", label: "Scholarships" },
  { value: "PROGRAM", label: "Programs" },
  { value: "SHORT_COURSE", label: "Short courses" },
  { value: "NEWS", label: "Updates" },
];

export function guideTopic(value: string) {
  return guideTopics.find((item) => item.value === value)?.label ?? "Study abroad";
}

export const deadlineOptions = [
  { value: "", label: "Any deadline" },
  { value: "upcoming", label: "Upcoming deadlines" },
  { value: "closing-soon", label: "Closing in the next 30 days" },
  { value: "past", label: "Past deadline" },
  { value: "unlisted", label: "Deadline not listed" },
];

export function listingHref(path: string, filters: Record<string, string> = {}, page = 1, anchor = "") {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  if (page > 1) query.set("page", String(page));
  return `${path}${query.size ? `?${query}` : ""}${anchor ? `#${anchor}` : ""}`;
}

export function validDate(value?: string | null) {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
}

export function formatEditorialDate(date: Date, style: "medium" | "long" = "medium") {
  return new Intl.DateTimeFormat("en", { dateStyle: style, timeZone: "UTC" }).format(date);
}

export function pastDeadline(date: Date | null, now = new Date()) {
  return date !== null && date.getTime() < Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
}

export function publicWebUrl(value?: string | null) {
  try {
    const url = new URL(value ?? "");
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function categoryLabel(category: string) {
  return category.toLowerCase().replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
}
