import { NextRequest } from "next/server";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { BlogAiProviderError, getBlogAiConfig, getBlogAiEnvironmentKey, isBlogAiProvider, validateBlogAiBaseUrl, completeBlogAi } from "@/lib/blog-ai";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only Super Admins can test AI settings.", 403);
    if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 5, keyPrefix: "blog-ai-test" }, user.id)) return fail("Provider test limit reached. Try again later.", 429);

    const body = await req.json().catch(() => ({})) as { provider?: unknown; apiKey?: unknown; model?: unknown; baseUrl?: unknown };
    const saved = await getBlogAiConfig();
    const provider = body.provider === undefined ? saved.provider : body.provider;
    if (!isBlogAiProvider(provider)) return fail("Choose a supported AI provider.", 422);
    const apiKey = typeof body.apiKey === "string" && body.apiKey.trim()
      ? body.apiKey.trim()
      : (provider === saved.provider ? saved.apiKey : getBlogAiEnvironmentKey(provider));
    const model = typeof body.model === "string" && body.model.trim() ? body.model.trim() : saved.model;
    const baseUrl = typeof body.baseUrl === "string" ? body.baseUrl.trim() : (provider === saved.provider ? saved.baseUrl : "");
    if (!apiKey) return fail("Enter the API key for the selected provider before testing.", 409);
    if (apiKey.length > 4096) return fail("The AI API key is too long.", 422);
    if (model.length > 100 || model.length < 2) return fail("Enter a valid model name.", 422);
    if (provider === "openai-compatible") {
      try { validateBlogAiBaseUrl(baseUrl); } catch (cause) { return fail(cause instanceof Error ? cause.message : "The compatible provider URL is invalid.", 422); }
    }

    try {
      await completeBlogAi({ provider, apiKey, model, baseUrl, configured: true, configuredByEnvironment: false }, "You are checking whether the selected text generation model is available.", "Reply with the single word CONNECTED.", { signal: AbortSignal.timeout(20_000) });
    } catch (cause) {
      if (cause instanceof BlogAiProviderError) {
        const status = cause.status === 429 ? 429 : cause.status >= 400 && cause.status < 500 ? 422 : 502;
        return fail(cause.message, status);
      }
      throw cause;
    }
    return ok({ connected: true, provider, model }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
