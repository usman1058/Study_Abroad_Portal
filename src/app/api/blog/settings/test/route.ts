import { NextRequest } from "next/server";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { getBlogAiConfig } from "@/lib/blog-ai";

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can test blog AI settings.", 403);
    const body = await req.json().catch(() => ({})) as { apiKey?: unknown; model?: unknown };
    const saved = await getBlogAiConfig();
    const apiKey = typeof body.apiKey === "string" && body.apiKey.trim() ? body.apiKey.trim() : saved.apiKey;
    const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : saved.model;
    if (!apiKey) return fail("Save an OpenAI API key or enter one above before testing.", 409);
    if (!apiKey.startsWith("sk-") || apiKey.length > 4096) return fail("Enter a valid OpenAI API key.", 422);
    if (model.length > 100 || model.length < 2) return fail("Enter a valid model name.", 422);

    let response: Response;
    try {
      response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: [{ role: "user", content: "Reply with the single word CONNECTED." }], max_tokens: 8, temperature: 0 }),
        signal: AbortSignal.timeout(20_000),
      });
    } catch (error) {
      return fail(error instanceof Error && error.name === "TimeoutError" ? "OpenAI did not respond within 20 seconds. Please retry." : "Could not reach OpenAI. Check the portal’s outbound network settings and try again.", 504);
    }
    if (!response.ok) {
      const providerError = await response.json().catch(() => ({})) as { error?: { code?: string; type?: string } };
      const status = response.status;
      const message = status === 401 ? "OpenAI rejected this API key. Check the key and try again." : status === 403 ? "This key does not have permission to use the selected model." : status === 404 ? "The selected model was not found or is unavailable to this account." : status === 429 ? "OpenAI rate limit or billing quota was reached. Check the API account and try again." : "OpenAI could not complete the connection check.";
      return fail(message, status === 429 ? 429 : 502, { providerStatus: status, providerCode: providerError.error?.code ?? providerError.error?.type ?? null });
    }
    const result = await response.json() as { choices?: { message?: { content?: string | null } }[] };
    if (!result.choices?.[0]?.message?.content) return fail("OpenAI responded, but returned no test response.", 502);
    return ok({ connected: true, model }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
