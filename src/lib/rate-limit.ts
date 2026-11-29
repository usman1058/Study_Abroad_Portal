import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}

function opaqueKey(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be configured for rate limiting.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

function clientAddress(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = req.headers.get("x-real-ip")?.trim();
  const candidate = real || forwarded || "unknown";
  return candidate.length <= 64 ? candidate : "unknown";
}

/** Shared, atomic Postgres rate limit so serverless instance changes cannot reset counters. */
export async function checkRateLimit(config: RateLimitConfig, key: string): Promise<boolean> {
  const now = new Date();
  const nextResetAt = new Date(now.getTime() + config.windowMs);
  const digest = opaqueKey(`${config.keyPrefix}:${key}`);
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt", "createdAt", "updatedAt")
    VALUES (${digest}, 1, ${nextResetAt}, ${now}, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."resetAt" <= ${now} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= ${now} THEN ${nextResetAt} ELSE "RateLimitBucket"."resetAt" END,
      "updatedAt" = ${now}
    RETURNING "count"
  `;
  return Number(rows[0]?.count ?? config.maxRequests + 1) <= config.maxRequests;
}

export function rateLimit(config: RateLimitConfig) {
  return async function (req: NextRequest): Promise<NextResponse | null> {
    if (!await checkRateLimit(config, clientAddress(req))) {
      return NextResponse.json(
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(Math.max(1, Math.ceil(config.windowMs / 1000))) } },
      );
    }
    return null;
  };
}

export const signupRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 5, keyPrefix: "signup" });
export const loginRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 10, keyPrefix: "login" });
