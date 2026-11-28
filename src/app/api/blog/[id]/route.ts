import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { blogPostData, blogPostSchema } from "@/lib/blog-validation";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can manage blog posts.", 403);
    const { id } = await params;
    const post = await prisma.blogPost.findUnique({ where: { id } });
    if (!post) return fail("Blog post not found.", 404);
    return ok(post);
  } catch (error) { return serverError(error); }
}

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can manage blog posts.", 403);
    const { id } = await params;
    const parsed = blogPostSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Review the blog post fields.", 422);
    const before = await prisma.blogPost.findUnique({ where: { id }, select: { id: true, title: true, status: true } });
    if (!before) return fail("Blog post not found.", 404);
    const input = parsed.data;
    const clash = await prisma.blogPost.findFirst({ where: { slug: input.slug, id: { not: id } }, select: { id: true } });
    if (clash) return fail("That URL slug is already in use. Choose another one.", 409);
    const post = await prisma.blogPost.update({ where: { id }, data: blogPostData(input), select: { id: true, slug: true, title: true, status: true } });
    await logAudit({ actorId: user.id, action: "update", entityType: "BlogPost", entityId: id, before, after: { title: post.title, status: post.status } });
    return ok(post);
  } catch (error) { return serverError(error); }
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can manage blog posts.", 403);
    const { id } = await params;
    const post = await prisma.blogPost.findUnique({ where: { id }, select: { id: true, title: true } });
    if (!post) return fail("Blog post not found.", 404);
    await prisma.blogPost.delete({ where: { id } });
    await logAudit({ actorId: user.id, action: "delete", entityType: "BlogPost", entityId: id, before: post });
    return ok({ id });
  } catch (error) { return serverError(error); }
}
