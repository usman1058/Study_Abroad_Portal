import { prisma } from "@/lib/db";
import { serverError } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const now = new Date();
    await prisma.blogPost.updateMany({ where: { status: "SCHEDULED", scheduledAt: { lte: now } }, data: { status: "PUBLISHED", publishedAt: now } });
    const post = await prisma.blogPost.findFirst({ where: { slug, status: "PUBLISHED", publishedAt: { lte: now } }, select: { slug: true, title: true, excerpt: true, contentMarkdown: true, coverImageUrl: true, category: true, tags: true, seoTitle: true, seoDescription: true, publishedAt: true, adBreakAfterParagraph: true, authorName: true, author: { select: { firstName: true, lastName: true } }, scholarship: { where: { isActive: true }, select: { slug: true, name: true } }, program: { where: { university: { isActive: true } }, select: { id: true, slug: true, name: true } }, shortCourse: { select: { id: true, title: true } } } });
    if (!post) return Response.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
    const relatedPosts = await prisma.blogPost.findMany({
      where: { slug: { not: slug }, status: "PUBLISHED", publishedAt: { lte: now }, OR: [{ category: post.category }, ...(post.tags.length ? [{ tags: { hasSome: post.tags } }] : [])] },
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }], take: 3,
      select: { slug: true, title: true, excerpt: true, coverImageUrl: true, category: true, tags: true, publishedAt: true, authorName: true, author: { select: { firstName: true, lastName: true } } },
    });
    return Response.json({ post: { ...post, relatedPosts } }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
  } catch (error) { return serverError(error); }
}
