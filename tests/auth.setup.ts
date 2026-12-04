import { existsSync, mkdirSync } from "node:fs";
import { createHmac } from "node:crypto";
import { expect, test as setup, type Page } from "@playwright/test";
import { ADMIN, STUDENT, TEST_PASSWORD } from "./helpers";

const AGENCY = { email: "agency@studyabroad.test", password: TEST_PASSWORD };

const STUDENT_FILE = ".auth/student.json";
const ADMIN_FILE = ".auth/admin.json";
const AGENCY_FILE = ".auth/agency.json";
const MANAGER_FILE = ".auth/manager.json";
const COUNSELOR_FILE = ".auth/counselor.json";

// Validate cached sessions with the server before starting a new sign-in.
async function uiLogin(page: Page, path: string, email: string, password: string, landing: RegExp) {
  await page.goto(path);
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  const callback = page.waitForResponse(
    (response) => response.url().includes("/api/auth/callback/credentials"),
    { timeout: 30_000 },
  ).catch(() => null);
  await page.getByRole("button", { name: "Sign in" }).click();
  const callbackResponse = await callback;
  if (!callbackResponse || callbackResponse.status() >= 500) return false;
  try {
    if (email === ADMIN.email) {
      await page.waitForURL(/\/(home|two-factor\/setup)(?:[/?]|$)/, { timeout: 8_000 }).catch(() => {});
      let secret = process.env.PLAYWRIGHT_ADMIN_TOTP;
      if (new URL(page.url()).pathname === "/two-factor/setup") {
        secret = await page.getByLabel("Setup key", { exact: true }).inputValue();
        await page.getByLabel("Authenticator code", { exact: true }).fill(totp(secret));
        await page.getByRole("button", { name: "Verify and enable" }).click();
        await page.getByRole("button", { name: /I saved them/ }).click();
        await page.waitForURL("**/partner/login?*");
        await page.getByRole("textbox", { name: "Email" }).fill(email);
        await page.getByLabel("Password", { exact: true }).fill(password);
        await page.getByRole("button", { name: "Sign in", exact: true }).click();
      }
      if (secret && !landing.test(new URL(page.url()).pathname)) {
        const code = totp(secret);
        for (let index = 0; index < code.length; index++) {
          await page.getByLabel(`Authenticator digit ${index + 1}`, { exact: true }).fill(code[index]);
        }
        await page.getByRole("dialog").getByRole("button", { name: "Verify and sign in" }).click();
      }
    }
    await page.waitForURL(landing, { timeout: 20_000 });
    return true;
  } catch {
    return false;
  }
}

function totp(secret: string) {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of secret.toUpperCase().replace(/=+$/, "")) {
    const index = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(character);
    if (index < 0) throw new Error("Invalid test authenticator key");
    buffer = (buffer << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 255);
    }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = hash[hash.length - 1] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

async function ensureSession(
  page: Page,
  file: string,
  path: string,
  email: string,
  password: string,
  landing: RegExp,
  baseURL?: string,
) {
  if (existsSync(file)) {
    const cached = await page.context().browser()!.newContext({ storageState: file, baseURL });
    try {
      if ((await cached.request.get("/api/notifications/unread-count")).status() === 200) return;
    } finally {
      await cached.close();
    }
  }

  mkdirSync(".auth", { recursive: true });
  setup.setTimeout(90_000);
  if (!(await uiLogin(page, path, email, password, landing))) {
    throw new Error("Sign-in for " + email + " did not reach its expected destination. Already-enrolled admin fixtures require PLAYWRIGHT_ADMIN_TOTP if their cached session has expired.");
  }
  expect((await page.request.get("/api/notifications/unread-count")).status()).toBe(200);
  await page.context().storageState({ path: file });
}

setup("create student session", async ({ page, baseURL }) => {
  await ensureSession(page, STUDENT_FILE, "/student/login", STUDENT.email, STUDENT.password, /\/student-home/, baseURL);
});

setup("create admin session", async ({ page, baseURL }) => {
  await ensureSession(page, ADMIN_FILE, "/partner/login", ADMIN.email, ADMIN.password, /\/home/, baseURL);
});

setup("create agency session", async ({ page, baseURL }) => {
  await ensureSession(page, AGENCY_FILE, "/partner/login", AGENCY.email, AGENCY.password, /\/home/, baseURL);
});

setup("create manager session", async ({ page, baseURL }) => {
  await ensureSession(page, MANAGER_FILE, "/partner/login", "manager@studyabroad.test", TEST_PASSWORD, /\/home/, baseURL);
});

setup("create counselor session", async ({ page, baseURL }) => {
  await ensureSession(page, COUNSELOR_FILE, "/partner/login", "counselor@studyabroad.test", TEST_PASSWORD, /\/home/, baseURL);
});
