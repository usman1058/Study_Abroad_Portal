import { z } from "zod";
import { prisma } from "@/lib/db";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { normalizeCountryList, getWorkingCountries } from "@/lib/working-countries";
import { findCountryImage, parseCountryImages, type CountryImage } from "@/lib/country-images";

export async function GET() {
  try {
    const { error } = await requireUser();
    if (error) return error;
    const [countries, setting] = await Promise.all([
      getWorkingCountries(),
      prisma.portalSetting.findUnique({ where: { key: "countryImages" }, select: { value: true } }),
    ]);
    let countryImages: Record<string, CountryImage> = {};
    try { countryImages = parseCountryImages(setting ? JSON.parse(setting.value) : null); } catch { /* Use an empty image map. */ }
    return ok({ countries, countryImages }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}

export async function PUT(request: Request) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only an administrator can update working countries.", 403);
    const parsed = z.object({
      countries: z.array(z.string().trim().min(2).max(80)).min(1).max(100),
      countryImages: z.record(z.string().trim().min(2).max(80), z.object({ imageUrl: z.string().max(2048).optional() }).passthrough()).optional(),
    }).safeParse(await request.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Country list is invalid.", 422);
    const countries = normalizeCountryList(parsed.data.countries);
    if (!countries.length) return fail("Add at least one valid working country.", 422);
    const [previousCountries, existingSetting] = await Promise.all([
      getWorkingCountries(),
      prisma.portalSetting.findUnique({ where: { key: "countryImages" }, select: { value: true } }),
    ]);
    let countryImages: Record<string, CountryImage> = {};
    try { countryImages = parseCountryImages(existingSetting ? JSON.parse(existingSetting.value) : null); } catch { /* Replace malformed image settings. */ }
    const imageLookups: string[] = [];
    for (const country of countries) {
      const supplied = parsed.data.countryImages?.[country]?.imageUrl?.trim();
      if (supplied) {
        try {
          const imageUrl = new URL(supplied);
          if (imageUrl.protocol !== "https:") return fail("Country image URLs must use HTTPS.", 422);
          const previous = countryImages[country] ?? Object.entries(countryImages).find(([name]) => name.toLocaleLowerCase() === country.toLocaleLowerCase())?.[1];
          countryImages[country] = previous?.imageUrl === imageUrl.toString() ? previous : { imageUrl: imageUrl.toString(), attribution: "Image provided by CheckMyUni" };
          continue;
        } catch {
          return fail(`Enter a valid HTTPS image URL for ${country}.`, 422);
        }
      }
      if (!previousCountries.some((existing) => existing.toLocaleLowerCase() === country.toLocaleLowerCase()) || !countryImages[country]) {
        imageLookups.push(country);
      }
    }
    for (let index = 0; index < imageLookups.length; index += 6) {
      const batch = imageLookups.slice(index, index + 6);
      const results = await Promise.all(batch.map((country) => findCountryImage(country)));
      batch.forEach((country, batchIndex) => { countryImages[country] = results[batchIndex]; });
    }
    await prisma.$transaction([
      prisma.portalSetting.upsert({ where: { key: "workingCountries" }, create: { key: "workingCountries", value: JSON.stringify(countries) }, update: { value: JSON.stringify(countries) } }),
      prisma.portalSetting.upsert({ where: { key: "countryImages" }, create: { key: "countryImages", value: JSON.stringify(countryImages) }, update: { value: JSON.stringify(countryImages) } }),
    ]);
    return ok({ countries, countryImages }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
