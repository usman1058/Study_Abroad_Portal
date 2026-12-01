import { prisma } from "@/lib/db";
import { serverError } from "@/lib/api";
import { defaultCountryImage, parseCountryImages } from "@/lib/country-images";

// Static country slugs keep /destinations/[country] links stable even if the
// display name changes its casing or spacing.
function countrySlug(country: string) {
  return country
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type LevelRow = { country: string; level: string; count: number };
type FieldRow = { country: string; field: string; count: number };

export async function GET() {
  try {
    const [universities, levelRows, fieldRows, imageSetting] = await Promise.all([
      prisma.university.findMany({
        where: { isActive: true, programs: { some: {} } },
        select: {
          name: true,
          city: true,
          country: true,
          logoUrl: true,
          _count: { select: { programs: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.$queryRaw<LevelRow[]>`
        SELECT u."country" AS country, p."level" AS level, COUNT(*)::int AS count
        FROM "Program" p
        JOIN "University" u ON u.id = p."universityId"
        WHERE u."isActive" = true
        GROUP BY u."country", p."level"
      `,
      prisma.$queryRaw<FieldRow[]>`
        SELECT country, field, count
        FROM (
          SELECT
            u."country" AS country,
            p."field" AS field,
            COUNT(*)::int AS count,
            ROW_NUMBER() OVER (PARTITION BY u."country" ORDER BY COUNT(*) DESC, p."field" ASC) AS rank
          FROM "Program" p
          JOIN "University" u ON u.id = p."universityId"
          WHERE u."isActive" = true
          GROUP BY u."country", p."field"
        ) ranked
        WHERE rank <= 6
      `,
      prisma.portalSetting.findUnique({ where: { key: "countryImages" }, select: { value: true } }),
    ]);
    let countryImages = {} as ReturnType<typeof parseCountryImages>;
    try { countryImages = parseCountryImages(imageSetting ? JSON.parse(imageSetting.value) : null); } catch { /* Fall back to online default images. */ }

    const levelsByCountry = new Map<string, { level: string; count: number }[]>();
    for (const row of levelRows) {
      const list = levelsByCountry.get(row.country) ?? [];
      list.push({ level: row.level, count: Number(row.count) });
      levelsByCountry.set(row.country, list);
    }

    const fieldsByCountry = new Map<string, { field: string; count: number }[]>();
    for (const row of fieldRows) {
      const list = fieldsByCountry.get(row.country) ?? [];
      list.push({ field: row.field, count: Number(row.count) });
      fieldsByCountry.set(row.country, list);
    }

    const universitiesByCountry = new Map<string, typeof universities>();
    for (const university of universities) {
      const list = universitiesByCountry.get(university.country) ?? [];
      list.push(university);
      universitiesByCountry.set(university.country, list);
    }

    const destinations = Array.from(universitiesByCountry, ([country, items]) => {
      const countryUniversities = items
        .slice()
        .sort((a, b) => b._count.programs - a._count.programs || a.name.localeCompare(b.name));
      const cities = new Set(countryUniversities.map((item) => item.city).filter((city): city is string => Boolean(city)));
      const programCount = countryUniversities.reduce((sum, item) => sum + item._count.programs, 0);

      return {
        country,
        slug: countrySlug(country),
        image: countryImages[country] ?? Object.entries(countryImages).find(([name]) => name.toLocaleLowerCase() === country.toLocaleLowerCase())?.[1] ?? defaultCountryImage(country),
        programCount,
        universityCount: countryUniversities.length,
        cityCount: cities.size,
        levels: (levelsByCountry.get(country) ?? []).sort((a, b) => b.count - a.count || a.level.localeCompare(b.level)),
        topFields: (fieldsByCountry.get(country) ?? []).sort((a, b) => b.count - a.count || a.field.localeCompare(b.field)),
        universities: countryUniversities.map((item) => ({
          name: item.name,
          city: item.city,
          logoUrl: item.logoUrl,
          programCount: item._count.programs,
        })),
      };
    });

    destinations.sort((a, b) => b.programCount - a.programCount || a.country.localeCompare(b.country));

    return Response.json(
      { destinations },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch (error) {
    return serverError(error);
  }
}
