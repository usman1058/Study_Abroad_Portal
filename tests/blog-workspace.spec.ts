import { expect, test } from "@playwright/test";

function localDateValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

test("blog workspace links expose the calendar and AI plan saves generated articles as drafts", async ({ page }) => {
  await page.goto("/blog");
  const workspace = page.getByRole("navigation", { name: "Blog workspace" });
  await expect(workspace.getByRole("link", { name: "Articles" })).toHaveAttribute("aria-current", "page");
  await expect(workspace.getByRole("link", { name: "Publishing calendar" })).toBeVisible();
  await expect(workspace.getByRole("link", { name: "AI planner" })).toBeVisible();
  await expect(workspace.getByRole("link", { name: "AI settings" })).toBeVisible();

  await workspace.getByRole("link", { name: "Publishing calendar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Plan a week of articles" })).toBeVisible();
  await page.getByRole("link", { name: "AI planner" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Plan articles with AI" })).toBeVisible();

  const scheduledDate = new Date();
  scheduledDate.setDate(scheduledDate.getDate() + 3);
  const topic = "How to compare international university offers";
  await page.route("**/api/blog/ai-plan", (route) => route.fulfill({ json: { success: true, data: { items: [{ topic, date: localDateValue(scheduledDate), time: "09:00" }] } } }));
  let generationRequest: Record<string, unknown> | undefined;
  await page.route("**/api/blog/generate", async (route) => {
    generationRequest = route.request().postDataJSON() as Record<string, unknown>;
    return route.fulfill({ json: { success: true, data: {
      title: "Comparing International University Offers",
      slug: "comparing-international-university-offers",
      excerpt: "A practical framework for comparing international university offers and making an informed choice.",
      contentMarkdown: `# Compare your options\n\n${"Review each offer carefully and confirm every detail with the institution before making a decision. ".repeat(3)}`,
      tags: ["study abroad"], seoTitle: "Compare University Offers", seoDescription: "Compare study abroad university offers with a clear checklist.", adBreakAfterParagraph: 4,
    } } });
  });
  let queuedPost: Record<string, unknown> | undefined;
  await page.route("**/api/blog", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    queuedPost = route.request().postDataJSON() as Record<string, unknown>;
    return route.fulfill({ status: 201, json: { success: true, data: { id: "test-post", slug: "comparing-international-university-offers", title: "Comparing International University Offers", status: "DRAFT" } } });
  });

  await page.getByLabel(/Topics/).fill(topic);
  await page.getByLabel("Start date").fill(localDateValue(scheduledDate));
  await page.getByRole("button", { name: "Ask AI to plan" }).click();
  await expect(page.getByRole("heading", { name: "Suggested publishing plan" })).toBeVisible();
  await page.getByRole("button", { name: "Generate drafts for review" }).click();
  await expect(page.getByRole("status")).toContainText("1 draft is ready for review");
  expect(queuedPost?.status).toBe("DRAFT");
  expect(typeof queuedPost?.scheduledAt).toBe("string");
  expect(queuedPost?.title).toBe("Comparing International University Offers");
  expect(generationRequest?.automaticPublication).toBeUndefined();
});

test("article recovery and editorial confirmation protect a draft before publication", async ({ page, request }) => {
  const slug = "qa-editorial-review-" + Date.now();
  const created = await request.post("/api/blog", { data: {
    slug, title: "A study abroad planning checklist", category: "STUDY_GUIDE", status: "DRAFT",
    excerpt: "How to organize an application and check university requirements before submitting it.",
    contentMarkdown: "Check each program’s published admissions criteria before you apply. Keep a copy of all forms and record the deadlines for each school.",
  } });
  expect(created.status(), await created.text()).toBe(201);
  const { id } = (await created.json()).data;
  try {
    const newHeadline = "Updated study abroad planning checklist";
    await page.goto("/blog/" + id + "/edit");
    await page.getByLabel("Headline").fill(newHeadline);
    await expect(page.getByText("Unsaved changes are backed up in this tab.")).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: "Restore edits" }).click();
    await expect(page.getByLabel("Headline")).toHaveValue(newHeadline);
    await page.getByLabel("Publishing status").selectOption("PUBLISHED");
    await page.getByRole("button", { name: "Publish article" }).click();
    await expect(page.getByText("Confirm that you are ready for this article to go live.")).toBeVisible();
    expect((await request.get("/api/public/blog/" + slug)).status()).toBe(404);
    await page.getByRole("checkbox", { name: /I reviewed this article/ }).check();
    const saved = page.waitForResponse((response) => response.url().endsWith("/api/blog/" + id) && response.request().method() === "PUT");
    await page.getByRole("button", { name: "Publish article" }).click();
    expect((await saved).status()).toBe(200);
    const posted = await request.get("/api/public/blog/" + slug);
    expect(posted.status()).toBe(200);
    expect(await posted.text()).toContain(newHeadline);
  } finally {
    await request.delete("/api/blog/" + id);
  }
});
