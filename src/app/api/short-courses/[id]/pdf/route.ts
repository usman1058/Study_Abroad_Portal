import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/api";
import { shortCoursePdfBuffer } from "@/lib/pdf";
import { programPdfBrand } from "@/lib/program-pdf-brand";
import { toNum } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

export const revalidate = 0;

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const auth = await requireUser();
    if (auth.error) return auth.error;
    const course = await prisma.shortCourse.findUnique({ where: { id } });
    if (!course) return new Response("Course not found", { status: 404 });
    if (course.status !== "active" && auth.user.role !== "SUPER_ADMIN") {
      if (auth.user.role !== "STUDENT") return new Response("Course not found", { status: 404 });
      const enrollment = await prisma.shortCourseEnrollment.findUnique({
        where: { studentId_shortCourseId: { studentId: auth.user.id, shortCourseId: id } },
        select: { id: true },
      });
      if (!enrollment) return new Response("Course not found", { status: 404 });
    }
    const buffer = await shortCoursePdfBuffer({
      agency: await programPdfBrand(auth.user),
      title: course.title, provider: course.provider, category: course.category, duration: course.duration,
      startDates: course.startDates.map((date) => date.toISOString()), fee: toNum(course.fee),
      deliveryMode: course.deliveryMode, classSchedule: course.classSchedule, prerequisites: course.prerequisites,
      description: course.description, paymentType: course.paymentType,
      generatedAt: new Date().toLocaleDateString("en-MY", { dateStyle: "medium" }),
    });
    return new Response(buffer as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${course.title.replace(/[^a-z0-9]+/gi, "-")}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[api] short course pdf failed", { name: error instanceof Error ? error.name : "unknown" });
    return new Response("Failed to generate PDF", { status: 500 });
  }
}
