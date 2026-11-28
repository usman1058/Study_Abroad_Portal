import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { blogPostData, blogPostSchema } from "@/lib/blog-validation";
import { slugify } from "@/lib/slug";

async function uniqueSlug(value: string) {
  const base = slugify(value);
  let candidate = base;
  let suffix = 2;
  while (await prisma.blogPost.findUnique({ where: { slug: candidate }, select: { id: true } })) candidate = `${base}-${suffix++}`;
  return candidate;
}

export async function GET(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can manage blog posts.", 403);
    const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
    const status = req.nextUrl.searchParams.get("status") ?? "";
    const where = {
      ...(status && ["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"].includes(status) ? { status: status as "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED" } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { slug: { contains: q, mode: "insensitive" as const } }] } : {}),
    };
    const [posts, counts] = await Promise.all([
      prisma.blogPost.findMany({ where, orderBy: [{ updatedAt: "desc" }], take: 100, select: { id: true, slug: true, title: true, excerpt: true, category: true, status: true, featured: true, scheduledAt: true, publishedAt: true, updatedAt: true } }),
      prisma.blogPost.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);
    return ok({ posts, counts: Object.fromEntries(counts.map((count) => [count.status, count._count._all])) });
  } catch (error) { return serverError(error); }
}

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can publish blog posts.", 403);
    const parsed = blogPostSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Review the blog post fields.", 422);
    const input = parsed.data;
    const post = await prisma.blogPost.create({ data: { ...blogPostData(input), authorId: user.id, slug: await uniqueSlug(input.slug || input.title) }, select: { id: true, slug: true, title: true, status: true } });
    await logAudit({ actorId: user.id, action: "create", entityType: "BlogPost", entityId: post.id, after: { title: post.title, status: post.status } });
    return ok(post, { status: 201 });
  } catch (error) { return serverError(error); }
}
