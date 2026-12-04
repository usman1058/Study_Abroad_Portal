import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { completeBlogAi, getBlogAiConfig, BlogAiProviderError } from "@/lib/blog-ai";
import { localDateTimeInZoneToDate } from "@/lib/time-zones";
import { checkRateLimit } from "@/lib/rate-limit";

const inputSchema = z.object({ topics: z.array(z.string().trim().min(10).max(180)).min(1).max(8), startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), weeks: z.number().int().min(1).max(8), timezone: z.string().min(1).max(80), times: z.array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)).min(1).max(6), days: z.array(z.number().int().min(0).max(6)).min(1).max(7) });
export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can create an AI publishing plan.", 403);
    if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 8, keyPrefix: "blog-ai-plan" }, user.id)) return fail("AI planning limit reached. Try again later.", 429);
    const parsed = inputSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Review the AI plan settings.", 422);
    const { topics, startDate, weeks, timezone, times, days } = parsed.data;
    if (!localDateTimeInZoneToDate(startDate + "T12:00", timezone)) return fail("Choose a valid start date and time zone.", 422);
    const config = await getBlogAiConfig();
    if (!config.apiKey) return fail("Add an AI provider and API key in Blog AI settings first.", 409);
    const schema = { type: "object", properties: { items: { type: "array", items: { type: "object", properties: { topic: { type: "string" }, date: { type: "string" }, time: { type: "string" } }, required: ["topic", "date", "time"] } } }, required: ["items"] };
    const text = await completeBlogAi(config,
      "You are an editorial calendar planner for CheckMyUni, a study abroad education site. Assign each supplied topic exactly once to a reasonable future local date and time. Select only from the provided weekdays and time choices. Distribute topics evenly, never exceed two posts on one day, prefer a useful mix of practical and evergreen content, and do not invent any additional topics. Return valid JSON matching the requested schema.",
      JSON.stringify({ topics, startDate, weeks, timezone, allowedTimes: times, allowedWeekdays: days, today: new Date().toISOString().slice(0, 10) }),
      { jsonMode: true, jsonSchema: schema, signal: AbortSignal.timeout(30_000) });
    const result = z.object({ items: z.array(z.object({ topic: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) })).length(topics.length) }).safeParse(JSON.parse(text));
    if (!result.success) return fail("The AI returned an incomplete schedule. Please try again.", 502);
    const expected = [...topics].sort();
    const received = result.data.items.map((item) => item.topic).sort();
    if (expected.some((topic, index) => topic !== received[index]) || result.data.items.some((item) => !times.includes(item.time) || !days.includes(new Date(`${item.date}T12:00:00`).getDay()))) return fail("The AI schedule did not follow the selected topics, days, and times. Please try again.", 502);
    const end = new Date(startDate + "T00:00:00Z");
    end.setUTCDate(end.getUTCDate() + weeks * 7);
    const endDate = end.toISOString().slice(0, 10);
    if (result.data.items.some((item) => {
      const date = localDateTimeInZoneToDate(item.date + "T" + item.time, timezone);
      return !date || item.date < startDate || item.date >= endDate || date <= new Date();
    })) return fail("The AI returned dates outside the selected future planning period. Please try again.", 502);
    return ok({ items: result.data.items }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (cause) {
    if (cause instanceof BlogAiProviderError) return fail(cause.message, cause.status === 429 ? 429 : cause.status === 504 ? 504 : 502);
    return serverError(cause);
  }
}
