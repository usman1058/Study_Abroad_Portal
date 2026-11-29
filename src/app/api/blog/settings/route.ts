import { NextRequest } from "next/server";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { getBlogAiConfig, hasBlogAiEnvironmentKey, isBlogAiProvider, saveBlogAiConfig, validateBlogAiBaseUrl } from "@/lib/blog-ai";

export async function GET() {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can configure blog AI.", 403);
    const config = await getBlogAiConfig();
    return ok({ configured: config.configured, provider: config.provider, model: config.model, baseUrl: config.baseUrl, configuredByEnvironment: config.configuredByEnvironment }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}

export async function PUT(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can configure blog AI.", 403);
    const body = await req.json() as { provider?: unknown; apiKey?: unknown; model?: unknown; baseUrl?: unknown };
    if (!isBlogAiProvider(body.provider)) return fail("Choose a supported AI provider.", 422);
    if (body.apiKey !== undefined && (typeof body.apiKey !== "string" || body.apiKey.length > 4096)) return fail("The AI API key is invalid.", 422);
    if (typeof body.model !== "string" || body.model.trim().length < 2 || body.model.trim().length > 100) return fail("Enter a valid AI model name.", 422);
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    if (apiKey.length > 4096) return fail("The AI API key is too long.", 422);
    if (typeof body.baseUrl !== "undefined" && (typeof body.baseUrl !== "string" || body.baseUrl.length > 2048)) return fail("The compatible provider URL is invalid.", 422);
    const baseUrl = typeof body.baseUrl === "string" ? body.baseUrl.trim() : "";
    if (body.provider === "openai-compatible") {
      try { validateBlogAiBaseUrl(baseUrl); } catch (cause) { return fail(cause instanceof Error ? cause.message : "The compatible provider URL is invalid.", 422); }
    }
    const current = await getBlogAiConfig();
    if (!apiKey && body.provider !== current.provider && !hasBlogAiEnvironmentKey(body.provider)) return fail("Enter the API key for the newly selected provider before saving.", 422);
    if (!apiKey && !current.configured && !hasBlogAiEnvironmentKey(body.provider)) return fail("Enter an API key before saving AI settings.", 422);
    if (apiKey && (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32)) return fail("The portal AUTH_SECRET must be configured (at least 32 characters) before saving an encrypted AI key.", 503);
    const provider = body.provider;
    await saveBlogAiConfig({ provider, ...(apiKey ? { apiKey } : {}), model: body.model.trim(), baseUrl, clearKey: body.provider !== current.provider && !apiKey });
    const updated = await getBlogAiConfig();
    return ok({ configured: updated.configured, configuredByEnvironment: updated.configuredByEnvironment, provider, model: updated.model, baseUrl: updated.baseUrl }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
