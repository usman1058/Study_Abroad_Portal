import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { BlogEditor } from "@/components/blog-editor";

export const metadata = { title: "Create blog article" };
export default async function NewBlogPostPage() {
  const user = await currentUser();
  if (!user) redirect("/");
  if (user.role !== "SUPER_ADMIN") redirect("/home");
  const [scholarships, programs, shortCourses] = await Promise.all([
    prisma.scholarship.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.program.findMany({ orderBy: [{ university: { name: "asc" } }, { name: "asc" }], select: { id: true, name: true, university: { select: { name: true } } }, take: 500 }),
    prisma.shortCourse.findMany({ where: { status: { not: "archived" } }, orderBy: { title: "asc" }, select: { id: true, title: true }, take: 300 }),
  ]);
  return <BlogEditor viewerId={user.id} options={{ scholarships, programs: programs.map(({ id, name, university }) => ({ id, name, universityName: university.name })), shortCourses }} />;
}
