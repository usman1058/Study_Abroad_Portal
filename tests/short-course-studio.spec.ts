import { expect as baseExpect, test } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { CONTRAST_JS, METRICS_JS } from "./helpers/visual-audit";

test.use({ actionTimeout: 20_000 });
test.describe.configure({ timeout: 240_000 });
const expect = baseExpect.configure({ timeout: 25_000 });

test("admin builds a short course and enrolled student receives its schedule and materials", async ({ page, browser }) => {
  const title = `QA short course ${Date.now()}`;
  const materialTitle = "Week one study guide";
  const meetingLink = "https://meet.example.test/qa-session";
  const materialBytes = Buffer.from("%PDF-1.4\n% short-course material QA\n");
  const receiptBytes = Buffer.from("%PDF-1.4\n% short-course receipt QA\n");
  let courseId: string | null = null;
  let studentContext: Awaited<ReturnType<typeof browser.newContext>> | null = null;
  mkdirSync(".audit-shots/course-workflow", { recursive: true });

  expect((await page.request.put("/api/profile", { data: { preferredCurrency: "MYR" } })).status()).toBe(200);
  await page.goto("/short-courses");
  await page.screenshot({ path: ".audit-shots/course-workflow/admin-course-list.png", fullPage: true });
  const origin = new URL(page.url()).origin;
  try {
    await page.getByRole("link", { name: "+ Create course" }).click();
    await page.waitForURL("**/short-courses/new", { timeout: 45_000 });
    const courseForm = page.locator("form").filter({ has: page.getByRole("button", { name: "Save draft" }) });
    await page.getByRole("combobox", { name: "Currency", exact: true }).filter({ visible: true }).selectOption("MYR");
    await page.screenshot({ path: ".audit-shots/course-workflow/admin-course-create.png", fullPage: true });
    await courseForm.getByLabel("Title").fill(title);
    await courseForm.getByLabel("Provider").fill("Portal QA Instructor");
    await courseForm.getByLabel("Duration").fill("4 weeks");
    await expect(courseForm.getByRole("spinbutton", { name: /^Fee \(MYR\)/ })).toBeVisible();
    await courseForm.getByRole("spinbutton", { name: /^Fee \(MYR\)/ }).fill("250");
    await courseForm.getByLabel("Payment Type").selectOption("PAID");
    await courseForm.getByLabel("Payment instructions").fill("E2E dummy bank transfer details");
    await courseForm.getByLabel("Class schedule overview").fill("Weekly live online classes");
    await courseForm.getByLabel("Course meeting link (optional)").fill(meetingLink);
    await courseForm.getByLabel("Description").fill("A short test course used to verify the complete learning workflow.");

    const createResponsePromise = page.waitForResponse((response) => response.url().endsWith("/api/short-courses") && response.request().method() === "POST");
    await courseForm.getByRole("button", { name: "Save draft" }).click();
    const createResponse = await createResponsePromise;
    expect(createResponse.status()).toBe(201);
    courseId = (await createResponse.json()).data.id as string;
    expect((await page.request.put(`/api/short-courses/${courseId}`, { data: { title } })).status()).toBe(200);
    const savedDraft = await (await page.request.get(`/api/short-courses/${courseId}`)).json();
    expect(savedDraft.data.paymentType).toBe("PAID");
    await expect(page).toHaveURL(new RegExp("/short-courses/" + courseId + "$"), { timeout: 35_000 });
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await page.getByRole("link", { name: "Open classroom dashboard" }).click();
    const adminMetrics = JSON.parse(await page.evaluate(METRICS_JS));
    const adminContrast = JSON.parse(await page.evaluate(CONTRAST_JS));
    expect(adminMetrics).toMatchObject({ overflow: 0, unlabeled: 0, h1: 1, targets: [] });
    expect(adminContrast).toEqual([]);
    await page.screenshot({ path: ".audit-shots/course-workflow/admin-course-classroom.png", fullPage: true });

    await page.getByRole("navigation", { name: "Short course sections" }).getByRole("link", { name: "Schedule" }).click();
    const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    await page.getByLabel("Class or lesson title").fill("Orientation session");
    await page.getByLabel("Starts").fill(date + "T09:30");
    await page.getByLabel("Ends").fill(date + "T10:30");
    await page.getByLabel("Class time zone").fill("Asia/Kuala_Lumpur");
    await page.getByLabel("Meeting link (optional)").fill(meetingLink);
    const sessionResponsePromise = page.waitForResponse((response) => response.url().includes(`/api/short-courses/${courseId}/sessions`) && response.request().method() === "POST");
    await page.getByRole("button", { name: "Add class session" }).click();
    expect((await sessionResponsePromise).status()).toBe(201);
    await expect(page.getByText("Orientation session", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Edit Orientation session" }).click();
    await page.getByLabel("Class or lesson title").fill("Rescheduled orientation");
    const [updatedSession] = await Promise.all([
      page.waitForResponse((response) => response.url().includes(`/api/short-courses/${courseId}/sessions/`) && response.request().method() === "PATCH", { timeout: 45_000 }),
      page.getByRole("button", { name: "Save session changes" }).click(),
    ]);
    expect(updatedSession.status()).toBe(200);
    await expect(page.getByText("Class session updated.")).toBeVisible();
    await page.getByRole("navigation", { name: "Short course sections" }).getByRole("link", { name: "Materials" }).click();
    await page.getByLabel("Material title").fill(materialTitle);
    await page.locator("input[type=file]").setInputFiles({ name: "week-one-guide.pdf", mimeType: "application/pdf", buffer: materialBytes });
    const materialResponsePromise = page.waitForResponse((response) => response.url().includes(`/api/short-courses/${courseId}/materials`) && response.request().method() === "POST");
    await page.getByRole("button", { name: "Upload material" }).click();
    const materialResponse = await materialResponsePromise;
    expect(materialResponse.status()).toBe(201);
    const materialId = (await materialResponse.json()).data.id as string;
    await expect(page.getByText(materialTitle)).toBeVisible();

    await page.getByRole("button", { name: "Publish " + materialTitle, exact: true }).click();
    await expect(page.getByText("Material published for enrolled students.")).toBeVisible();
    await page.getByRole("navigation", { name: "Short course sections" }).getByRole("link", { name: "Course setup" }).click();
    const editForm = page.locator("form").filter({ hasText: "Edit short course" });
    await editForm.getByLabel("Course visibility").selectOption("active");
    const publishResponsePromise = page.waitForResponse((response) => response.url().endsWith(`/api/short-courses/${courseId}`) && response.request().method() === "PUT");
    await editForm.getByRole("checkbox", { name: /I reviewed the preview/ }).check();
    await editForm.getByRole("button", { name: "Publish course" }).click();
    expect((await publishResponsePromise).status()).toBe(200);

    studentContext = await browser.newContext({ storageState: ".auth/student.json", viewport: { width: 390, height: 844 } });
    const studentPage = await studentContext.newPage();
    const courseApiUrl = `${origin}/api/short-courses/${courseId}`;
    const unpublishedDetails = await studentPage.request.get(courseApiUrl);
    expect(unpublishedDetails.status()).toBe(200);
    const publicCourse = (await unpublishedDetails.json()).data;
    expect(publicCourse.bankDetails).toBeUndefined();
    expect(publicCourse.meetingLink).toBeUndefined();
    const lockedMaterial = await studentPage.request.get(`${origin}/api/short-courses/${courseId}/materials/${materialId}`);
    expect(lockedMaterial.status()).toBe(403);

    await studentPage.goto(`${origin}/settings`);
    const currency = studentPage.getByRole("combobox", { name: "Currency", exact: true }).filter({ visible: true });
    if (await currency.inputValue() === "USD") {
      const savedMyr = studentPage.waitForResponse((response) => response.url().endsWith("/api/profile") && response.request().method() === "PUT");
      await currency.selectOption("MYR");
      expect((await savedMyr).status()).toBe(200);
    }
    const currencySave = studentPage.waitForResponse((response) => response.url().endsWith("/api/profile") && response.request().method() === "PUT");
    await currency.selectOption("USD");
    expect((await currencySave).status()).toBe(200);

    await studentPage.goto(`${origin}/short-courses/${courseId}`);
    await expect(studentPage.getByRole("heading", { level: 1, name: title })).toBeVisible();
    const studentMetrics = JSON.parse(await studentPage.evaluate(METRICS_JS));
    const studentContrast = JSON.parse(await studentPage.evaluate(CONTRAST_JS));
    expect(studentMetrics).toMatchObject({ overflow: 0, unlabeled: 0, h1: 1, targets: [] });
    expect(studentContrast).toEqual([]);
    await studentPage.screenshot({ path: ".audit-shots/course-workflow/student-course-locked-mobile.png", fullPage: true });
    await expect(studentPage.getByText(materialTitle)).toHaveCount(0);
    const convertedFee = studentPage.locator('span[title^="Approximate display conversion"]');
    await expect(convertedFee.first()).toContainText("US$59.52");
    await expect(convertedFee.first()).toHaveAttribute("title", /MYR/);

    await studentPage.goto(courseApiUrl.replace("/api/", "/") + "/classroom/sessions");
    await expect(studentPage.getByText(/Meeting links become available after enrollment/)).toBeVisible();
    await expect(studentPage.getByRole("link", { name: "Join class" })).toHaveCount(0);
    await studentPage.goto(courseApiUrl.replace("/api/", "/") + "/enroll");
    const [enrollResponse] = await Promise.all([
      studentPage.waitForResponse((response) => response.url().endsWith(`/api/short-courses/${courseId}/enroll`) && response.request().method() === "POST"),
      studentPage.getByRole("button", { name: "Confirm details and continue" }).click(),
    ]);
    expect(enrollResponse.status()).toBe(201);
    const enrollmentId = (await enrollResponse.json()).data.id as string;
    await expect(studentPage.getByRole("heading", { name: "Your request was received" })).toBeVisible();
    await expect(studentPage.getByText("E2E dummy bank transfer details")).toBeVisible();
    await expect(studentPage.getByRole("link", { name: /Join class/ })).toHaveCount(0);

    const receiptUpload = await studentPage.request.post(`${origin}/api/short-courses/${courseId}/receipt`, {
      data: { fileName: "qa-receipt.pdf", base64: `data:application/pdf;base64,${receiptBytes.toString("base64")}` },
    });
    expect(receiptUpload.status()).toBe(201);
    await studentPage.reload();
    await expect(studentPage.getByRole("heading", { name: "Your receipt is being reviewed" })).toBeVisible();

    await page.goto("/short-courses/reviews");
    const reviewRow = page.getByRole("article").filter({ hasText: title });
    await expect(reviewRow).toBeVisible();
    await expect(reviewRow.getByRole("link", { name: "Open receipt" })).toBeVisible();
    await reviewRow.getByRole("button", { name: /Reject .* receipt/ }).click();
    const [rejection] = await Promise.all([
      page.waitForResponse((response) => response.url().endsWith(`/api/short-courses/enrollments/${enrollmentId}`) && response.request().method() === "PATCH"),
      reviewRow.getByRole("button", { name: "Reject", exact: true }).click(),
    ]);
    expect(rejection.status()).toBe(200);
    await studentPage.goto(`${origin}/short-courses?view=mine&progress=attention`);
    const learningCard = studentPage.getByRole("article").filter({ hasText: title });
    await expect(learningCard.getByText("Needs attention")).toBeVisible();
    await learningCard.getByRole("link", { name: "Replace receipt" }).click();
    await expect(studentPage.getByRole("heading", { name: "Your receipt needs an update" })).toBeVisible();
    expect((await studentPage.request.post(`${origin}/api/short-courses/${courseId}/receipt`, {
      data: { fileName: "replacement-receipt.pdf", base64: `data:application/pdf;base64,${receiptBytes.toString("base64")}` },
    })).status()).toBe(201);
    await page.reload();
    const [approvalResponse] = await Promise.all([
      page.waitForResponse((response) => response.url().endsWith(`/api/short-courses/enrollments/${enrollmentId}`) && response.request().method() === "PATCH"),
      reviewRow.getByRole("button", { name: "Approve", exact: true }).click(),
    ]);
    expect(approvalResponse.status()).toBe(200);

    await studentPage.reload();
    await expect(studentPage.getByRole("heading", { name: "Your place is approved" })).toBeVisible();
    await studentPage.getByRole("link", { name: "Enter classroom" }).click();
    await expect(studentPage.getByText(materialTitle)).toBeVisible();
    await expect(studentPage.getByRole("link", { name: "Join next class" })).toHaveAttribute("href", meetingLink);
    await studentPage.getByRole("navigation", { name: "Short course sections" }).getByRole("link", { name: "Schedule" }).click();
    await expect(studentPage.getByRole("link", { name: "Join class" })).toHaveAttribute("href", meetingLink);
    const [calendarDownload] = await Promise.all([
      studentPage.waitForEvent("download"),
      studentPage.getByRole("button", { name: "Add all classes to calendar" }).click(),
    ]);
    const calendar = await readFile((await calendarDownload.path())!, "utf8");
    expect(calendar).toContain("BEGIN:VCALENDAR");
    expect(calendar).toContain("DTSTART:" + date.replaceAll("-", "") + "T013000Z");
    expect(calendar).toContain("DTEND:" + date.replaceAll("-", "") + "T023000Z");
    await studentPage.screenshot({ path: ".audit-shots/course-workflow/student-course-enrolled-mobile.png", fullPage: true });
    const materialDownload = await studentPage.request.get(`${origin}/api/short-courses/${courseId}/materials/${materialId}`);
    expect(materialDownload.status()).toBe(200);
    expect(await materialDownload.body()).toEqual(materialBytes);

    await page.goto(`/short-courses/${courseId}/classroom/students`);
    const studentRow = page.getByRole("listitem").filter({ hasText: "Sam Student" });
    await studentRow.getByText("Mark complete", { exact: false }).first().click();
    await studentRow.getByRole("button", { name: "Confirm completion" }).click();
    await expect(studentRow.getByText("Completed", { exact: true })).toBeVisible();
    await studentPage.goto(`${origin}/short-courses?view=mine&progress=completed`);
    await expect(learningCard.getByRole("link", { name: "Open classroom" })).toBeVisible();
    expect((await studentPage.request.delete(`${origin}/api/short-courses/${courseId}/enroll`)).status()).toBe(409);
  } finally {
    if (studentContext) {
      await studentContext.request.put(`${origin}/api/profile`, { data: { preferredCurrency: "MYR" }, timeout: 10_000 }).catch(() => {});
      await studentContext.close();
    }
    if (courseId) await page.request.delete(`${origin}/api/short-courses/${courseId}`, { timeout: 10_000 }).catch(() => {});
  }
});
