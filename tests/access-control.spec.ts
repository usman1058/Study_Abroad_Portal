import { test, expect } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { credentialVersion } from "../src/lib/session-version";
import { redactAuditPayload } from "../src/lib/audit-redaction";
import { STUDENT, TEST_PASSWORD } from "./helpers";

const PROTECTED_ROUTES = [
  "/home",
  "/my-applications",
  "/apply",
  "/programs",
  "/users",
  "/scholarships",
  "/short-courses",
  "/search",
  "/application",
  "/partner-commissions",
  "/transaction",
  "/documents",
  "/reports",
  "/visitor-form",
  "/my-shortlist",
  "/messages",
  "/payments",
  "/profile",
  "/settings",
];

test.describe("Unauthenticated access control", () => {
  for (const attempt of [
    { path: "/partner/login", email: STUDENT.email, message: "Use Student Login for this account." },
    { path: "/student/login", email: "agency@studyabroad.test", message: "Use Partner Login for this account." },
  ]) {
    test(`${attempt.path} rejects credentials for the other portal`, async ({ page }) => {
      await page.goto(attempt.path);
      await page.getByRole("textbox", { name: "Email" }).fill(attempt.email);
      await page.getByLabel("Password", { exact: true }).fill(TEST_PASSWORD);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(page.getByText(attempt.message, { exact: true })).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`${attempt.path}$`));
      const session = await (await page.request.get("/api/auth/session")).json();
      expect(session?.user).toBeUndefined();
    });
  }

  test("audit payloads redact credentials, payment details, and file URLs recursively", () => {
    expect(redactAuditPayload({
      token: "invite-bearer-secret",
      course: { meetingLink: "https://meeting.invalid", bankDetails: { accountNumber: "12345" } },
      accountNumber: "12345",
      iban: "PK00TEST123",
      routingNumber: "00123456",
      nested: [{ imageUrl: "https://image.invalid/private?sig=secret", linkUrl: "https://example.invalid/?token=private", title: "Banner" }],
      university: { logoUrl: "https://cdn.invalid/logo.svg?sig=private" },
      description: "Public course description",
    })).toEqual({
      token: "[REDACTED]",
      course: { meetingLink: "[REDACTED]", bankDetails: "[REDACTED]" },
      accountNumber: "[REDACTED]",
      iban: "[REDACTED]",
      routingNumber: "[REDACTED]",
      nested: [{ imageUrl: "[REDACTED]", linkUrl: "[REDACTED]", title: "Banner" }],
      university: { logoUrl: "[REDACTED]" },
      description: "Public course description",
    });
  });

  test("guest invite routes reach token validation without a session", async ({ request }) => {
    const response = await request.get("/invite/opaque-audit-token", {
      maxRedirects: 0,
      timeout: 30_000,
    });
    expect(response.headers().location).toBeUndefined();
  });

  test("responses include baseline security headers", async ({ request }) => {
    const response = await request.get("/");
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    if (new URL(response.url()).protocol === "http:") {
      expect(headers["content-security-policy"]).not.toContain("upgrade-insecure-requests");
    }

    const protectedResponse = await request.get("/home", { maxRedirects: 0 });
    const csp = protectedResponse.headers()["content-security-policy"];
    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/]+=*' 'strict-dynamic'/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");

    const signupResponse = await request.get("/student/signup");
    const signupCsp = signupResponse.headers()["content-security-policy"];
    const nonce = signupCsp.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    expect(await signupResponse.text()).toContain(`nonce="${nonce}"`);
  });

  test("legacy sessions without a credential fingerprint are treated as signed out", async ({ request }) => {
    const secret = process.env.AUTH_SECRET;
    expect(secret).toBeTruthy();
    const token = await encode({
      secret: secret!,
      salt: "authjs.session-token",
      token: { sub: "legacy-audit-session", id: "legacy-audit-session", role: "SUPER_ADMIN" },
    });
    const response = await request.get("/home", {
      headers: { cookie: `authjs.session-token=${token}` },
      maxRedirects: 0,
    });

    expect(response.status()).toBe(307);
    expect(response.headers().location).toMatch(/\/$/);
  });

  test("password changes invalidate the session credential fingerprint", () => {
    const initial = credentialVersion("bcrypt-hash-before-password-change");
    const unchanged = credentialVersion("bcrypt-hash-before-password-change");
    const changed = credentialVersion("bcrypt-hash-after-password-change");

    expect(initial).toBe(unchanged);
    expect(changed).not.toBe(initial);
  });

  for (const route of PROTECTED_ROUTES) {
    test(`anonymous visit to ${route} is redirected to landing`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("heading", { level: 1, name: "Choose your workspace." })).toBeVisible();
    });
  }

  test("unknown route redirects to not-found page", async ({ page }) => {
    const response = await page.goto("/this-route-does-not-exist");
    expect(response?.status()).toBe(404);
  });
});
