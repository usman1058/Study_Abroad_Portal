export type PublicProgram = {
  id: string;
  slug: string | null;
  name: string;
  level: string;
  field: string;
  location: string | null;
  tuitionFee: string | number;
  applicationFee: string | number | null;
  intakeDates: string[];
  requiredDocuments?: string[];
  minGpa: number | null;
  visaRequired?: boolean;
  tags?: string[];
  whyHighlights?: unknown;
  offerTurnaroundDays?: number | null;
  collegeRank?: string | null;
  eligibilityCriteria?: string[];
  courseDurationMonths?: number | null;
  universityLogoUrl?: string | null;
  university: { name: string; country: string; city: string | null; website?: string | null; logoUrl?: string | null };
};

export type ProgramFilters = { q?: string; country?: string | string[]; level?: string; field?: string; page?: string | number };
export type ProgramListing = {
  available: boolean;
  programs: PublicProgram[];
  pagination: { page: number; pageSize: number; total: number; pageCount: number };
  filters: { countries: string[]; levels: string[]; fields: string[] };
};

export type PublicDestination = {
  country: string;
  slug: string;
  image: { imageUrl: string; sourceUrl?: string; attribution?: string };
  programCount: number;
  universityCount: number;
  cityCount: number;
  levels: { level: string; count: number }[];
  topFields: { field: string; count: number }[];
  universities: { name: string; city: string | null; logoUrl: string | null; programCount: number }[];
};

export type PublicBlogCard = {
  slug: string; title: string; excerpt: string; coverImageUrl: string | null; category: string; tags: string[]; publishedAt: string | null;
  authorName?: string | null;
  author: { firstName: string; lastName: string };
  scholarship?: { slug: string; name: string } | null; program?: { slug: string | null; name: string } | null; shortCourse?: { id: string; title: string } | null;
};
export type PublicBlogPost = PublicBlogCard & { contentMarkdown: string; seoTitle: string | null; seoDescription: string | null; adBreakAfterParagraph: number; relatedPosts?: PublicBlogCard[] };
export type PublicScholarship = {
  slug: string; name: string; providerName: string | null; description: string; category: string; awardType: string;
  awardValue: string | number | null; awardCurrency: string; eligibleCountries: string[]; studyLevels: string[]; subject: string | null; deadline: string | null;
  universities: { university: { name: string; country: string; city?: string | null; website?: string | null } }[];
  programs: { program: { slug?: string | null; name: string; level?: string; field?: string; university?: { name: string; country?: string } } }[];
  eligibilityCriteria?: string[]; applicationUrl?: string | null; blogPosts?: { slug: string; title: string; excerpt: string; publishedAt: string | null }[];
};

export type PublicAdPlacement = {
  key: string;
  enabled: boolean;
  provider: "ADSENSE" | "ADSTERRA";
  format: "BANNER" | "NATIVE" | "POPUNDER" | "SOCIAL_BAR" | "SMARTLINK";
  adsenseSlot: string;
  desktopCode: string;
  mobileCode: string;
  useSameCodeOnMobile: boolean;
  desktopSize: string;
  mobileSize: string;
};

export async function getPublicAdPlacements(): Promise<{ placements: PublicAdPlacement[]; configuredKeys: string[] }> {
  try {
    const response = await fetch(`${apiBase()}/api/public/ad-placements`, { next: { revalidate: 120 } });
    if (!response.ok) throw new Error("Ad placements unavailable");
    return await response.json() as { placements: PublicAdPlacement[]; configuredKeys: string[] };
  } catch { return { placements: [], configuredKeys: [] }; }
}

function apiBase() {
  if (process.env.NODE_ENV === "production") return "https://portal.checkmyuni.com";
  const candidate = process.env.PORTAL_API_BASE_URL;
  if (candidate) {
    try {
      const url = new URL(candidate);
      if (!url.hostname.toLowerCase().endsWith(".vercel.app")) return url.origin;
    } catch { /* use the local portal */ }
  }
  return "http://localhost:3000";
}

export function portalUrl(path = "") {
  let origin = "http://localhost:3000";
  if (process.env.NODE_ENV === "production") origin = "https://portal.checkmyuni.com";
  else if (process.env.NEXT_PUBLIC_PORTAL_URL) {
    try {
      const url = new URL(process.env.NEXT_PUBLIC_PORTAL_URL);
      if (!url.hostname.toLowerCase().endsWith(".vercel.app")) origin = url.origin;
    } catch { /* use the local portal */ }
  }
  return `${origin}${path}`;
}

export async function getWhatsAppNumber(): Promise<string> {
  try {
    const response = await fetch(`${apiBase()}/api/public/contact-settings`, { next: { revalidate: 300 } });
    if (!response.ok) return "";
    const data = await response.json() as { whatsappNumber?: string };
    const number = (data.whatsappNumber ?? "").replace(/\D/g, "");
    return /^\d{7,15}$/.test(number) ? number : "";
  } catch {
    return "";
  }
}

