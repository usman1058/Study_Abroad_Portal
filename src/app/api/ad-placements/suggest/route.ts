import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { BlogAiProviderError, completeBlogAi, getBlogAiConfig } from "@/lib/blog-ai";
import { adPlacementDefinitions } from "@/lib/ad-placement-definitions";
import { getAllAdPlacements, getAllAdUnits } from "@/lib/ad-placements";
import { checkRateLimit } from "@/lib/rate-limit";

const keys = adPlacementDefinitions.map((item) => item.key) as [string, ...string[]];
const inputSchema = z.object({ question: z.string().trim().max(1000).default("") });
const suggestionSchema = z.object({
  key: z.enum(keys),
  desktopUnitId: z.string().nullable(),
  mobileUnitId: z.string().nullable(),
  reason: z.string().trim().min(8).max(350),
});
const answerSchema = z.object({ answer: z.string().trim().min(1).max(1400), suggestions: z.array(suggestionSchema).max(9) });

const jsonSchema = {
  type: "object",
  properties: {
    answer: { type: "string" },
    suggestions: { type: "array", items: { type: "object", properties: { key: { type: "string", enum: keys }, desktopUnitId: { type: ["string", "null"] }, mobileUnitId: { type: ["string", "null"] }, reason: { type: "string" } }, required: ["key", "desktopUnitId", "mobileUnitId", "reason"] } },
  },
  required: ["answer", "suggestions"],
};

export async function POST(request: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can get ad setup suggestions.", 403);
    if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 8, keyPrefix: "ad-placement-ai" }, user.id)) return fail("AI ad help limit reached. Try again later.", 429);
    const parsed = inputSchema.safeParse(await request.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Review your question and try again.", 422);
    const config = await getBlogAiConfig();
    if (!config.apiKey) return fail("Connect an AI provider in Settings → Blog AI to use ad suggestions.", 409);

    const [units, placements] = await Promise.all([getAllAdUnits(), getAllAdPlacements()]);
    const inventory = units.filter((unit) => unit.active).map(({ id, name, format, size }) => ({ id, name, format, size: size || "Flexible" }));
    const available = new Set(inventory.map((unit) => unit.id));
    const pageSpots = adPlacementDefinitions.map((definition) => {
      const current = placements.find((item) => item.key === definition.key);
      return { key: definition.key, name: definition.label, position: definition.position, optional: definition.group === "Optional list page placements", current: current ? { enabled: current.enabled, provider: current.provider, unitId: current.unitId || null, format: current.format } : null };
    });
    const system = "You are CheckMyUni's ad placement assistant. Suggest a restrained, readable ad layout for a study-abroad education website. Use ONLY the exact placement keys and active unit IDs provided. Never invent an ID. Prefer standard banners or native units that fit the position; match 728x90 or 468x60 to wide inline slots, 300x250 to sidebars and content blocks, and 320x50 to narrow mobile placements. Popunder and Social Bar are page-level formats, not in-content banners; suggest them only when specifically requested and never assign them to multiple spots on the same page type. Do not recommend filling every spot. Leave units null where the inventory does not fit. Suggestions are advisory and must never change settings. Return valid JSON with answer and suggestions. Each reason should be short and actionable. If asked a question, answer it plainly; include suggestions only if useful.";
    const userPrompt = JSON.stringify({ question: parsed.data.question || "Suggest the best conservative ad setup using my saved inventory.", inventory, placements: pageSpots, requiredSizes: ["160x300", "160x600", "300x250", "320x50", "468x60", "728x90"] });
    const text = await completeBlogAi(config, system, userPrompt, { jsonMode: true, jsonSchema, maxOutputTokens: 1800, signal: AbortSignal.timeout(25_000) });
    let decoded: unknown;
    try { decoded = JSON.parse(text); } catch { return fail("The AI returned an unreadable suggestion. Please try again.", 502); }
    const result = answerSchema.safeParse(decoded);
    if (!result.success) return fail("The AI response did not match the available ad placements. Please try again.", 502);
    const seen = new Set<string>();
    const pageLevelScopes = new Set<string>();
    for (const suggestion of result.data.suggestions) {
      if (seen.has(suggestion.key)) return fail("The AI repeated an ad spot. Please retry the suggestion.", 502);
      seen.add(suggestion.key);
      if ((suggestion.desktopUnitId && !available.has(suggestion.desktopUnitId)) || (suggestion.mobileUnitId && !available.has(suggestion.mobileUnitId))) return fail("The AI selected an ad unit outside your saved library. Please retry.", 502);
      const desktopUnit = suggestion.desktopUnitId ? units.find((unit) => unit.id === suggestion.desktopUnitId && unit.active) : undefined;
      const mobileUnit = suggestion.mobileUnitId ? units.find((unit) => unit.id === suggestion.mobileUnitId && unit.active) : undefined;
      if (mobileUnit && (!desktopUnit || !["BANNER", "NATIVE"].includes(mobileUnit.format) || mobileUnit.format !== desktopUnit.format)) return fail("The AI matched incompatible desktop and phone ad units. Please retry.", 502);
      if (desktopUnit && (desktopUnit.format === "POPUNDER" || desktopUnit.format === "SOCIAL_BAR")) {
        const scope = suggestion.key.split(".").slice(0, 2).join(".");
        if (pageLevelScopes.has(scope)) return fail("The AI suggested more than one page-level ad for the same page type. Please retry.", 502);
        pageLevelScopes.add(scope);
      }
    }
    return ok(result.data, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (cause) {
    if (cause instanceof BlogAiProviderError) return fail(cause.message, cause.status === 429 ? 429 : cause.status === 409 ? 409 : cause.status === 504 ? 504 : 502);
    return serverError(cause);
  }
}
