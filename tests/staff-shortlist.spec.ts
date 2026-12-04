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
  const student = page.getByRole("combobox", { name: "Student for shortlist" });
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
});

test("agency and counselor profiles include a reusable program PDF logo", async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name === "manager", "Company PDF branding belongs to agencies and counselors.");
  const logo = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN9sAAAAASUVORK5CYII=", "base64");
  await page.goto("/profile");
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/profile") && response.request().method() === "PUT");
  await page.getByLabel(/Company logo/).setInputFiles({ name: "agency-logo.png", mimeType: "image/png", buffer: logo });
  await expect(page.getByRole("button", { name: "Remove logo", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save profile" }).click();
  expect((await saved).status()).toBe(200);
  try {
    const catalog = await request.get("/api/public/programs");
    const programIds = (await catalog.json()).programs.slice(0, 2).map(({ id }: { id: string }) => id);
    const pdf = await request.post("/api/programs/pdf-bulk", { data: { programIds } });
    expect(pdf.status()).toBe(200);
    expect((await pdf.body()).toString("latin1")).toContain("/Subtype /Image");
  } finally {
    await request.put("/api/profile", { data: { companyLogo: "" } });
  }
});
