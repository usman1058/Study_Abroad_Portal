import { NextRequest } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { serverError } from "@/lib/api";

const PAGE_SIZE = 12;
const durationFilters: Record<string, Prisma.IntNullableFilter> = {
  "up-to-12": { gt: 0, lte: 12 },
  "13-to-24": { gte: 13, lte: 24 },
  "over-24": { gt: 24 },
};

function selected(params: URLSearchParams, key: string, maxLength: number) {
  return [...new Set(params.getAll(key).map((value) => value.trim().slice(0, maxLength)).filter(Boolean))].slice(0, 20);
}

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const q = (params.get("q") ?? "").trim().slice(0, 120);
    const terms = q.split(/\s+/).filter(Boolean);
    const countries = selected(params, "country", 80);
    const university = (params.get("university") ?? "").trim().slice(0, 180);
    const tag = (params.get("tag") ?? "").trim().slice(0, 40);
    const levelsToMatch = selected(params, "level", 80);
    const fieldsToMatch = selected(params, "field", 100);
    const duration = params.get("duration") ?? "";
    const sort = params.get("sort") === "name-desc" ? "desc" : "asc";
    const page = Math.min(1000, Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1));
    const where: Prisma.ProgramWhereInput = {
      university: {
        isActive: true,
        ...(countries.length ? { country: { in: countries, mode: "insensitive" } } : {}),
        ...(university ? { name: { equals: university, mode: "insensitive" } } : {}),
      },
      ...(levelsToMatch.length ? { level: { in: levelsToMatch, mode: "insensitive" } } : {}),
      ...(fieldsToMatch.length ? { field: { in: fieldsToMatch, mode: "insensitive" } } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
      ...(Object.hasOwn(durationFilters, duration) ? { courseDurationMonths: durationFilters[duration] } : {}),
      ...(terms.length ? { AND: terms.map((term) => ({ OR: [
        { name: { contains: term, mode: "insensitive" } },
        { field: { contains: term, mode: "insensitive" } },
      ] })) } : {}),
    };

    const total = await prisma.program.count({ where });
    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const [programs, countryRows, levels, fields] = await Promise.all([
      prisma.program.findMany({
        where,
        orderBy: [{ name: sort }, { id: "asc" }],
        skip: (currentPage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true, slug: true, name: true, level: true, field: true, location: true,
          tuitionFee: true, applicationFee: true, visaApplicationFee: true, otherCharges: true, intakeDates: true, minGpa: true,
          courseDurationMonths: true, collegeRank: true, tags: true,
          university: { select: { name: true, country: true, city: true, logoUrl: true } },
        },
      }),
      prisma.university.findMany({ where: { isActive: true, programs: { some: {} } }, distinct: ["country"], orderBy: { country: "asc" }, select: { country: true } }),
      prisma.program.findMany({ where: { university: { isActive: true } }, distinct: ["level"], orderBy: { level: "asc" }, select: { level: true } }),
      prisma.program.findMany({ where: { university: { isActive: true } }, distinct: ["field"], orderBy: { field: "asc" }, select: { field: true } }),
    ]);

    const countryOptions = [...new Map(countryRows.map(({ country }) => {
      const normalized = country.trim().replace(/\s+/g, " ");
      return [normalized.toLocaleLowerCase(), normalized] as const;
    })).values()].sort((left, right) => left.localeCompare(right));

    return Response.json({
      programs,
      pagination: { page: currentPage, pageSize: PAGE_SIZE, total, pageCount },
      filters: { countries: countryOptions, levels: levels.map((item) => item.level), fields: fields.map((item) => item.field) },
    }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (error) {
    return serverError(error);
  }
}
