import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser, fail, serverError } from "@/lib/api";
import { programPdfBrand } from "@/lib/program-pdf-brand";
import { bulkProgramsPdfBuffer } from "@/lib/pdf";
import { toNum, fullName } from "@/lib/utils";

const bulkSchema = z.object({
  programIds: z.array(z.string().min(1)).min(1).max(50),
});

// Consolidated course-list PDF for students/consultants to share (1–50 picks).
export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;

    const body = await req.json().catch(() => null);
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) return fail("Select between 1 and 50 courses", 422);

    const uniqueIds = [...new Set(parsed.data.programIds)];
    const programs = await prisma.program.findMany({
      where: { id: { in: uniqueIds }, university: { isActive: true } },
      include: { university: true },
      orderBy: [{ university: { name: "asc" } }, { name: "asc" }],
    });

    if (programs.length !== uniqueIds.length) return fail("One or more selected programs are unavailable", 404);

    const requester = await prisma.user.findUnique({
      where: { id: user.id },
      select: { firstName: true, lastName: true, phone: true, email: true },
    });

    const buffer = await bulkProgramsPdfBuffer({
      agency: await programPdfBrand(user),
      studentName: fullName(requester),
      studentPhone: requester?.phone ?? "",
      studentEmail: requester?.email ?? user.email,
      consultantName: fullName(requester),
      generatedAt: new Date().toLocaleDateString("en-MY", { dateStyle: "medium" }),
      items: programs.map((p) => ({
        universityName: p.university?.name ?? "—",
        universityCountry: p.university?.country ?? "—",
        name: p.name,
        level: p.level,
        field: p.field,
        tuitionFee: toNum(p.tuitionFee),
        tuitionCurrency: "MYR",
        visaApplicationFee: p.visaApplicationFee == null ? null : Number(p.visaApplicationFee),
        otherCharges: p.otherCharges == null ? null : Number(p.otherCharges),
        applicationFee: p.applicationFee == null ? null : Number(p.applicationFee),
        courseLanguage: "English",
        durationMonths: p.courseDurationMonths,
      })),
    });

    return new Response(buffer as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="course-selection-${Date.now()}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return serverError(e);
  }
}
