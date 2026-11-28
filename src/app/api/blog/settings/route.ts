import { NextRequest } from "next/server";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { getBlogAiConfig, saveBlogAiConfig } from "@/lib/blog-ai";

export async function GET() {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can configure blog AI.", 403);
    const config = await getBlogAiConfig();
    return ok({ configured: config.configured, model: config.model, configuredByEnvironment: Boolean(process.env.OPENAI_API_KEY) }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}

export async function PUT(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can configure blog AI.", 403);
    const body = await req.json() as { apiKey?: unknown; model?: unknown; clearKey?: unknown };
    if (body.apiKey !== undefined && (typeof body.apiKey !== "string" || body.apiKey.length > 4096)) return fail("The AI API key is invalid.", 422);
    if (typeof body.model !== "string" || body.model.trim().length < 2 || body.model.trim().length > 100) return fail("Enter a valid AI model name.", 422);
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    if (apiKey && !apiKey.startsWith("sk-")) return fail("Enter an OpenAI API key beginning with sk-.", 422);
    if (!apiKey && !body.clearKey && !process.env.OPENAI_API_KEY) return fail("Enter an API key before saving AI settings.", 422);
    if (apiKey && (!process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32)) return fail("The portal AUTH_SECRET must be configured (at least 32 characters) before saving an encrypted AI key.", 503);
    await saveBlogAiConfig({ ...(apiKey ? { apiKey } : {}), model: body.model.trim(), clearKey: body.clearKey === true });
    return ok({ configured: Boolean(apiKey || process.env.OPENAI_API_KEY), model: body.model.trim() }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) { return serverError(error); }
}
