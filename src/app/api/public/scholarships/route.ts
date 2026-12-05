import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { serverError } from "@/lib/api";
import { ScholarshipCategory } from "@/generated/prisma/client";

export async function GET(req: NextRequest) {
  try {
    const params = req.nextUrl.searchParams;
    const q = (params.get("q") ?? "").trim().slice(0, 100);
    const country = (params.get("country") ?? "").trim().slice(0, 80);
    const categoryParam = (params.get("category") ?? "").trim().slice(0, 80);
    const category = Object.values(ScholarshipCategory).find((value) => value.toLowerCase() === categoryParam.toLowerCase()) ?? "";
    const level = (params.get("level") ?? "").trim().slice(0, 80);
    const deadlineFilter = params.get("deadline");
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const inThirtyDays = new Date(today);
    inThirtyDays.setUTCDate(today.getUTCDate() + 30);
    const deadline = deadlineFilter === "closing-soon" ? { gte: today, lte: inThirtyDays }
      : deadlineFilter === "upcoming" ? { gte: today }
      : deadlineFilter === "past" ? { lt: today }
      : deadlineFilter === "unlisted" ? null : undefined;
    const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
    const where = { isActive: true, ...(deadline === undefined ? {} : { deadline }), ...(country ? { eligibleCountries: { has: country } } : {}), ...(category ? { category } : {}), ...(level ? { studyLevels: { has: level } } : {}), ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }, { subject: { contains: q, mode: "insensitive" as const } }, { providerName: { contains: q, mode: "insensitive" as const } }] } : {}) };
    const pageSize = 12;
    const [total, countryRows] = await Promise.all([
      prisma.scholarship.count({ where }),
      prisma.scholarship.findMany({ where: { isActive: true }, select: { eligibleCountries: true, category: true, studyLevels: true } }),
    ]);
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, pageCount);
    const scholarships = await prisma.scholarship.findMany({
      where, orderBy: [{ deadline: "asc" }, { name: "asc" }, { slug: "asc" }], skip: (currentPage - 1) * pageSize, take: pageSize,
      select: { slug: true, name: true, providerName: true, description: true, category: true, awardType: true, awardValue: true, awardCurrency: true, eligibleCountries: true, studyLevels: true, subject: true, deadline: true, universities: { select: { university: { select: { name: true, country: true } } } }, programs: { select: { program: { select: { name: true } } } } },
    });
    return Response.json({ scholarships, countries: [...new Set(countryRows.flatMap((row) => row.eligibleCountries))].sort(), categories: [...new Set(countryRows.map((row) => row.category).filter(Boolean))].sort(), studyLevels: [...new Set(countryRows.flatMap((row) => row.studyLevels))].sort(), pagination: { page: currentPage, pageSize, total, pageCount } }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
  } catch (error) { return serverError(error); }
}
