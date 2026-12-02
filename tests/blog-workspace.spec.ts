import { expect, test } from "@playwright/test";

function localDateValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

test("blog workspace links expose the calendar and AI plan can queue a generated article", async ({ page }) => {
  await page.goto("/blog");
  const workspace = page.getByRole("navigation", { name: "Blog workspace" });
  await expect(workspace.getByRole("link", { name: "Articles" })).toHaveAttribute("aria-current", "page");
  await expect(workspace.getByRole("link", { name: "Publishing calendar" })).toBeVisible();
  await expect(workspace.getByRole("link", { name: "AI planner" })).toBeVisible();
  await expect(workspace.getByRole("link", { name: "AI settings" })).toBeVisible();

  await workspace.getByRole("link", { name: "Publishing calendar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Plan a week of articles" })).toBeVisible();
  await page.getByRole("link", { name: "AI planner" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Plan and queue articles with AI" })).toBeVisible();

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
    return route.fulfill({ status: 201, json: { success: true, data: { id: "test-post", slug: "comparing-international-university-offers", title: "Comparing International University Offers", status: "SCHEDULED" } } });
  });

  await page.getByLabel(/Topics/).fill(topic);
  await page.getByRole("button", { name: "Ask AI to plan" }).click();
  await expect(page.getByRole("heading", { name: "Suggested publishing plan" })).toBeVisible();
  await page.getByRole("button", { name: /Generate and schedule 1 post/ }).click();
  await expect(page.getByRole("status")).toContainText("1 AI article is scheduled");
  expect(queuedPost?.status).toBe("SCHEDULED");
  expect(typeof queuedPost?.scheduledAt).toBe("string");
  expect(queuedPost?.title).toBe("Comparing International University Offers");
  expect(generationRequest?.automaticPublication).toBe(true);
});
