import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok, requireUser, serverError } from "@/lib/api";
import { getBlogAiConfig } from "@/lib/blog-ai";
import { buildMediaKey, putObject, StorageError } from "@/lib/storage";
import { getMaxUploadSizeBytes } from "@/lib/upload-limit-server";
import { portalBaseUrl } from "@/lib/portal-url";
import { detectMimeFromBase64 } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

export const maxDuration = 60;
const requestSchema = z.object({ prompt: z.string().trim().min(20).max(800) });

type GeneratedImage = { base64: string; mime: string };

async function generateWithGemini(apiKey: string, prompt: string): Promise<GeneratedImage> {
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey, "Api-Revision": "2026-05-20" },
    body: JSON.stringify({ model: "gemini-nano-banana-2.1", input: prompt, store: false }),
    signal: AbortSignal.timeout(50_000),
    redirect: "error",
  });
  const result = await response.json().catch(() => null) as { error?: { message?: unknown }; output_image?: { data?: unknown; mime_type?: unknown }; steps?: { type?: string; content?: { type?: string; data?: string; mime_type?: string }[] }[] } | null;
  if (!response.ok) {
    const message = result?.error?.message;
    throw Object.assign(new Error(typeof message === "string" ? message.slice(0, 240) : "Gemini could not generate the image."), { status: response.status === 429 ? 429 : 502 });
  }
  const output = result?.output_image?.data ? result.output_image : result?.steps?.flatMap((step) => step.type === "model_output" ? step.content ?? [] : []).find((part) => part.type === "image");
  if (typeof output?.data !== "string") throw Object.assign(new Error("Gemini returned no image. Try again or change the image prompt."), { status: 502 });
  return { base64: output.data, mime: typeof output.mime_type === "string" ? output.mime_type : "image/png" };
}

async function generateWithOpenAi(apiKey: string, prompt: string): Promise<GeneratedImage> {
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: "gpt-image-2", prompt, size: "1536x1024", quality: "low", output_format: "webp", n: 1 }),
    signal: AbortSignal.timeout(50_000),
    redirect: "error",
  });
  const result = await response.json().catch(() => null) as { error?: { message?: unknown }; data?: { b64_json?: unknown }[] } | null;
  if (!response.ok) {
    const message = result?.error?.message;
    throw Object.assign(new Error(typeof message === "string" ? message.slice(0, 240) : "OpenAI could not generate the image."), { status: response.status === 429 ? 429 : 502 });
  }
  const base64 = result?.data?.[0]?.b64_json;
  if (typeof base64 !== "string") throw Object.assign(new Error("OpenAI returned no image. Try again or change the image prompt."), { status: 502 });
  return { base64, mime: "image/webp" };
}

export async function POST(req: NextRequest) {
  try {
    const { error, user } = await requireUser();
    if (error) return error;
    if (user.role !== "SUPER_ADMIN") return fail("Only administrators can generate blog images.", 403);
    if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 6, keyPrefix: "blog-generate-image" }, user.id)) return fail("Image generation limit reached. Try again later.", 429);
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Add a short image direction.", 422);
    const config = await getBlogAiConfig();
    if (!config.apiKey) return fail("Connect an image-capable OpenAI or Gemini provider in Blog AI settings first.", 409);
    if (config.provider !== "openai" && config.provider !== "gemini") return fail("Image creation currently supports OpenAI and Gemini. Choose one of those providers in Blog AI settings to generate article visuals.", 422);
    const prompt = `Create an original editorial illustration for a study-abroad guidance article. Wide landscape composition, natural photographic or polished editorial style, visually clear and culturally respectful. Do not render words, captions, logos, watermarks, application forms, visas, passports, or other official documents. Do not imply affiliation with a real institution. Image direction: ${parsed.data.prompt}`;
    const image = config.provider === "gemini" ? await generateWithGemini(config.apiKey, prompt) : await generateWithOpenAi(config.apiKey, prompt);
    if (!["image/png", "image/jpeg", "image/webp"].includes(image.mime) || !/^[A-Za-z0-9+/=]+$/.test(image.base64)) return fail("The image provider returned an unsupported image format.", 502);
    const bytes = Buffer.from(image.base64, "base64");
    if (!bytes.length || bytes.byteLength > await getMaxUploadSizeBytes()) return fail("The generated image exceeds the current media upload limit.", 413);
    const dataUrl = `data:${image.mime};base64,${image.base64}`;
    if (detectMimeFromBase64(dataUrl) !== image.mime) return fail("The provider returned image data that does not match its declared format.", 415);
    const ref = await putObject(buildMediaKey("blog-media", user.id, image.mime), bytes, image.mime);
    const imageUrl = new URL("/api/public/blog-image", portalBaseUrl());
    imageUrl.searchParams.set("ref", ref);
    return ok({ imageUrl: imageUrl.toString() }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof StorageError) return fail(error.message, error.status);
    if (error instanceof Error && "status" in error && typeof error.status === "number") return fail(error.message, error.status);
    return serverError(error);
  }
}
