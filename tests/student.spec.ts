import { test, expect } from "@playwright/test";
import { expectLanding } from "./helpers";

const STUDENT_PAGES: [string, string][] = [
  ["/my-applications", "My applications"],
  ["/apply", "Start an application"],
  ["/programs", "Programs"],
  ["/scholarships", "Scholarships"],
  ["/short-courses", "Course catalog"],
  ["/my-shortlist", "My shortlist"],
  ["/messages", "Messages"],
  ["/documents", "My documents"],
  ["/payments", "Payments"],
  ["/profile", "Profile"],
  ["/settings", "Settings"],
  ["/support", "Support tickets"],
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
    await expect(nav.getByRole("link", { name: "Start application" })).toBeVisible();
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
    const chart = page.getByRole("img", { name: "Bar chart showing new applications by month" });
    await expect(chart).toBeVisible();
    await expect(chart.locator('rect[height]:not([height="0"])').first()).toBeVisible();
    await expect(page.getByText("Application progress", { exact: true })).toBeVisible();
  });

  test("student homepage keeps the next step and shortcut navigation usable on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/student-home");
    const heading = page.getByRole("heading", { level: 1, name: "Welcome, Sam" });
    await expect(heading).toBeVisible();
    await expect(page.locator("[data-student-page-heading]")).toHaveCSS("animation-name", "none");
    await expect(page.getByRole("region", { name: "Next step" }).getByRole("link")).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Featured announcements" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

    const trigger = page.getByRole("button", { name: "Open navigation" });
    await trigger.click();
    await expect(page.getByRole("dialog", { name: "Workspace navigation" }).getByRole("link", { name: "Documents" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();

    const notifications = page.getByRole("button", { name: "Notifications" });
    await notifications.click();
    const popover = page.locator("#notification-menu");
    await expect(popover).toBeVisible();
    const bounds = (await popover.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
    await page.keyboard.press("Escape");
    await expect(notifications).toBeFocused();
    await expect(popover).toHaveCount(0);

    const shortcuts = page.getByRole("navigation", { name: "Student shortcuts" });
    await expect(shortcuts.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    await shortcuts.getByRole("link", { name: "Applications" }).click();
    await expect(page).toHaveURL(/\/my-applications$/);
    await expect(shortcuts.getByRole("link", { name: "Applications" })).toHaveAttribute("aria-current", "page");
    await shortcuts.getByRole("link", { name: "Learning" }).click();
    await expect(page).toHaveURL(/\/short-courses\?view=mine$/);
    await expect(shortcuts.getByRole("link", { name: "Learning" })).toHaveAttribute("aria-current", "page");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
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
    await page.goto("/short-courses?page=999&q=IELTS&delivery=hybrid");
    await expect(page.getByText("IELTS Preparation (6-week intensive)").first()).toBeVisible();
  });

  test("a new application links only the selected general document", async ({ request }) => {
    test.setTimeout(120_000);
    const [{ programs }, applications] = await Promise.all([
      request.get("/api/public/programs").then((response) => response.json()),
      request.get("/api/applications").then((response) => response.json()),
    ]);
    const program = programs.find(({ id }: { id: string }) =>
      !applications.data.data.some(({ programId }: { programId: string }) => programId === id));
    expect(program).toBeDefined();
    const documentIds: string[] = [];
    let draftId: string | undefined;
    try {
      const base64 = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n% local test fixture\n").toString("base64");
      for (const type of ["PASSPORT", "TRANSCRIPT"]) {
        const uploaded = await request.post("/api/documents", { data: { type, base64 } });
        expect(uploaded.status()).toBe(201);
        documentIds.push((await uploaded.json()).data.id);
      }
      const response = await request.post("/api/applications", { data: { programId: program.id, documentIds: documentIds.slice(0, 1) } });
      expect(response.status()).toBe(201);
      draftId = (await response.json()).data.id;
      const application = await (await request.get(`/api/applications/${draftId}`)).json();
      expect(application.data.documents.map(({ id }: { id: string }) => id)).toEqual([documentIds[0]]);
      const listed = await (await request.get("/api/documents")).json();
      expect(listed.data.data.find(({ id }: { id: string }) => id === documentIds[1])?.applicationId).toBeNull();
    } finally {
      if (draftId) await request.delete(`/api/applications/${draftId}`).catch(() => {});
      for (const id of documentIds) await request.delete(`/api/documents/${id}`).catch(() => {});
    }
  });

  test("document pagination handles a zero limit as one item", async ({ request }) => {
    const response = await request.get("/api/documents?limit=0");
    expect(response.ok()).toBeTruthy();
    expect((await response.json()).data.data.length).toBeLessThanOrEqual(1);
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
