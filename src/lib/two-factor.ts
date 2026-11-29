import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters to protect two-factor credentials.");
  return createHash("sha256").update("checkmyuni:totp-encryption:v1:").update(secret).digest();
}

function encodeBase32(bytes: Uint8Array) {
  let bits = 0;
  let value = 0;
  let result = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      result += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits) result += BASE32[(value << (5 - bits)) & 31];
  return result;
}

function decodeBase32(value: string) {
  let bits = 0;
  let buffer = 0;
  const output: number[] = [];
  for (const char of value.toUpperCase().replace(/=+$/, "").replace(/\s/g, "")) {
    const index = BASE32.indexOf(char);
    if (index < 0) throw new Error("Invalid two-factor secret.");
    buffer = (buffer << 5) | index;
    bits += 5;
    if (bits >= 8) {
      output.push((buffer >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

export function createTotpSecret() {
  return encodeBase32(randomBytes(20));
}

export function encryptTotpSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}

function decryptTotpSecret(value: string) {
  const [version, iv, tag, encrypted] = value.split(".");
  if (version !== "v1" || !iv || !tag || !encrypted) throw new Error("Saved two-factor secret could not be read.");
  const decipher = createDecipheriv("aes-256-gcm", secretKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8");
}

export function verifyTotp(secret: string, input: string, now = Date.now()) {
  const code = input.replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return false;
  const key = decodeBase32(secret);
  const counter = Math.floor(now / 30_000);
  for (const delta of [-1, 0, 1]) {
    const message = Buffer.alloc(8);
    message.writeBigUInt64BE(BigInt(counter + delta));
    const digest = createHmac("sha1", key).update(message).digest();
    const offset = digest[digest.length - 1] & 0x0f;
    const binary = ((digest[offset] & 0x7f) << 24) | ((digest[offset + 1] & 0xff) << 16) | ((digest[offset + 2] & 0xff) << 8) | (digest[offset + 3] & 0xff);
    const expected = String(binary % 1_000_000).padStart(6, "0");
    let difference = 0;
    for (let index = 0; index < expected.length; index++) difference |= expected.charCodeAt(index) ^ code.charCodeAt(index);
    if (difference === 0) return true;
  }
  return false;
}

function normalizedRecoveryCode(value: string) {
  return value.toUpperCase().replace(/[\s-]/g, "");
}

function recoveryCodeHash(userId: string, value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be configured for recovery codes.");
  return createHmac("sha256", secret).update(`checkmyuni:recovery:v1:${userId}:`).update(normalizedRecoveryCode(value)).digest("hex");
}

export function createRecoveryCodes() {
  const codes = Array.from({ length: 10 }, () => randomBytes(6).toString("hex").toUpperCase().match(/.{1,4}/g)!.join("-"));
  return codes;
}

export function hashRecoveryCodes(userId: string, codes: string[]) {
  return codes.map((code) => recoveryCodeHash(userId, code));
}

export async function verifyTotpOrConsumeRecovery(user: { id: string; twoFactorSecretEncrypted: string | null }, input: string) {
  if (!user.twoFactorSecretEncrypted) return false;
  if (verifyTotp(decryptTotpSecret(user.twoFactorSecretEncrypted), input)) return true;
  if (!/^[A-F0-9\s-]{12,24}$/i.test(input)) return false;
  const digest = recoveryCodeHash(user.id, input);
  const removed = await prisma.$executeRaw`
    UPDATE "User"
    SET "twoFactorRecoveryCodeHashes" = array_remove("twoFactorRecoveryCodeHashes", ${digest})
    WHERE "id" = ${user.id} AND ${digest} = ANY("twoFactorRecoveryCodeHashes")
  `;
  return removed > 0;
}

export function totpProvisioningUri(secret: string, email: string) {
  const label = encodeURIComponent(`CheckMyUni:${email}`);
  const params = new URLSearchParams({ secret, issuer: "CheckMyUni", algorithm: "SHA1", digits: "6", period: "30" });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function decryptPendingTotpSecret(secret: string) {
  return decryptTotpSecret(secret);
}
