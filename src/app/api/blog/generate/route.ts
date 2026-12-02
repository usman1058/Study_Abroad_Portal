import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { BlogAiProviderError, completeBlogAi, getBlogAiConfig } from "@/lib/blog-ai";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const generatedDraftSchema = z.object({
  title: z.string().trim().min(8).max(180),
  slug: z.string().trim().min(1).max(180).optional(),
  excerpt: z.string().trim().min(30).max(500),
  contentMarkdown: z.string().trim().min(100).max(40000),
  seoTitle: z.string().trim().min(1).max(70),
  seoDescription: z.string().trim().min(1).max(180),
  tags: z.array(z.string().trim().min(1).max(40)).max(12),
  images: z.array(z.object({ prompt: z.string().trim().min(20).max(800), alt: z.string().trim().min(3).max(180), caption: z.string().trim().max(250), afterHeading: z.string().trim().max(180) })).max(2),
  adBreakAfterParagraph: z.number().int().min(2).max(12),
});
const generatedDraftJsonSchema: Record<string, unknown> = {
  type: "object",
  properties: {
    title: { type: "string" }, slug: { type: "string" }, excerpt: { type: "string" }, contentMarkdown: { type: "string" },
    seoTitle: { type: "string" }, seoDescription: { type: "string" }, tags: { type: "array", items: { type: "string" } },
    images: { type: "array", items: { type: "object", properties: { prompt: { type: "string" }, alt: { type: "string" }, caption: { type: "string" }, afterHeading: { type: "string" } }, required: ["prompt", "alt", "caption", "afterHeading"] } },
    adBreakAfterParagraph: { type: "integer" },
  },
  required: ["title", "slug", "excerpt", "contentMarkdown", "seoTitle", "seoDescription", "tags", "images", "adBreakAfterParagraph"],
};

function slugify(value: string) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) || "study-abroad-guide";
}

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can generate editorial drafts.", 403);
    if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 8, keyPrefix: "blog-generate" }, user.id)) return fail("Draft generation limit reached. Try again later.", 429);
    const body = await req.json() as { brief?: unknown; category?: unknown; sourceType?: unknown; sourceId?: unknown; generateImages?: unknown; automaticPublication?: unknown };
    const generateImages = body.generateImages === true;
    const automaticPublication = body.automaticPublication === true;
    const brief = typeof body.brief === "string" ? body.brief.trim().slice(0, 3000) : "";
    if (brief.length < 10) return fail("Add a short direction for the AI draft (at least 10 characters).", 422);
    const config = await getBlogAiConfig();
    if (!config.apiKey) return fail("Add an AI provider and API key in Settings → Blog AI, then test the connection.", 409);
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
    let content: string;
    try {
      content = await completeBlogAi(
        config,
        `You are CheckMyUni's careful study-abroad editor. Create a complete, editable article draft from the topic and optional verified catalog record. Return one valid JSON object with exactly these fields: title (8-180 characters), slug (short lowercase URL slug), excerpt (30-500 characters), contentMarkdown (a useful article with markdown section headings, paragraphs, and correctly numbered Markdown ordered lists where a sequence matters; 700-1000 words when the topic supports it), seoTitle (1-70 characters), seoDescription (1-180 characters), tags (up to 12 short strings), images (${generateImages ? "exactly two" : "zero"} image directions, each with prompt, alt, caption, afterHeading matching an exact article heading; place only where a helpful editorial illustration fits), and adBreakAfterParagraph (an integer from 2 to 12; choose a natural placement after an early explanatory paragraph). Image prompts must describe original editorial photography/illustrations, contain no text or logos, and never depict specific factual documents, institutions, or visa outcomes as official. Do not include HTML or image URLs. Never invent scholarship benefits, deadlines, eligibility, prices, rankings, guarantees, legal or visa outcomes, or application terms. Use only facts in supplied catalog data. If details are not supplied, say what readers should verify with the institution or an authorized advisor. Keep general advice clearly general, practical, and original. ${automaticPublication ? "The article is intended for automatic publication, so keep every factual statement verifiable from the supplied material and avoid unsupported claims." : "The article remains a draft for human review."}`,
        JSON.stringify({ topic: brief, category: body.category, source, generateImages }),
        { jsonMode: true, jsonSchema: generatedDraftJsonSchema, signal: AbortSignal.timeout(45_000) },
      );
    } catch (cause) {
      if (cause instanceof BlogAiProviderError) return fail(cause.message, cause.status === 429 ? 429 : cause.status === 409 ? 409 : cause.status === 504 ? 504 : 502);
      throw cause;
    }
    let draft: unknown;
    try { draft = JSON.parse(content); } catch { return fail("The AI provider returned an unreadable draft. Please try again.", 502); }
    const validated = generatedDraftSchema.safeParse(draft);
    if (!validated.success) return fail("The AI returned an incomplete draft. Please generate it again.", 502);
    const contentHeadings = [...validated.data.contentMarkdown.matchAll(/^#{1,6}\s+(.+)$/gm)].map((match) => match[1].trim());
    const images = generateImages ? Array.from({ length: 2 }, (_, index) => {
      const supplied = validated.data.images[index];
      const heading = contentHeadings[Math.min(index + 1, Math.max(0, contentHeadings.length - 1))] || validated.data.title;
      return supplied ?? {
        prompt: `Editorial illustration for the article “${validated.data.title}”. Show a student planning an international study application with a trusted advisor in a bright, calm workspace. ${index === 0 ? "Wide establishing scene" : "Closer scene emphasizing organized preparation"}. No text, logos, passports, visas, official forms, or claims about outcomes.`,
        alt: `${validated.data.title}: ${index === 0 ? "student planning" : "application preparation"}`.slice(0, 180),
        caption: "Illustration for this study abroad guide.",
        afterHeading: heading,
      };
    }) : [];
    return ok({ ...validated.data, images, slug: slugify(validated.data.slug || validated.data.title) }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
