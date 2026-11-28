import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";

const KEY_SETTING = "blogAiApiKeyEncrypted";
const MODEL_SETTING = "blogAiModel";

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

export async function getBlogAiConfig() {
  const [keySetting, modelSetting] = await Promise.all([
    prisma.portalSetting.findUnique({ where: { key: KEY_SETTING }, select: { value: true } }),
    prisma.portalSetting.findUnique({ where: { key: MODEL_SETTING }, select: { value: true } }),
  ]);
  const apiKey = process.env.OPENAI_API_KEY || (keySetting ? decryptBlogAiKey(keySetting.value) : "");
  return { apiKey, model: modelSetting?.value || "gpt-4.1-mini", configured: Boolean(apiKey) };
}

export async function saveBlogAiConfig(input: { apiKey?: string; model: string; clearKey?: boolean }) {
  if (input.clearKey) {
    await prisma.portalSetting.deleteMany({ where: { key: KEY_SETTING } });
  } else if (input.apiKey) {
    await prisma.portalSetting.upsert({ where: { key: KEY_SETTING }, create: { key: KEY_SETTING, value: encryptBlogAiKey(input.apiKey) }, update: { value: encryptBlogAiKey(input.apiKey) } });
  }
  await prisma.portalSetting.upsert({ where: { key: MODEL_SETTING }, create: { key: MODEL_SETTING, value: input.model }, update: { value: input.model } });
}

export const blogAiKeys = { key: KEY_SETTING, model: MODEL_SETTING };
