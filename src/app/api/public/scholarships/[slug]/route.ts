import { prisma } from "@/lib/db";
import { serverError } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const scholarship = await prisma.scholarship.findFirst({
      where: { slug, isActive: true },
      select: {
        slug: true, name: true, providerName: true, description: true, category: true, awardType: true,
        awardValue: true, awardCurrency: true, eligibleCountries: true, studyLevels: true, subject: true,
        eligibilityCriteria: true, deadline: true, applicationUrl: true,
        universities: { where: { university: { isActive: true } }, select: { university: { select: { name: true, country: true, city: true, website: true } } } },
        programs: { where: { program: { university: { isActive: true } } }, select: { program: { select: { id: true, slug: true, name: true, level: true, field: true, university: { select: { name: true, country: true } } } } } },
        blogPosts: {
          where: { status: "PUBLISHED", publishedAt: { lte: new Date() } },
          select: { slug: true, title: true, excerpt: true, publishedAt: true },
          orderBy: { publishedAt: "desc" }, take: 4,
        },
      },
    });
    if (!scholarship) return Response.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
    return Response.json({ scholarship }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } });
  } catch (error) { return serverError(error); }
}
