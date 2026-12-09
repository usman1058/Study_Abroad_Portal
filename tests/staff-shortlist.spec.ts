import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const programName = "Bachelor of Computer Science";
const secondProgramName = "Master of Information Technology";

test("staff can export several courses and start an application from a student's shortlist", async ({ page, request }) => {
  await page.goto("/search?type=programs&q=computer");
  await expect(page.getByRole("checkbox", { name: "Select " + programName })).toBeVisible();
  await page.goto("/programs?perPage=6");
  await page.getByRole("checkbox", { name: "Select " + programName }).check();
  await page.getByRole("checkbox", { name: "Select " + secondProgramName }).check();
  const student = page.getByRole("combobox", { name: "Choose a student for program shortlists" });
  await student.selectOption({ label: "Sam Student · student@studyabroad.test" });
  const studentId = await student.inputValue();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: /Download.*PDF/ }).click();
  const pdf = await downloaded;
  expect((await readFile(await pdf.path())).subarray(0, 5).toString()).toBe("%PDF-");

  const saved = page.waitForResponse((response) => response.url().endsWith("/api/shortlist") && response.request().method() === "POST");
  await page.getByRole("button", { name: "Add to shortlist" }).click();
  expect([200, 201]).toContain((await saved).status());
  await page.getByRole("link", { name: "Open shortlist" }).click();
  await expect(page.getByRole("heading", { name: "Student shortlists" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Download shortlist PDF" })).toHaveAttribute("href", "/api/shortlist/" + studentId + "/pdf");

  const choices = await request.get("/api/shortlist?studentId=" + studentId);
  expect(choices.status()).toBe(200);
  const programs = (await choices.json()).data as { id: string; label: string }[];
  const program = programs.find(({ label }) => label.startsWith(programName + " — "));
  expect(program).toBeDefined();
  expect(programs.some(({ label }) => label.startsWith(secondProgramName + " — "))).toBe(true);
  const path = "/application?" + new URLSearchParams({ studentId, programId: program!.id });
  await page.getByRole("link", { name: "Start application" }).and(page.locator(`a[href="${path}"]`)).filter({ visible: true }).click();
  await expect(page.getByRole("dialog", { name: /application/i })).toBeVisible();
  await expect(page.getByLabel("Choose from shortlist")).toHaveValue(program!.id);

  const invalidPassport = await request.post("/api/applications", { data: { studentId, programId: program!.id, submit: true, passportExpiry: "2020-01-01" } });
  expect(invalidPassport.status()).toBe(422);
  expect((await invalidPassport.json()).error).toMatch(/more than one year/i);
  const unknownStudent = await request.get("/api/shortlist?studentId=invalid-student");
  expect(unknownStudent.status()).toBe(404);
  const shortlistPdf = await request.get(`/api/shortlist/${studentId}/pdf`);
  expect(shortlistPdf.status()).toBe(200);
  expect((await shortlistPdf.body()).toString("latin1").match(/\/Type \/Page\b/g)?.length).toBeGreaterThanOrEqual(2);
});

test("partner PDF exports use the company logo and have a separate cover", async ({ page, request }) => {
  await page.goto("/profile");
  const logo = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 32;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#164e3e";
    context.fillRect(0, 0, 96, 32);
    context.fillStyle = "white";
    context.fillText("Test logo", 10, 20);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/profile") && response.request().method() === "PUT");
  await page.getByLabel(/Company logo/).setInputFiles({ name: "agency-logo.png", mimeType: "image/png", buffer: Buffer.from(logo, "base64") });
  await expect(page.getByRole("button", { name: "Remove logo", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save profile" }).click();
  expect((await saved).status()).toBe(200);
  try {
    const catalog = await request.get("/api/public/programs");
    const programIds = (await catalog.json()).programs.slice(0, 2).map(({ id }: { id: string }) => id);
    const exports = [
      await request.post("/api/programs/pdf-bulk", { data: { programIds } }),
      await request.get(`/api/programs/${programIds[0]}/pdf`),
      await request.get("/api/short-courses/ielts-prep/pdf"),
    ];
    for (const [index, pdf] of exports.entries()) {
      expect(pdf.status()).toBe(200);
      const document = (await pdf.body()).toString("latin1");
      const pages = document.match(/\/Type \/Page\b/g)?.length ?? 0;
      expect(pages).toBeGreaterThanOrEqual(2);
      if (index === 2) expect(pages).toBe(2);
      expect(document.match(/\/MediaBox \[0 0 595\.28\d* 841\.89\d*\]/g)).toHaveLength(pages);
      expect(document).toMatch(/\/Subtype \/Image[\s\S]{0,120}\/Width 96\s+\/Height 32\b/);
    }
  } finally {
    await request.put("/api/profile", { data: { companyLogo: "" } });
  }
});
