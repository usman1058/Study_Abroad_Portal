import { test, expect } from "@playwright/test";
import { expectLanding } from "./helpers";

const STUDENT_PAGES: [string, string][] = [
  ["/my-applications", "My applications"],
  ["/apply", "Start an application"],
  ["/programs", "Programs"],
  ["/short-courses", "Short courses"],
  ["/my-shortlist", "My shortlist"],
  ["/messages", "Messages"],
  ["/payments", "Payments"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
];

test.describe("Student dashboard", () => {
  for (const [route, heading] of STUDENT_PAGES) {
    test(`${route} renders`, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByRole("complementary", { name: "Main navigation" })).toBeVisible();
    });
  }

  test("sidebar shows student nav only (no partner sections)", async ({ page }) => {
    await page.goto("/my-applications");
    const nav = page.locator("aside nav");
    await expect(nav.getByRole("link", { name: "My Applications" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Apply Application" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "My Shortlist" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Programs" })).toBeVisible();

    await expect(nav.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/student-home");
    await expect(nav.getByRole("link", { name: "Users" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Reports" })).toHaveCount(0);
    // Payments was removed from the student portal; the page is still reachable
    // by URL but the tab must not appear.
    await expect(nav.getByRole("link", { name: "Payments" })).toHaveCount(0);
  });

  test("seeded application is listed with stats", async ({ page }) => {
    await page.goto("/my-applications");
    await expect(page.getByText("Bachelor of Computer Science").last()).toBeVisible();
    await expect(page.getByText("Total applications")).toBeVisible();
    await page.goto("/student-home");
    await expect(page.getByText("My course list", { exact: true })).toBeVisible();
    await expect(page.getByText("IELTS Preparation (6-week intensive)").first()).toBeVisible();
    await expect(page.getByRole("img", { name: "Bar chart showing new applications by month" })).toBeVisible();
    await expect(page.getByText("Application progress", { exact: true })).toBeVisible();
  });

  test("desktop sidebar can collapse and expand", async ({ page }) => {
    await page.goto("/my-applications");
    await page.getByRole("button", { name: "Collapse navigation" }).click();
    await expect(page.getByRole("button", { name: "Expand navigation" })).toBeVisible();
    await page.getByRole("button", { name: "Expand navigation" }).click();
    await expect(page.getByRole("button", { name: "Collapse navigation" })).toBeVisible();
  });

  test("programs page lists seeded program and supports search input", async ({ page }) => {
    await page.goto("/programs?q=Bachelor%20of%20Computer%20Science");
    await expect(page.getByText("Bachelor of Computer Science", { exact: true })).toBeVisible();
  });

  test("short courses lists seeded course", async ({ page }) => {
    await page.goto("/short-courses");
    await expect(page.getByText("IELTS Preparation (6-week intensive)").first()).toBeVisible();
  });

  test("my shortlist contains seeded programs", async ({ page }) => {
    await page.goto("/my-shortlist");
    await expect(page.getByText("Bachelor of Computer Science").first()).toBeVisible();
  });

  test("profile shows seeded identity", async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByText("student@studyabroad.test").first()).toBeVisible();
  });

  test("student cannot open partner pages", async ({ page }) => {
    // Blocked pages bounce to "/", and the landing page forwards
    // Authenticated students return to their workspace home.
    for (const route of ["/home", "/users", "/application", "/transaction", "/reports"]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/student-home\/?$/);
      await expect(page.getByRole("heading", { level: 1, name: "Welcome, Sam" })).toBeVisible();
    }
  });

  test("sign out returns to landing page", async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      storageState: ".auth/student.json",
      baseURL,
    });
    await context.route("https://portal.checkmyuni.com/", (route) => route.fulfill({ status: 307, headers: { Location: new URL("/", baseURL).href } }));
    const page = await context.newPage();
    await page.goto("/my-applications");

    await page.getByRole("button", { name: /Sam Student/ }).click();
    await page.getByRole("button", { name: "Sign out" }).click();

    await expectLanding(page);
    expect((await page.request.get("/api/notifications/unread-count")).status()).toBe(401);
    await context.close();
  });
});
