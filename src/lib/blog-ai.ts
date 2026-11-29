import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { isIP } from "node:net";
import { prisma } from "@/lib/db";

const KEY_SETTING = "blogAiApiKeyEncrypted";
const MODEL_SETTING = "blogAiModel";
const PROVIDER_SETTING = "blogAiProvider";
const BASE_URL_SETTING = "blogAiBaseUrl";

export type BlogAiProvider = "openai" | "gemini" | "anthropic" | "openai-compatible";
export type BlogAiConfig = { provider: BlogAiProvider; apiKey: string; model: string; baseUrl: string; configured: boolean; configuredByEnvironment: boolean };

export function isBlogAiProvider(value: unknown): value is BlogAiProvider {
  return value === "openai" || value === "gemini" || value === "anthropic" || value === "openai-compatible";
}

export function blogAiProviderLabel(provider: BlogAiProvider) {
  return provider === "openai" ? "OpenAI" : provider === "gemini" ? "Google Gemini" : provider === "anthropic" ? "Anthropic Claude" : "OpenAI-compatible provider";
}

export function getBlogAiEnvironmentKey(provider: BlogAiProvider) {
  if (provider === "openai") return process.env.OPENAI_API_KEY || "";
  if (provider === "gemini") return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  if (provider === "anthropic") return process.env.ANTHROPIC_API_KEY || "";
  return "";
}

export function hasBlogAiEnvironmentKey(provider: BlogAiProvider) {
  return Boolean(getBlogAiEnvironmentKey(provider));
}

function encryptionKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be configured to encrypt the blog AI key.");
  return createHash("sha256").update(secret).digest();
}