export async function getPrograms(filters: ProgramFilters = {}): Promise<ProgramListing> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) if (item) params.append(key, String(item));
  }
  try {
    const response = await fetch(`${apiBase()}/api/public/programs?${params}`, { next: { revalidate: 300 } });
    if (!response.ok) throw new Error("Catalog unavailable");
    return { ...await response.json() as Omit<ProgramListing, "available">, available: true };
  } catch {
    return { available: false, programs: [], pagination: { page: 1, pageSize: 12, total: 0, pageCount: 1 }, filters: { countries: [], levels: [], fields: [] } };
  }
}

export async function getDestinations(): Promise<{ available: boolean; destinations: PublicDestination[] }> {
  try {
    const response = await fetch(`${apiBase()}/api/public/destinations`, { next: { revalidate: 300 } });
    if (!response.ok) throw new Error("Destination catalog unavailable");
    return { available: true, ...await response.json() as { destinations: PublicDestination[] } };
  } catch {
    return { available: false, destinations: [] };
  }
}

export async function getProgram(id: string): Promise<PublicProgram | null> {
  try {
    const response = await fetch(`${apiBase()}/api/public/programs/${encodeURIComponent(id)}`, { next: { revalidate: 300 } });
    if (!response.ok) return null;
    const result = await response.json() as { program?: PublicProgram };
    return result.program ?? null;
  } catch {
    return null;
  }
}

export async function getBlogListing(filters: { q?: string; category?: string; tag?: string; page?: string | number } = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
  try {
    const response = await fetch(`${apiBase()}/api/public/blog?${params}`, { next: { revalidate: 60 } });
    if (!response.ok) throw new Error("Blog is unavailable");
    return { available: true, ...await response.json() as { posts: PublicBlogCard[]; featured: PublicBlogCard | null; pagination: { page: number; pageSize: number; total: number; pageCount: number } } };
  } catch {
    return { available: false, posts: [] as PublicBlogCard[], featured: null, pagination: { page: 1, pageSize: 9, total: 0, pageCount: 1 } };
  }
}

export async function getBlogPost(slug: string): Promise<PublicBlogPost | null> {
  try {
    const response = await fetch(`${apiBase()}/api/public/blog/${encodeURIComponent(slug)}`, { next: { revalidate: 60 } });
    if (!response.ok) return null;
    return (await response.json() as { post?: PublicBlogPost }).post ?? null;
  } catch { return null; }
}

export async function getScholarshipListing(filters: { q?: string; country?: string; category?: string; level?: string; page?: string | number } = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, String(value));
  try {
    const response = await fetch(`${apiBase()}/api/public/scholarships?${params}`, { next: { revalidate: 120 } });
    if (!response.ok) throw new Error("Scholarship catalog is unavailable");
    return { available: true, ...await response.json() as { scholarships: PublicScholarship[]; countries: string[]; categories: string[]; studyLevels: string[]; pagination: { page: number; pageSize: number; total: number; pageCount: number } } };
  } catch {
    return { available: false, scholarships: [] as PublicScholarship[], countries: [] as string[], categories: [] as string[], studyLevels: [] as string[], pagination: { page: 1, pageSize: 12, total: 0, pageCount: 1 } };
  }
}

export async function getScholarship(slug: string): Promise<PublicScholarship | null> {
  try {
    const response = await fetch(`${apiBase()}/api/public/scholarships/${encodeURIComponent(slug)}`, { next: { revalidate: 120 } });
    if (!response.ok) return null;
    return (await response.json() as { scholarship?: PublicScholarship }).scholarship ?? null;
  } catch { return null; }
}

export function formatMoney(value: string | number | null | undefined, currency = "MYR") {
  if (value === null || value === undefined || value === "") return "Ask us for current fees";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "Ask us for current fees";
  // A zero fee means the amount has not been published yet, not that study is free.
  if (amount === 0) return "Fee on request";
  return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

const PROGRAM_LEVEL_LABELS: Record<string, string> = {
  undergrad: "Undergrad",
  postgrad: "Postgrad",
  phd: "PhD",
  mbbs: "MBBS",
  diploma: "Diploma",
  foundation: "Foundation",
  english: "English",
  other: "Other",
};

export function programLevelLabel(level: string | null | undefined) {
  if (!level) return "Study level";
  return PROGRAM_LEVEL_LABELS[level.toLowerCase()] ?? level.charAt(0).toUpperCase() + level.slice(1);
}

export function formatDuration(months?: number | null) {
  if (!months) return "Duration varies";
  const years = Math.floor(months / 12);
  const remaining = months % 12;
  return [years ? `${years} ${years === 1 ? "year" : "years"}` : "", remaining ? `${remaining} months` : ""].filter(Boolean).join(" ");
}

export function programHref(program: PublicProgram) {
  return `/applications/${encodeURIComponent(program.slug || program.id)}`;
}
