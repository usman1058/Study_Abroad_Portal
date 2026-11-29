import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { getBlogAiConfig } from "@/lib/blog-ai";
import { z } from "zod";

const generatedDraftSchema = z.object({
  title: z.string().trim().min(8).max(180),
  slug: z.string().trim().min(1).max(180).optional(),
  excerpt: z.string().trim().min(30).max(500),
  contentMarkdown: z.string().trim().min(100).max(40000),
  seoTitle: z.string().trim().min(1).max(70),
  seoDescription: z.string().trim().min(1).max(180),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
  adBreakAfterParagraph: z.number().int().min(2).max(12),
});

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || "study-abroad-guide";
}

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can generate editorial drafts.", 403);
    const body = await req.json() as { brief?: unknown; category?: unknown; sourceType?: unknown; sourceId?: unknown };
    const brief = typeof body.brief === "string" ? body.brief.trim().slice(0, 3000) : "";
    if (brief.length < 10) return fail("Add a short direction for the AI draft (at least 10 characters).", 422);
    const config = await getBlogAiConfig();
    if (!config.apiKey) return fail("Configure an OpenAI API key in Blog → AI settings first.", 409);
    let source: Record<string, unknown> | null = null;
    if (typeof body.sourceId === "string" && body.sourceId) {
      if (body.sourceType === "scholarship") {
        source = await prisma.scholarship.findUnique({
          where: { id: body.sourceId },
          select: {
            name: true, providerName: true, description: true, category: true, awardType: true, awardValue: true,
            awardCurrency: true, eligibleCountries: true, studyLevels: true, subject: true, eligibilityCriteria: true, deadline: true,
            universities: { select: { university: { select: { name: true, country: true } } } },
            programs: { select: { program: { select: { name: true, level: true, university: { select: { name: true } } } } } },
          },
        });
      } else if (body.sourceType === "program") {
        source = await prisma.program.findUnique({
          where: { id: body.sourceId },
          select: { name: true, level: true, field: true, location: true, tuitionFee: true, applicationFee: true, minGpa: true, eligibilityCriteria: true, requiredDocuments: true, courseDurationMonths: true, university: { select: { name: true, country: true, city: true } } },
        });
      } else if (body.sourceType === "shortCourse") {
        source = await prisma.shortCourse.findUnique({ where: { id: body.sourceId }, select: { title: true, provider: true, category: true, duration: true, fee: true, deliveryMode: true, prerequisites: true, description: true, startDates: true, paymentType: true } });
      }
      if (!source) return fail("The selected scholarship, program, or short course was not found.", 404);
    }
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are CheckMyUni's careful study-abroad editor. Create a complete, editable article draft from the topic and optional verified catalog record. Return one valid JSON object with exactly these fields: title (8-180 characters), slug (short lowercase URL slug), excerpt (30-500 characters), contentMarkdown (a useful article with markdown section headings, paragraphs, and lists; 700-1000 words when the topic supports it), seoTitle (1-70 characters), seoDescription (1-180 characters), tags (up to 12 short strings), and adBreakAfterParagraph (an integer from 2 to 12; choose a natural placement after an early explanatory paragraph). Do not include HTML or image URLs. Never invent scholarship benefits, deadlines, eligibility, prices, rankings, guarantees, legal or visa outcomes, or application terms. Use only facts in supplied catalog data. If details are not supplied, say what readers should verify with the institution or an authorized advisor. Keep general advice clearly general, practical, and original. The article remains a draft for human review." },
          { role: "user", content: JSON.stringify({ topic: brief, category: body.category, source }) },
        ],
        temperature: 0.55,
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => ({})) as { error?: { message?: string } };
      return fail(problem.error?.message?.slice(0, 300) ?? "The AI provider could not generate a draft.", response.status === 429 ? 429 : 502);
    }
    const result = await response.json() as { choices?: { message?: { content?: string | null } }[] };
    const content = result.choices?.[0]?.message?.content;
    if (!content) return fail("The AI provider returned an empty draft.", 502);
    let draft: unknown;
    try { draft = JSON.parse(content); } catch { return fail("The AI provider returned an unreadable draft. Please try again.", 502); }
    const validated = generatedDraftSchema.safeParse(draft);
    if (!validated.success) return fail("The AI returned an incomplete draft. Please generate it again.", 502);
    return ok({ ...validated.data, slug: slugify(validated.data.slug || validated.data.title) }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
