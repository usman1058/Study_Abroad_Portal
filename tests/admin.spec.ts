import { test, expect } from "@playwright/test";

const ADMIN_PAGES: [string, RegExp][] = [
  ["/home", /Admissions overview/],
  ["/users", /^Users$/],
  ["/programs", /^Programs$/],
  ["/universities", /^Universities$/],
  ["/scholarships", /^Scholarships$/],
  ["/advertisements", /^Advertisement management$/],
  ["/blog", /^Blog studio$/i],
  ["/short-courses", /^Manage courses$/],
  ["/search", /^Advanced search$/],
  ["/application", /^Applications$/],
  ["/partner-commissions", /^Partner Commissions$/],
  ["/transaction", /^Transactions$/],
  ["/documents", /^Documents$/],
  ["/reports", /^Reports & analytics$/],
  ["/visitor-form", /^Visitor leads$/],
  ["/messages", /^Messages$/],
  ["/payments", /^Payments$/],
  ["/profile", /^Profile$/],
  ["/settings", /^Settings$/],
];

test.describe("Admin dashboard (SUPER_ADMIN)", () => {
  for (const [route, heading] of ADMIN_PAGES) {
    test(`${route} renders`, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.getByRole("complementary", { name: "Main navigation" })).toBeVisible();
    });
  }

  test("sidebar shows partner nav only (no student sections)", async ({ page }) => {
    await page.goto("/home");
    const nav = page.getByRole("complementary", { name: "Main navigation" }).getByRole("navigation");
    await expect(nav.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Users" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Application" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Reports" })).toBeVisible();

    await expect(nav.getByRole("link", { name: "My Applications" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "My Shortlist" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Apply Application" })).toHaveCount(0);
  });

  test("the student homepage routes admins to their own workspace", async ({ page }) => {
    await page.goto("/student-home");
    await expect(page).toHaveURL(/\/home\/?$/);
    await expect(page.getByRole("heading", { level: 1, name: /Admissions overview/ })).toBeVisible();
    await expect(page.locator("[data-student-workspace]")).toHaveCount(0);
  });

  test("admin homepage exposes mobile shortcuts, keyboard access, and real dashboard counts", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/home");
    await expect(page.getByRole("heading", { level: 1, name: "Admissions overview" })).toBeVisible();
    await expect(page.locator(".admin-home-hero")).toHaveCSS("animation-name", "none");
    await expect(page.getByRole("region", { name: "Key metrics" })).toBeVisible();
    await expect(page.getByRole("list", { name: "New applications in the last six months" }).getByRole("listitem")).toHaveCount(6);
    await expect(page.getByRole("link", { name: /Documents to verify/ })).toHaveAttribute("href", "/documents?docs=pending");
    const nav = page.getByRole("navigation", { name: "Admin shortcuts" });
    await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    const trigger = page.getByRole("button", { name: "Open navigation" });
    await trigger.click();
    await expect(page.getByRole("dialog", { name: "Workspace navigation" }).getByRole("link", { name: "Reports" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await nav.getByRole("link", { name: "Applications" }).click();
    await expect(page).toHaveURL(/\/application$/, { timeout: 30_000 });
    await expect(nav.getByRole("link", { name: "Applications" })).toHaveAttribute("aria-current", "page");

    await page.setViewportSize({ width: 320, height: 760 });
    await page.goto("/my-shortlist");
    await expect(page.getByRole("combobox", { name: "Student" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test("programs can be selected and downloaded together in one PDF", async ({ page }) => {
    await page.goto("/programs");
    const boxes = page.getByRole("checkbox", { name: /^Select / });
    await expect(boxes.first()).toBeVisible();
    await boxes.nth(0).check();
    await boxes.nth(1).check();
    await expect(page.getByText(/2 programs selected/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible();
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await expect(page.getByText(/programs selected/)).toHaveCount(0);
  });

  test("program form offers PhD as a study level", async ({ page }) => {
    await page.goto("/programs");
    await page.goto("/programs/new");
    const phd = page.getByLabel("Level").locator('option[value="phd"]');
    await expect(phd).toHaveCount(1);
    await expect(phd).toHaveText("PhD");
  });

  test("users list shows seeded users and opens student detail", async ({ page }) => {
    await page.goto("/users");
    await expect(page.getByRole("row").filter({ hasText: "student@studyabroad.test" })).toBeVisible();

    const studentRow = page.getByRole("row").filter({ hasText: "student@studyabroad.test" });
    await studentRow.getByRole("link", { name: "Sam Student" }).click();
    await expect(page).toHaveURL(/\/users\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1, name: "Sam Student" })).toBeVisible();
    await expect(page.getByText("Applications").first()).toBeVisible();
  });

  test("applications list shows seeded application and detail page opens", async ({ page }) => {
    await page.goto("/application");
    await expect(page.getByRole("link", { name: "Bachelor of Computer Science" }).first()).toBeVisible();

    await page.getByRole("link", { name: "Bachelor of Computer Science" }).first().click();
    await expect(page).toHaveURL(/\/application\/[^/]+$/);
    await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
  });

  test("program with applications cannot be deleted", async ({ page }) => {
    const list = await page.request.get("/api/applications?limit=100");
    expect(list.status()).toBe(200);
    const payload = await list.json();
    const application = payload.data.data.find(
      (item: { program?: { name?: string } }) => item.program?.name === "Bachelor of Computer Science",
    );
    expect(application?.programId).toBeTruthy();

    const deletion = await page.request.delete(`/api/programs/${application.programId}`);
    expect(deletion.status()).toBe(409);
    const deletionBody = await deletion.json();
    expect(deletionBody.success).toBe(false);
    expect(deletionBody.error).toMatch(/applications? and cannot be deleted/i);

    const after = await page.request.get("/api/applications?limit=100");
    const afterPayload = await after.json();
    expect(afterPayload.data.data.some((item: { id: string }) => item.id === application.id)).toBe(true);
  });

  test("transactions list shows seeded transaction", async ({ page }) => {
    await page.goto("/transaction");
    await expect(page.getByText("Service fee for the Bachelor of Computer Science application").last()).toBeVisible();
  });

  test("super admin can edit a partner commission rate", async ({ page }) => {
    await page.goto("/partner-commissions");
    const editRate = page.getByRole("button", { name: /Edit commission/ }).first();
    await editRate.click();
    const rate = page.getByLabel("Commission rate (%)");
    const original = await rate.inputValue();
    await rate.fill("12.5");
    await page.getByRole("button", { name: "Save rate" }).click();
    await expect(page.getByText("12.5%", { exact: true }).last()).toBeVisible();

    await page.getByRole("button", { name: /Edit commission/ }).first().click();
    await page.getByLabel("Commission rate (%)").fill(original);
    await page.getByRole("button", { name: "Save rate" }).click();
  });

  test("admin cannot open student pages", async ({ page }) => {
    for (const route of ["/my-applications", "/apply"]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/home\/?$/);
      await expect(page.getByRole("complementary", { name: "Main navigation" })).toBeVisible();
    }
  });

  test("admin can upload, publish, and remove a dashboard carousel image", async ({ page }) => {
    const title = `E2E carousel ${Date.now()}`;
    await page.goto("/home");
    await page.getByRole("button", { name: "Manage advertisements" }).click();
    await page.getByRole("button", { name: "New" }).click();
    await page.locator("input[required]").fill(title);
    await page.getByLabel("Upload advertisement image").setInputFiles({
      name: "carousel.png",
      mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADElEQVR42mNk+M/wHwAF/gL+4bY5WQAAAABJRU5ErkJggg==", "base64"),
    });
    await expect(page.getByAltText("Advertisement preview")).toBeVisible();
    await page.getByRole("button", { name: "Create announcement" }).click();
    const deleteButton = page.getByRole("button", { name: `Delete ${title}` });
    await expect(deleteButton).toBeVisible();
    await deleteButton.click();
    await page.getByRole("button", { name: "Delete announcement" }).click();
    await expect(page.getByText("Announcement deleted.", { exact: true })).toBeVisible();
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  });

  test("main dashboard renders the application trend graph", async ({ page }) => {
    await page.goto("/home");
    const trend = page.getByRole("list", { name: "New applications in the last six months" });
    await expect(trend).toBeVisible();
    await expect(trend.getByRole("listitem")).toHaveCount(6);
  });
});

test("business keywords match the program subject and program fees appear separately", async ({ page, request }) => {
  const catalog = await request.get("/api/programs/picker");
  expect(catalog.status()).toBe(200);
  const universityId = (await catalog.json()).data.programs[0].universityId as string;
  const created = await request.post("/api/programs", {
    data: { universityId, name: "QA Management and Finance", level: "undergrad", field: "Business administration", tuitionFee: 12000, visaApplicationFee: 975, otherCharges: 450 },
  });
  expect(created.status(), await created.text()).toBe(201);
  const { id } = (await created.json()).data;
  try {
    await page.goto("/programs?q=business&perPage=6&sort=tuition");
    await expect(page.getByRole("checkbox", { name: "Select QA Management and Finance" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Select Bachelor of Computer Science" })).toHaveCount(0);
    await page.goto("/programs/" + id);
    await expect(page.getByText("Visa application fee", { exact: true })).toBeVisible();
    await expect(page.getByText("Other charges", { exact: true })).toBeVisible();
    const response = await request.get("/api/public/programs?q=business");
    expect((await response.json()).programs).toEqual(expect.arrayContaining([expect.objectContaining({ id, visaApplicationFee: "975", otherCharges: "450" })]));
  } finally {
    await request.delete("/api/programs/" + id);
  }
});
