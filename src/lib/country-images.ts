export type CountryImage = {
  imageUrl: string;
  sourceUrl?: string;
  attribution?: string;
};

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=85";
const CURATED_IMAGES: Record<string, string> = {
  malaysia: "https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=1400&q=85",
  italy: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1400&q=85",
  turkey: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1400&q=85",
};

export function parseCountryImages(value: unknown): Record<string, CountryImage> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const images: Record<string, CountryImage> = {};
  for (const [country, raw] of Object.entries(value)) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const item = raw as Record<string, unknown>;
    if (typeof item.imageUrl !== "string") continue;
    try {
      const url = new URL(item.imageUrl);
      if (url.protocol !== "https:") continue;
      images[country] = {
        imageUrl: url.toString(),
        ...(typeof item.sourceUrl === "string" && item.sourceUrl.startsWith("https://") ? { sourceUrl: item.sourceUrl } : {}),
        ...(typeof item.attribution === "string" ? { attribution: item.attribution.slice(0, 180) } : {}),
      };
    } catch { /* Ignore invalid image URLs. */ }
  }
  return images;
}

export function defaultCountryImage(country: string): CountryImage {
  const imageUrl = CURATED_IMAGES[country.trim().toLocaleLowerCase()] ?? FALLBACK_IMAGE;
  return {
    imageUrl,
    sourceUrl: "https://unsplash.com/",
    attribution: `Travel image for ${country}`,
  };
}

function plainText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
}

export async function findCountryImage(country: string): Promise<CountryImage> {
  try {
    const endpoint = new URL("https://commons.wikimedia.org/w/api.php");
    endpoint.search = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: `${country} landmark city`,
      gsrnamespace: "6",
      gsrlimit: "1",
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "1400",
      format: "json",
      origin: "*",
    }).toString();
    const response = await fetch(endpoint, {
      headers: { "User-Agent": "CheckMyUni/1.0 (destination image search; https://checkmyuni.com/contact)" },
      signal: AbortSignal.timeout(4_000),
    });
    if (!response.ok) return defaultCountryImage(country);
    const data = await response.json() as {
      query?: {
        pages?: Record<string, {
          imageinfo?: Array<{
            thumburl?: string;
            descriptionurl?: string;
            extmetadata?: Record<string, { value?: unknown }>;
          }>;
        }>;
      };
    };
    const image = Object.values(data.query?.pages ?? {})[0]?.imageinfo?.[0];
    if (!image?.thumburl || !image.descriptionurl) return defaultCountryImage(country);
    const metadata = image.extmetadata ?? {};
    const artist = plainText(metadata.Artist?.value);
    const license = plainText(metadata.LicenseShortName?.value);
    const attribution = [artist ? `Photo by ${artist}` : "Wikimedia Commons", license].filter(Boolean).join(" · ");
    return {
      imageUrl: image.thumburl,
      sourceUrl: image.descriptionurl,
      attribution: attribution.slice(0, 180),
    };
  } catch {
    return defaultCountryImage(country);
  }
}
