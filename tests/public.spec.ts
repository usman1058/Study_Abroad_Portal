import { test, expect } from "@playwright/test";

test.describe("Public pages (no auth)", () => {
  test("landing page switches between student and partner actions with the keyboard", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Choose your workspace." })).toBeVisible();

    const student = page.getByRole("radio", { name: "Student", exact: true });
    const partner = page.getByRole("radio", { name: "Institution / Partner" });
    await expect(student).toBeChecked();
    await expect(page.getByRole("link", { name: "Create student account" })).toHaveAttribute("href", "/student/signup");
    await student.focus();
    await page.keyboard.press("ArrowRight");
    await expect(partner).toBeChecked();
    await expect(page.getByRole("link", { name: "Create student account" })).toBeHidden();
    await expect(page.getByRole("link", { name: "Start partner application" })).toHaveAttribute("href", "/partner/signup");
  });

  test("student workspace navigates to student login", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/student\/login$/);
    await expect(page.getByRole("heading", { level: 1, name: "Student Login" })).toBeVisible();
  });

  test("partner workspace navigates to partner login", async ({ page }) => {
    await page.goto("/");
    await page.getByText("Institution / Partner", { exact: true }).click();
    await page.getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/partner\/login$/);
    await expect(page.getByRole("heading", { level: 1, name: "Partner Login" })).toBeVisible();
  });

  test("password recovery pages are reachable without an account", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(page.getByRole("heading", { level: 1, name: "Reset password" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();

    await page.goto("/reset-password");
    await expect(page).toHaveURL(/\/reset-password$/);
    await expect(page.getByRole("heading", { level: 1, name: "Choose a new password" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Request a new link" })).toBeVisible();

    await page.goto("/reset-password?token=smoke-test-token");
    await expect(page).toHaveURL(/\/reset-password$/);
    await expect(page.getByLabel("New password", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Confirm new password", { exact: true })).toBeVisible();
  });

  test("keyboard users can navigate the landing page and login controls with visible focus", async ({ page }) => {
    await page.goto("/");
    const studentSignIn = page.getByRole("link", { name: "Sign in", exact: true });
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Back to CheckMyUni home" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("radio", { name: "Student", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(studentSignIn).toBeFocused();
    expect(await studentSignIn.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return style.outlineStyle !== "none" || style.boxShadow !== "none";
    })).toBe(true);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/student\/login$/);

    const backLink = page.locator(`main a[href="/"]`).first();
    const email = page.getByRole("textbox", { name: "Email" });
    const forgotPassword = page.getByRole("link", { name: "Forgot password?" });
    const password = page.getByLabel("Password", { exact: true });
    const showPassword = page.getByRole("button", { name: "Show password" });

    await page.keyboard.press("Tab");
    await expect(backLink).toBeFocused();
    expect(await backLink.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return style.outlineStyle !== "none" || style.boxShadow !== "none";
    })).toBe(true);
    await page.keyboard.press("Tab");
    await expect(email).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(forgotPassword).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(password).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(showPassword).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { name: "Hide password" })).toBeFocused();
    await expect(password).toHaveAttribute("type", "text");
  });

  for (const [path, heading] of [
    ["/student/login", "Student Login"],
    ["/partner/login", "Partner Login"],
    ["/student/signup", "Student Signup"],
    ["/partner/signup", "Partner Signup"],
  ] as const) {
    test(`${path} renders with back link`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await page.locator(`main a[href="/"]`).first().click();
      await expect(page).toHaveURL(/\/$/);
    });
  }

  test("public account pages keep the cream-to-white backdrop with dark mode selected", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    for (const path of ["/", "/student/login", "/student/signup", "/partner/login", "/partner/signup", "/forgot-password", "/reset-password"]) {
      await page.goto(path);
      const surface = page.locator("main[data-portal-entry]");
      await expect(page.locator("html")).toHaveClass(/\bdark\b/);
      await expect(surface).toHaveCSS("background-image", /linear-gradient\(.*rgb\(248, 246, 238\).*rgb\(255, 255, 255\)/);
      await expect(surface).toHaveCSS("color-scheme", "light");
      expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");
    }
  });

  test("portal entry pairs guidance with desktop forms and shows the controls first on mobile", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [path, heading, art] of [
      ["/", "Choose your workspace.", "journey"],
      ["/student/login", "Student Login", "progress"],
      ["/student/signup", "Student Signup", "study"],
      ["/partner/login", "Partner Login", "network"],
      ["/partner/signup", "Partner Signup", "documents"],
    ] as const) {
      const controls = page.getByRole("region", { name: heading, exact: true });
      const guide = page.locator("aside[aria-labelledby='portal-guide-heading']");
      await page.setViewportSize({ width: 1366, height: 850 });
      await page.goto(path);
      const artwork = guide.locator(`[data-portal-art="${art}"]`);
      const illustration = artwork.locator("img");
      await expect(artwork).toBeVisible();
      await expect(illustration).toHaveAttribute("src", `/portal-illustrations/${art}.webp`);
      await expect.poll(() => illustration.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      await expect(illustration).toHaveCSS("animation-name", "none");
      const doodles = artwork.locator("svg");
      await expect(doodles).toHaveCount(2);
      await expect(doodles.first()).toHaveCSS("animation-name", "none");
      await expect(guide.getByRole("img", { name: "CheckMyUni" })).toHaveCount(path === "/" ? 1 : 0);
      const desktopControls = (await controls.boundingBox())!;
      const desktopGuide = (await guide.boundingBox())!;
      if (path.endsWith("/signup")) {
        expect(desktopGuide.x + desktopGuide.width).toBeLessThanOrEqual(desktopControls.x + 1);
      } else {
        expect(desktopControls.x + desktopControls.width).toBeLessThanOrEqual(desktopGuide.x + 1);
      }
      expect(desktopControls.width + desktopGuide.width).toBeGreaterThan(1100);

      await page.setViewportSize({ width: 390, height: 844 });
      const mobileControls = (await controls.boundingBox())!;
      const mobileGuide = (await guide.boundingBox())!;
      expect(mobileControls.y + mobileControls.height).toBeLessThanOrEqual(mobileGuide.y + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    }
  });

  test("account links animate the desktop panel swap when supported", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => {
      const start = document.startViewTransition?.bind(document);
      if (!start) return;
      document.startViewTransition = (update) => {
        const transition = start(update);
        void transition.ready.then(() => { document.documentElement.dataset.portalSwapReady = "true"; }).catch(() => {});
        return transition;
      };
    });
    await page.goto("/student/login");
    const artwork = page.locator('[data-portal-art="progress"]');
    await expect(artwork.locator("img")).toHaveCSS("animation-name", /portal-illustration-enter/);
    await expect(artwork.locator("svg").first()).toHaveCSS("animation-name", /portal-doodle-drift/);
    test.skip(!await page.evaluate(() => Boolean(document.startViewTransition)), "Browser does not support view transitions");
    await page.getByRole("link", { name: "Create a free account" }).click();
    await expect(page.getByRole("heading", { name: "Student Signup" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-portal-swap-ready", "true");
    await expect(page.locator("html")).not.toHaveAttribute("data-portal-auth-switch");
  });

  for (const path of [
    "/student/login",
    "/partner/login",
    "/student/signup",
    "/partner/signup",
  ]) {
    test(`${path} shows visible keyboard focus on the back link`, async ({ page }) => {
      await page.goto(path);
      const backLink = page.locator(`main a[href="/"]`).first();
      await page.keyboard.press("Tab");
      await expect(backLink).toBeFocused();
      expect(await backLink.evaluate((element) => {
        const style = window.getComputedStyle(element);
        return style.outlineStyle !== "none" || style.boxShadow !== "none";
      })).toBe(true);
    });
  }

  for (const [path, firstControl] of [
    ["/forgot-password", "Email"],
    ["/reset-password?token=keyboard-smoke-token", "New password"],
  ] as const) {
    test(`${path} supports keyboard navigation into the form`, async ({ page, browserName }) => {
      await page.goto(path);
      const backLink = page.locator(`main a[href="/"]`).first();
      const firstControlLocator = page.getByLabel(firstControl, { exact: true });
      if (browserName === "webkit") {
        // Safari/WebKit's default keyboard preference skips links while tabbing.
        expect(await backLink.evaluate((element) => (element as HTMLAnchorElement).tabIndex)).toBe(0);
        await page.keyboard.press("Tab");
      } else {
        await page.keyboard.press("Tab");
        await expect(backLink).toBeFocused();
        await page.keyboard.press("Tab");
      }
      await expect(firstControlLocator).toBeFocused();
    });
  }

  test("login form shows error on invalid credentials", async ({ page }) => {
    await page.goto("/student/login");
    await page.getByRole("textbox", { name: "Email" }).fill("wrong@studyabroad.test");
    await page.getByLabel("Password", { exact: true }).fill("WrongPassword123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Invalid email or password.")).toBeVisible();
  });

  test("password visibility toggle works", async ({ page }) => {
    await page.goto("/student/login");
    const password = page.getByLabel("Password", { exact: true });
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(password).toHaveAttribute("type", "password");
  });

  test("login page links to signup and vice versa", async ({ page }) => {
    await page.goto("/student/login");
    await page.getByRole("link", { name: "Create a free account" }).click();
    await expect(page).toHaveURL(/\/student\/signup$/);

    await page.goto("/partner/login");
    await page.getByRole("link", { name: "Request a partner account" }).click();
    await expect(page).toHaveURL(/\/partner\/signup$/);
  });

  test("student signup creates account and signs in", async ({ page }) => {
    const unique = Date.now();
    await page.goto("/student/signup");
    await page.getByLabel("First name").fill("E2E");
    await page.getByLabel("Last name").fill(`Tester${unique}`);
    await page.getByLabel("Phone").fill("+60129999999");
    await page.getByLabel("Email").fill(`e2e-student-${unique}@studyabroad.test`);
    await page.getByLabel("Password", { exact: true }).fill("Test@12345");
    await page.getByLabel("Confirm password", { exact: true }).fill("Test@12345");
    await page.getByRole("checkbox", { name: /agree to the terms/i }).check();
    await page.getByRole("button", { name: "Create account" }).click();

    await page.waitForURL(/\/student-home/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Next step" })).toBeVisible();
  });

  test("student signup retains the chosen program when automatic sign-in fails", async ({ page }) => {
    const catalog = await page.request.get("/api/public/programs");
    expect(catalog.status()).toBe(200);
    const { programs } = await catalog.json() as { programs: { id: string }[] };
    expect(programs.length).toBeGreaterThan(0);
    const programId = programs[0].id;
    await page.route(/\/api\/auth\/callback\/credentials(?:\?|$)/, (route) => route.fulfill({
      status: 401,
      json: { url: new URL("/api/auth/error?error=CredentialsSignin", route.request().url()).href },
    }));
    await page.goto(`/student/signup?programId=${encodeURIComponent(programId)}`);
    await page.getByLabel("First name").fill("QA");
    await page.getByLabel("Last name").fill("Applicant");
    await page.getByLabel("Phone").fill("+60129999999");
    await page.getByLabel("Email").fill(`handoff-${Date.now()}@studyabroad.test`);
    await page.getByLabel("Password", { exact: true }).fill("Test@12345");
    await page.getByLabel("Confirm password", { exact: true }).fill("Test@12345");
    await page.getByRole("checkbox", { name: /agree to the terms/i }).check();
    await page.getByRole("button", { name: "Create account" }).click();

    await page.waitForURL("**/student/login?*");
    expect(new URL(page.url()).searchParams.get("next")).toBe(`/apply?programId=${encodeURIComponent(programId)}`);
    await expect(page.getByText(/Applying for/)).toBeVisible();
  });

  test("partner signup form renders all fields", async ({ page }) => {
    await page.goto("/partner/signup");
    for (const label of [
      "Institution / partner name",
      "Business registration / licence number",
      "First name",
      "Last name",
      "Phone",
      "Country",
      "Email",
    ]) {
      await expect(page.getByLabel(label)).toBeVisible();
    }
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Verification documents" })).toBeVisible();
  });

  for (const role of ["student", "partner"] as const) {
    test(`${role} signup provides password feedback on narrow screens`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 740 });
      await page.goto(`/${role}/signup`);
      const password = page.getByLabel("Password", { exact: true });
      const confirmation = page.getByLabel("Confirm password", { exact: true });

      await password.fill("ab");
      await expect(page.getByText("Weak", { exact: true })).toBeVisible();
      await password.fill("Password1234");
      await expect(page.getByText("Easy to guess", { exact: true })).toBeVisible();
      await password.fill("Study123");
      await expect(page.getByText("Meets requirements", { exact: true })).toBeVisible();
      await password.fill("Travel-Beyond-2026");
      await expect(page.getByText("Stronger", { exact: true })).toBeVisible();
      await confirmation.fill("Different123");
      await expect(page.getByText("Passwords don’t match yet.")).toBeVisible();
      await confirmation.fill("Travel-Beyond-2026");
      await expect(page.getByText("Passwords match.")).toBeVisible();

      await page.getByRole("button", { name: "Show confirmation password" }).click();
      await expect(confirmation).toHaveAttribute("type", "text");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    });
  }
});
