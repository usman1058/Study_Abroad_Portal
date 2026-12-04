import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { BlogAiProviderError, completeBlogAi, getBlogAiConfig } from "@/lib/blog-ai";
import { checkRateLimit } from "@/lib/rate-limit";

const categories = ["STUDY_GUIDE", "SCHOLARSHIP", "PROGRAM", "SHORT_COURSE", "NEWS"] as const;
const suggestionSchema = z.object({
  title: z.string().trim().min(8).max(160),
  brief: z.string().trim().min(20).max(500),
  category: z.enum(categories),
  sourceType: z.enum(["scholarship", "program", "shortCourse"]),
  sourceId: z.string().min(1),
});
const inputSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  scheduledAt: z.string().datetime(),
  timezone: z.string().min(1).max(80).refine((value) => {
    try { new Intl.DateTimeFormat("en", { timeZone: value }); return true; } catch { return false; }
  }, "Enter a valid time zone."),
  suggestions: z.array(suggestionSchema).min(1).max(6),
});
const responseSchema = {
  type: "object",
  properties: { sourceKey: { type: "string" } },
  required: ["sourceKey"],
};

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can match AI ideas to a publishing slot.", 403);
    if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 12, keyPrefix: "blog-ai-slot" }, user.id)) return fail("AI slot matching limit reached. Try again later.", 429);
    const parsed = inputSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Review the selected slot and suggestions.", 422);
    const { date, time, scheduledAt, timezone, suggestions } = parsed.data;
    const slot = new Date(scheduledAt);
    if (!Number.isFinite(slot.getTime()) || slot.getTime() <= Date.now()) return fail("Choose a future publishing date and time.", 422);
    const config = await getBlogAiConfig();
    if (!config.apiKey) return fail("Connect and test an AI provider in Settings → Blog AI to match ideas.", 409);
    const candidates = suggestions.map((item) => ({ sourceKey: `${item.sourceType}:${item.sourceId}`, title: item.title, brief: item.brief, category: item.category }));
    const answer = await completeBlogAi(config,
      "You are CheckMyUni's editorial calendar assistant. Choose the single best supplied article idea for the exact publishing slot. Consider the local date, weekday, time, and the idea's usefulness for a study-abroad audience. Pick one sourceKey exactly as supplied. Do not rewrite or invent an idea. Return valid JSON with one sourceKey.",
      JSON.stringify({ slot: { date, time, timezone, weekday: new Intl.DateTimeFormat("en", { weekday: "long", timeZone: timezone }).format(slot) }, candidates }),
      { jsonMode: true, jsonSchema: responseSchema, maxOutputTokens: 300, signal: AbortSignal.timeout(20_000) });
    let decoded: unknown;
    try { decoded = JSON.parse(answer); } catch { return fail("The AI returned an unreadable slot match. Please retry.", 502); }
    const result = z.object({ sourceKey: z.string().min(1) }).safeParse(decoded);
    const suggestion = result.success ? suggestions.find((item) => `${item.sourceType}:${item.sourceId}` === result.data.sourceKey) : undefined;
    if (!suggestion) return fail("The AI selected an idea outside the supplied suggestions. Please retry.", 502);
    return ok({ suggestion }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (cause) {
    if (cause instanceof BlogAiProviderError) return fail(cause.message, cause.status === 429 ? 429 : cause.status === 409 ? 409 : cause.status === 504 ? 504 : 502);
    return serverError(cause);
  }
}
