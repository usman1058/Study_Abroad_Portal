import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { serverError } from "@/lib/api";

export async function GET(req: NextRequest) {
  try {
    const now = new Date();
    await prisma.blogPost.updateMany({ where: { status: "SCHEDULED", scheduledAt: { lte: now } }, data: { status: "PUBLISHED", publishedAt: now } });
    const params = req.nextUrl.searchParams;
    const q = (params.get("q") ?? "").trim().slice(0, 100);
    const category = params.get("category") ?? "";
    const tag = (params.get("tag") ?? "").trim().slice(0, 40);
    const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
    const where = {
      status: "PUBLISHED" as const,
      publishedAt: { lte: now },
      ...(category && ["STUDY_GUIDE", "SCHOLARSHIP", "PROGRAM", "SHORT_COURSE", "NEWS"].includes(category) ? { category: category as "STUDY_GUIDE" | "SCHOLARSHIP" | "PROGRAM" | "SHORT_COURSE" | "NEWS" } : {}),
      ...(tag ? { tags: { has: tag } } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { excerpt: { contains: q, mode: "insensitive" as const } }, { tags: { has: q } }] } : {}),
    };
    const pageSize = 9;
    const [total, featured] = await Promise.all([
      prisma.blogPost.count({ where }),
      page === 1 && !q && !category && !tag ? prisma.blogPost.findFirst({ where: { status: "PUBLISHED", featured: true, publishedAt: { lte: now } }, orderBy: { publishedAt: "desc" }, select: { slug: true, title: true, excerpt: true, coverImageUrl: true, category: true, tags: true, publishedAt: true, authorName: true, author: { select: { firstName: true, lastName: true } } } }) : null,
    ]);
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, pageCount);
    const posts = await prisma.blogPost.findMany({ where, orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { slug: "asc" }], skip: (currentPage - 1) * pageSize, take: pageSize, select: { slug: true, title: true, excerpt: true, coverImageUrl: true, category: true, tags: true, publishedAt: true, authorName: true, author: { select: { firstName: true, lastName: true } }, scholarship: { select: { slug: true, name: true } }, program: { select: { slug: true, name: true } }, shortCourse: { select: { id: true, title: true } } } });
    return Response.json({ posts, featured, pagination: { page: currentPage, pageSize, total, pageCount } }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
  } catch (error) { return serverError(error); }
}