export function encryptBlogAiKey(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${ciphertext.toString("base64url")}`;
}

function decryptBlogAiKey(value: string) {
  const [version, iv, tag, ciphertext] = value.split(".");
  if (version !== "v1" || !iv || !tag || !ciphertext) throw new Error("Saved AI credential could not be read.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}

export function validateBlogAiBaseUrl(value: string) {
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error("Enter a valid HTTPS base URL for the compatible provider."); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== "https:" || url.username || url.password || isIP(host.replace(/^\[|\]$/g, "")) || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("The compatible provider URL must use HTTPS and a public hostname.");
  }
  if (url.search || url.hash) throw new Error("The compatible provider URL cannot include query parameters or a fragment.");
  return url.toString().replace(/\/+$/, "");
}

export async function getBlogAiConfig(): Promise<BlogAiConfig> {
  const [keySetting, modelSetting, providerSetting, baseUrlSetting] = await Promise.all([
    prisma.portalSetting.findUnique({ where: { key: KEY_SETTING }, select: { value: true } }),
    prisma.portalSetting.findUnique({ where: { key: MODEL_SETTING }, select: { value: true } }),
    prisma.portalSetting.findUnique({ where: { key: PROVIDER_SETTING }, select: { value: true } }),
    prisma.portalSetting.findUnique({ where: { key: BASE_URL_SETTING }, select: { value: true } }),
  ]);
  const provider = isBlogAiProvider(providerSetting?.value) ? providerSetting.value : "openai";
  const envKey = getBlogAiEnvironmentKey(provider);
  const storedKey = keySetting ? decryptBlogAiKey(keySetting.value) : "";
  const apiKey = storedKey || envKey;
  return {
    provider,
    apiKey,
    model: modelSetting?.value || (provider === "gemini" ? "gemini-3.5-flash-lite" : provider === "anthropic" ? "claude-sonnet-4-6" : "gpt-4.1-mini"),
    baseUrl: baseUrlSetting?.value ?? "",
    configured: Boolean(apiKey),
    configuredByEnvironment: Boolean(!storedKey && envKey),
  };
}

export async function saveBlogAiConfig(input: { provider: BlogAiProvider; apiKey?: string; model: string; baseUrl?: string; clearKey?: boolean }) {
  if (input.clearKey) {
    await prisma.portalSetting.deleteMany({ where: { key: KEY_SETTING } });
  } else if (input.apiKey) {
    await prisma.portalSetting.upsert({ where: { key: KEY_SETTING }, create: { key: KEY_SETTING, value: encryptBlogAiKey(input.apiKey) }, update: { value: encryptBlogAiKey(input.apiKey) } });
  }
  const entries = [
    { key: MODEL_SETTING, value: input.model },
    { key: PROVIDER_SETTING, value: input.provider },
    { key: BASE_URL_SETTING, value: input.provider === "openai-compatible" ? validateBlogAiBaseUrl(input.baseUrl ?? "") : "" },
  ];
  await Promise.all(entries.map(({ key, value }) => prisma.portalSetting.upsert({ where: { key }, create: { key, value }, update: { value } })));
}

export class BlogAiProviderError extends Error {
  constructor(message: string, readonly status: number) { super(message); this.name = "BlogAiProviderError"; }
}

type CompletionOptions = { jsonMode?: boolean; jsonSchema?: Record<string, unknown>; maxOutputTokens?: number; signal?: AbortSignal };

export async function completeBlogAi(config: BlogAiConfig, systemPrompt: string, userPrompt: string, options: CompletionOptions = {}) {
  if (!config.apiKey) throw new BlogAiProviderError("Add an API key in Settings → Blog AI and test the connection first.", 409);

  const compatibleBase = config.provider === "openai-compatible" ? validateBlogAiBaseUrl(config.baseUrl) : "";
  const endpoint = config.provider === "gemini"
    ? "https://generativelanguage.googleapis.com/v1beta/interactions"
    : config.provider === "anthropic"
      ? "https://api.anthropic.com/v1/messages"
    : config.provider === "openai-compatible"
      ? `${compatibleBase}${compatibleBase.endsWith("/chat/completions") ? "" : "/chat/completions"}`
      : "https://api.openai.com/v1/chat/completions";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (config.provider === "gemini") { headers["x-goog-api-key"] = config.apiKey; headers["Api-Revision"] = "2026-05-20"; }
  else if (config.provider === "anthropic") { headers["x-api-key"] = config.apiKey; headers["anthropic-version"] = "2023-06-01"; }
  else headers.Authorization = `Bearer ${config.apiKey}`;

  const body = config.provider === "gemini"
    ? {
        model: config.model,
        input: userPrompt,
        system_instruction: systemPrompt,
        store: false,
        ...(options.jsonMode ? { response_format: { type: "text", mime_type: "application/json", ...(options.jsonSchema ? { schema: options.jsonSchema } : {}) } } : {}),
        ...(options.maxOutputTokens ? { generation_config: { max_output_tokens: options.maxOutputTokens } } : {}),
      }
    : config.provider === "anthropic"
      ? { model: config.model, max_tokens: options.maxOutputTokens ?? (options.jsonMode ? 8192 : 16), system: systemPrompt, messages: [{ role: "user", content: userPrompt }] }
    : {
        model: config.model,
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
        ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
        max_tokens: options.maxOutputTokens ?? (options.jsonMode ? 8192 : 16),
        temperature: options.jsonMode ? 0.55 : 0,
      };

  let response: Response;
  try {
    response = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify(body), signal: options.signal, redirect: "error" });
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    throw new BlogAiProviderError(timeout ? "The AI provider did not respond in time. Please try again." : "Could not reach the AI provider. Check its endpoint and your deployment’s outbound network settings.", 504);
  }

  const result = await response.json().catch(() => null) as {
    error?: { message?: unknown; status?: unknown };
    message?: unknown;
    output_text?: unknown;
    steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
    content?: { type?: string; text?: string }[];
    choices?: { message?: { content?: unknown } }[];
  } | null;
  if (!response.ok) {
    const message = result?.error?.message ?? result?.error?.status ?? result?.message;
    const status = response.status === 429 ? 429 : response.status;
    const safeMessage = typeof message === "string" ? message.replaceAll(config.apiKey, "[redacted]").slice(0, 300) : `${blogAiProviderLabel(config.provider)} could not complete the request.`;
    throw new BlogAiProviderError(safeMessage, status);
  }

  const text = config.provider === "gemini"
    ? result?.output_text ?? result?.steps?.filter((step) => step.type === "model_output").flatMap((step) => step.content ?? []).filter((part) => part.type === "text").map((part) => part.text ?? "").join("")
    : config.provider === "anthropic"
      ? result?.content?.filter((part) => part.type === "text").map((part) => part.text ?? "").join("")
    : result?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new BlogAiProviderError(`${blogAiProviderLabel(config.provider)} returned an empty response.`, 502);
  return text;
}

export const blogAiKeys = { key: KEY_SETTING, model: MODEL_SETTING, provider: PROVIDER_SETTING, baseUrl: BASE_URL_SETTING };
