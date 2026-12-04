import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { BlogAiProviderError, completeBlogAi, getBlogAiConfig } from "@/lib/blog-ai";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";

const categories = ["STUDY_GUIDE", "SCHOLARSHIP", "PROGRAM", "SHORT_COURSE", "NEWS"] as const;
const suggestionSchema = z.object({
  suggestions: z.array(z.object({
    title: z.string().trim().min(8).max(160),
    brief: z.string().trim().min(20).max(500),
    category: z.enum(categories),
    sourceType: z.enum(["scholarship", "program", "shortCourse"]),
    sourceId: z.string().min(1),
  })).min(1).max(6),
});
const suggestionJsonSchema: Record<string, unknown> = {
  type: "object",
  properties: { suggestions: { type: "array", items: { type: "object", properties: { title: { type: "string" }, brief: { type: "string" }, category: { type: "string", enum: [...categories] }, sourceType: { type: "string", enum: ["scholarship", "program", "shortCourse"] }, sourceId: { type: "string" } }, required: ["title", "brief", "category", "sourceType", "sourceId"] } } },
  required: ["suggestions"],
};

export async function GET(_req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can get editorial suggestions.", 403);
    if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 12, keyPrefix: "blog-suggestions" }, user.id)) return fail("Suggestion limit reached. Try again later.", 429);
    const config = await getBlogAiConfig();
    if (!config.apiKey) return fail("Connect and test an AI provider in Settings → Blog AI to load suggestions.", 409);

    const [scholarships, programs, shortCourses] = await Promise.all([
      prisma.scholarship.findMany({ where: { isActive: true }, orderBy: { updatedAt: "desc" }, take: 8, select: { id: true, name: true, providerName: true, description: true, subject: true, studyLevels: true, eligibleCountries: true, deadline: true } }),
      prisma.program.findMany({ where: { university: { isActive: true } }, orderBy: { createdAt: "desc" }, take: 8, select: { id: true, name: true, level: true, field: true, location: true, university: { select: { name: true, country: true } } } }),
      prisma.shortCourse.findMany({ where: { status: { not: "archived" } }, orderBy: { createdAt: "desc" }, take: 8, select: { id: true, title: true, provider: true, category: true, duration: true, description: true } }),
    ]);
    const catalog = { scholarships, programs, shortCourses };
    if (!scholarships.length && !programs.length && !shortCourses.length) return fail("Add programs, scholarships, or short courses to the catalog before requesting tailored ideas.", 422);
    let content: string;
    try {
      content = await completeBlogAi(config,
        "You are CheckMyUni's editorial planner. Suggest up to six distinct, useful study-abroad article ideas grounded only in the supplied catalog. Return valid JSON with a suggestions array. Each item must include title, brief (a useful article-writing direction), category, sourceType, and sourceId copied exactly from one supplied record. Use the correct category for each source: scholarship=SCHOLARSHIP, program=PROGRAM, shortCourse=SHORT_COURSE. Do not invent facts, deadlines, eligibility, benefits, or outcomes. Do not suggest a source that was not supplied.",
        JSON.stringify(catalog), { jsonMode: true, jsonSchema: suggestionJsonSchema, maxOutputTokens: 1800, signal: AbortSignal.timeout(20_000) });
    } catch (cause) {
      if (cause instanceof BlogAiProviderError) return fail(cause.message, cause.status === 429 ? 429 : cause.status === 409 ? 409 : cause.status === 504 ? 504 : 502);
      throw cause;
    }
    let parsed: unknown;
    try { parsed = JSON.parse(content); } catch { return fail("The AI provider returned unreadable suggestions. Please retry.", 502); }
    const validated = suggestionSchema.safeParse(parsed);
    if (!validated.success) return fail("The AI provider returned invalid suggestions. Please retry.", 502);
    const validIds = new Set([
      ...scholarships.map((item) => `scholarship:${item.id}`),
      ...programs.map((item) => `program:${item.id}`),
      ...shortCourses.map((item) => `shortCourse:${item.id}`),
    ]);
    const suggestions = validated.data.suggestions.filter((item) => validIds.has(`${item.sourceType}:${item.sourceId}`));
    if (!suggestions.length) return fail("The AI provider did not return ideas linked to your catalog. Please retry.", 502);
    return ok({ suggestions }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
