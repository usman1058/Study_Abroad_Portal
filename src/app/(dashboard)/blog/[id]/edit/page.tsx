import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { BlogEditor } from "@/components/blog-editor";

export const metadata = { title: "Edit blog article" };
export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/home");
  const { id } = await params;
  const [post, scholarships, programs, shortCourses] = await Promise.all([
    prisma.blogPost.findUnique({ where: { id } }),
    prisma.scholarship.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.program.findMany({ orderBy: [{ university: { name: "asc" } }, { name: "asc" }], select: { id: true, name: true, university: { select: { name: true } } }, take: 500 }),
    prisma.shortCourse.findMany({ where: { status: { not: "archived" } }, orderBy: { title: "asc" }, select: { id: true, title: true }, take: 300 }),
  ]);
  if (!post) notFound();
  const initial = { ...post, scheduledAt: post.scheduledAt?.toISOString() ?? null };
  return <BlogEditor viewerId={user.id} initial={initial} options={{ scholarships, programs: programs.map(({ id: programId, name, university }) => ({ id: programId, name, universityName: university.name })), shortCourses }} />;
}
