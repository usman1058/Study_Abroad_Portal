import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { getBlogAiConfig } from "@/lib/blog-ai";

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
          { role: "system", content: "You write clear, useful, search-friendly editorial content for CheckMyUni, an international study guidance platform. Return JSON only with keys title, slug, excerpt, contentMarkdown, seoTitle, seoDescription, tags. Write accurate details based only on supplied source data. Never invent scholarship benefits, deadlines, eligibility, prices, rankings, guarantees, or application terms. When facts are missing, say readers should confirm with the institution or advisor. Use markdown headings and practical paragraphs. Produce 700-1000 words unless the source is too limited; then be concise and transparent." },
          { role: "user", content: JSON.stringify({ request: brief, category: body.category, source }) },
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
    return ok(draft, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
