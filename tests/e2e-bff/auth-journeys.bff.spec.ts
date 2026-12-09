import arAuth from "../../src/i18n/messages/ar/authentication.json" with { type: "json" };
import enAuth from "../../src/i18n/messages/en/authentication.json" with { type: "json" };
import { expect, test } from "../e2e/test";
import {
  PASSWORD,
  SIGNED_OUT,
  accountMenu,
  controlMock,
  enterCode,
  expectNoSecretsInUrls,
  mockResendEmails,
  mockStats,
  recordUrls,
  resetMock,
  sessionCookie,
  sessionView,
  signIn,
} from "./helpers";

/*
 * Phase 21 A5: full Authentication journeys on the BUILT app (`next build` + `next start`) with
 * the development BFF and the deterministic mock backend (playwright.bff.config.ts). Each journey
 * uses the real pages, the real BFF routes and the real sealed cookies; nothing in the browser is
 * faked. Status-by-status mapping, contexts, CSRF and size limits are unit-tested in
 * `src/api/bff/*.test.ts`; the UI states in `tests/e2e/auth-*.spec.ts` (previews). This suite
 * proves the pieces work together.
 */

test.beforeEach(resetMock);

test("Register → Verify Email (wrong, expired, correct code) → Login, with no session before Login", async ({
  page,
}) => {
  const urls = recordUrls(page);
  await page.goto("/en/register");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.getByLabel("Full name").fill("New Student");
  await page.getByLabel("Email").fill("new.student@example.test");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("button", { name: enAuth.register.submit }).click();

  // Register continues to Verify; the email is masked and comes from the sealed context only.
  await page.waitForURL((url) => url.pathname === "/en/verify-email");
  await expect(page.locator("[data-verify-email]")).not.toHaveText("new.student@example.test");
  expect(await sessionCookie(page)).toBeUndefined();

  await enterCode(page, "000000");
  await page.getByRole("button", { name: enAuth.verify.submit }).click();
  await expect(page.getByText(enAuth.errors.invalidCode)).toBeVisible();

  await enterCode(page, "999999");
  await page.getByRole("button", { name: enAuth.verify.submit }).click();
  await expect(page.getByText(enAuth.errors.invalidCode)).toBeVisible();

  // A code with a leading zero is still six digits; the correct code verifies.
  await enterCode(page, "123456");
  await page.getByRole("button", { name: enAuth.verify.submit }).click();
  await expect(page.getByRole("heading", { name: enAuth.verify.success.heading })).toBeVisible();
  // Verification never creates a session.
  expect(await sessionCookie(page)).toBeUndefined();
  expect(await sessionView(page)).toEqual(SIGNED_OUT);

  await page.getByRole("link", { name: enAuth.login.submit }).click();
  await page.waitForURL((url) => url.pathname === "/en/login");
  await signIn(page, "new.student@example.test");
  await page.waitForURL((url) => url.pathname === "/en/dashboard");
  const cookie = await sessionCookie(page);
  expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax", path: "/" });
  expect(await page.evaluate(() => document.cookie)).toBe("");
  expect(await sessionView(page)).toEqual({
    authenticated: true,
    role: "student",
    name: "New Student",
  });

  expectNoSecretsInUrls(urls, ["new.student", "000000", "999999", "123456"]);
});

test("Arabic (RTL): unverified Login → Verify Email → verified → Login", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByLabel(arAuth.login.email).fill("pending@example.test");
  await page.getByLabel(arAuth.login.password, { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: arAuth.login.submit }).click();

  await expect(page.getByText(arAuth.errors.emailNotVerified)).toBeVisible();
  expect(await sessionCookie(page)).toBeUndefined();
  await page.getByRole("link", { name: arAuth.login.verifyEmail }).click();
  await page.waitForURL((url) => url.pathname === "/verify-email");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  // The code boxes stay left to right inside the Arabic page (digit 1 is the leftmost box).
  const boxes = page.locator("[data-auth-code-box]");
  const firstBox = await boxes.first().boundingBox();
  const lastBox = await boxes.last().boundingBox();
  expect(firstBox && lastBox && firstBox.x < lastBox.x).toBe(true);

  await enterCode(page, "123456");
  await page.getByRole("button", { name: arAuth.verify.submit }).click();
  await expect(page.getByRole("heading", { name: arAuth.verify.success.heading })).toBeVisible();
  expect(await sessionCookie(page)).toBeUndefined();

  await page.getByRole("link", { name: arAuth.login.submit }).click();
  await page.waitForURL((url) => url.pathname === "/login");
  await page.getByLabel(arAuth.login.email).fill("pending@example.test");
  await page.getByLabel(arAuth.login.password, { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: arAuth.login.submit }).click();
  await page.waitForURL((url) => url.pathname === "/dashboard");
  expect(await sessionCookie(page)).toBeDefined();
});

test("verification attempt exhaustion → rate-limit message; the correct code no longer helps", async ({
  page,
}) => {
  await signIn(page, "pending@example.test");
  await expect(page.getByText(enAuth.errors.emailNotVerified)).toBeVisible();
  await page.getByRole("link", { name: enAuth.login.verifyEmail }).click();
  await page.waitForURL((url) => url.pathname === "/en/verify-email");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await enterCode(page, "000000");
    await page.getByRole("button", { name: enAuth.verify.submit }).click();
    await expect(page.getByText(enAuth.errors.invalidCode)).toBeVisible();
  }
  await enterCode(page, "123456");
  await page.getByRole("button", { name: enAuth.verify.submit }).click();
  await expect(page.getByText(enAuth.errors.rateLimited)).toBeVisible();
  await expect(page.getByRole("heading", { name: enAuth.verify.success.heading })).toHaveCount(0);
});

test("Resend code (A2): one request, the context email only, neutral result, code kept, context unchanged", async ({
  page,
}) => {
  await signIn(page, "pending@example.test");
  await page.getByRole("link", { name: enAuth.login.verifyEmail }).click();
  await page.waitForURL((url) => url.pathname === "/en/verify-email");
  const contextBefore = (await page.context().cookies()).find((c) => c.name.includes("verify"));
  expect(contextBefore).toBeDefined();

  await page.locator("[data-auth-code-box]").first().click();
  await page.keyboard.type("12");
  const responses: string[] = [];
  page.on("response", async (r) => {
    if (r.url().endsWith("/api/auth/resend-verification")) responses.push(await r.text());
  });
  const resend = page.getByRole("button", { name: enAuth.verify.resend });
  await resend.dblclick();
  await expect(page.locator("[data-verify-resend-result]")).toHaveText(enAuth.verify.resendResult);

  expect((await mockStats()).resend).toBe(1);
  expect(await mockResendEmails()).toEqual(["pending@example.test"]);
  // The browser sees no email, code or backend message.
  expect(responses).toEqual([JSON.stringify({ ok: true })]);
  // The typed digits are kept; the context cookie is identical (not rewritten or extended).
  const typed = await page
    .locator("[data-auth-code-box]")
    .evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value).join(""));
  expect(typed).toBe("12");
  const contextAfter = (await page.context().cookies()).find((c) => c.name === contextBefore?.name);
  expect(contextAfter?.value).toBe(contextBefore?.value);
  expect(contextAfter?.expires).toBe(contextBefore?.expires);

  // The code still verifies afterwards (the flow is unchanged).
  await page.locator("[data-auth-code-box]").nth(1).focus();
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await enterCode(page, "123456");
  await page.getByRole("button", { name: enAuth.verify.submit }).click();
  await expect(page.getByRole("heading", { name: enAuth.verify.success.heading })).toBeVisible();
});

test("Resend code (A2): cooldown and rate limit → the approved rate-limit message; outage → unavailable", async ({
  page,
}) => {
  await signIn(page, "pending@example.test");
  await page.getByRole("link", { name: enAuth.login.verifyEmail }).click();
  await page.waitForURL((url) => url.pathname === "/en/verify-email");
  const resend = page.getByRole("button", { name: enAuth.verify.resend });
  for (const mode of ["cooldown", "limited"] as const) {
    await controlMock({ resend: mode });
    await resend.click();
    await expect(page.getByText(enAuth.errors.rateLimited)).toBeVisible();
    await expect(page.getByText(enAuth.verify.resendResult)).toHaveCount(0);
  }
  await controlMock({ resend: "fail" });
  await resend.click();
  await expect(page.getByText(enAuth.errors.unavailable.verify)).toBeVisible();
});

test("wrong credentials → the error message, no cookie, still on Login", async ({ page }) => {
  await signIn(page, "student@example.test", "Wrong1pass");
  await expect(page.getByText(enAuth.errors.invalidCredentials)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/en/login");
  expect(await sessionCookie(page)).toBeUndefined();
  // An unknown account gets exactly the same message.
  await signIn(page, "nobody@example.test");
  await expect(page.getByText(enAuth.errors.invalidCredentials)).toBeVisible();
});

test("Forgot → Reset (wrong code, rate limit, policy, mismatch) → Login with the new password only", async ({
  page,
}) => {
  const urls = recordUrls(page);
  await page.goto("/en/forgot-password");
  await page.getByLabel("Email").fill("student@example.test");
  await page.getByRole("button", { name: enAuth.forgot.submit }).click();
  await page.waitForURL((url) => url.pathname === "/en/reset-password");
  expect(await sessionCookie(page)).toBeUndefined();

  const newPassword = page.getByLabel(enAuth.reset.password, { exact: true });
  const confirm = page.getByLabel(enAuth.reset.confirm);
  const submit = page.getByRole("button", { name: enAuth.reset.submit });

  // Client validation: mismatch is caught before any request.
  const before = (await mockStats()).reset;
  await enterCode(page, "012345");
  await newPassword.fill("NewPass1a");
  await confirm.fill("NewPass1b");
  await submit.click();
  await expect(page.getByText(enAuth.validation.mismatch)).toBeVisible();
  expect((await mockStats()).reset).toBe(before);
  await confirm.fill("NewPass1a");

  for (const [code, message] of [
    ["000000", enAuth.errors.invalidCode],
    ["111111", enAuth.errors.rateLimited],
    ["222222", enAuth.validation.passwordRules],
  ] as const) {
    await enterCode(page, code);
    await submit.click();
    await expect(page.getByText(message).first()).toBeVisible();
  }

  await enterCode(page, "012345");
  await submit.click();
  await expect(page.getByRole("heading", { name: enAuth.reset.updated.heading })).toBeVisible();
  // Reset never creates a session.
  expect(await sessionCookie(page)).toBeUndefined();
  expect(await sessionView(page)).toEqual(SIGNED_OUT);

  // The old password no longer works; the new one does.
  await signIn(page, "student@example.test", PASSWORD);
  await expect(page.getByText(enAuth.errors.invalidCredentials)).toBeVisible();
  await signIn(page, "student@example.test", "NewPass1a");
  await page.waitForURL((url) => url.pathname === "/en/dashboard");

  expectNoSecretsInUrls(urls, ["student@", "012345", "000000", "111111", "222222"]);
});

test("Forgot with an unknown email looks exactly like a known one in the browser", async ({
  page,
  request,
}) => {
  // The journey: both continue to Reset with the same screen.
  for (const email of ["student@example.test", "unknown@example.test"]) {
    await page.goto("/en/forgot-password");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: enAuth.forgot.submit }).click();
    await page.waitForURL((url) => url.pathname === "/en/reset-password");
    await expect(page.getByRole("heading", { name: enAuth.reset.heading })).toBeVisible();
  }
  // The responses: same status, same body, the same reset cookie attributes (backend 200 vs 404).
  const answers = [];
  for (const email of ["student@example.test", "unknown@example.test"]) {
    const response = await request.post("/api/auth/forgot-password", {
      headers: { Origin: "http://localhost:3201", "Content-Type": "application/json" },
      data: { email },
    });
    const cookie = (response.headers()["set-cookie"] ?? "").replace(/=[^;]*/, "=<sealed>");
    answers.push({ status: response.status(), body: await response.text(), cookie });
  }
  expect(answers[0]).toEqual(answers[1]);
  expect(answers[0]?.cookie).toContain("__Host-munsit_reset=<sealed>");
  expect(answers[0]?.cookie.toLowerCase()).toContain("httponly");
});

test("Forgot rate limit → the banner, no reset context; Reset without a context → back to Forgot", async ({
  page,
}) => {
  await page.goto("/en/forgot-password");
  await page.getByLabel("Email").fill("limited@example.test");
  await page.getByRole("button", { name: enAuth.forgot.submit }).click();
  await expect(page.getByText(enAuth.errors.rateLimited)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/en/forgot-password");
  await page.goto("/en/reset-password");
  await page.waitForURL((url) => url.pathname === "/en/forgot-password");
});

test("protected route → Login with next → back to that route after sign-in", async ({ page }) => {
  await page.goto("/en/lectures");
  await page.waitForURL((url) => url.pathname === "/en/login");
  expect(new URL(page.url()).searchParams.get("next")).toBe("/lectures");
  await page.getByLabel("Email").fill("student@example.test");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => url.pathname === "/en/lectures");
  await expect(accountMenu(page)).toBeVisible();
});

test("guest-only pages send a signed-in user on; an unsafe next is ignored", async ({ page }) => {
  await signIn(page);
  await page.waitForURL((url) => url.pathname === "/en/dashboard");
  for (const [path, expected] of [
    ["/en/login", "/en/dashboard"],
    ["/en/register?next=%2Flectures", "/en/lectures"],
    ["/en/forgot-password?next=%2F%2Fevil.example", "/en/dashboard"],
    ["/login?next=https%3A%2F%2Fevil.example", "/dashboard"],
  ] as const) {
    await page.goto(path);
    await page.waitForURL((url) => url.pathname === expected);
    expect(new URL(page.url()).host).toBe("localhost:3201");
  }
});

test("P09-R1: one Dashboard load makes one session request and one backend /me; logout → a fresh check", async ({
  page,
}) => {
  await signIn(page);
  await expect(page).toHaveURL(/\/en\/dashboard$/);

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    // Let the previous document finish its own session request first, so only the reloaded
    // document's requests are counted (a slow first hydration otherwise lands in the window).
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Fixture Student");
    await page.waitForLoadState("networkidle");
    const sessionRequests: string[] = [];
    let reloaded = false;
    const onNavigated = (frame: { parentFrame(): unknown }) => {
      if (frame.parentFrame() === null) reloaded = true;
    };
    const onRequest = (request: { url(): string }) => {
      if (reloaded && new URL(request.url()).pathname === "/api/auth/session") {
        sessionRequests.push(width + "");
      }
    };
    page.on("framenavigated", onNavigated);
    page.on("request", onRequest);
    const meBefore = (await mockStats()).me;
    await page.reload();
    // The greeting and the User menu both show the name from that single view.
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Fixture Student");
    await page.waitForLoadState("networkidle");
    page.off("request", onRequest);
    page.off("framenavigated", onNavigated);
    expect(sessionRequests, `session requests at ${width}`).toHaveLength(1);
    expect((await mockStats()).me - meBefore, `backend /me at ${width}`).toBe(1);
  }

  await accountMenu(page).filter({ visible: true }).click();
  await expect(page.locator("[data-account-header]").filter({ visible: true })).toContainText(
    "Fixture Student",
  );
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/en\/login/);
  // After logout the next check asks the BFF again and finds no session.
  await expect.poll(() => sessionView(page)).toEqual(SIGNED_OUT);
  await page.goto("/en/dashboard");
  await expect(page).toHaveURL(/\/en\/login\?next=%2Fdashboard$/);
});

test("session refresh on the built app: a due access token is refreshed; a rejected refresh signs out", async ({
  page,
}) => {
  // 61 s tokens are inside the 60 s refresh margin after one second.
  await controlMock({ expiresIn: 61 });
  await signIn(page);
  await page.waitForURL((url) => url.pathname === "/en/dashboard");
  const first = (await sessionCookie(page))?.value;
  await page.waitForTimeout(1500);

  const before = (await mockStats()).refresh;
  await page.goto("/en/lectures");
  await expect(accountMenu(page)).toBeVisible();
  expect((await mockStats()).refresh).toBeGreaterThan(before);
  expect((await sessionCookie(page))?.value).not.toBe(first);

  await controlMock({ refresh: "reject" });
  await page.waitForTimeout(1500);
  await page.goto("/en/dashboard");
  await page.waitForURL((url) => url.pathname === "/en/login");
  expect(await sessionCookie(page)).toBeUndefined();
  expect(await sessionView(page)).toEqual(SIGNED_OUT);
});

test("backend outage fails closed: no login; an expired token is not trusted; recovery after", async ({
  page,
}) => {
  // Login during an outage: the unavailable message, no cookie.
  await controlMock({ down: true });
  await signIn(page);
  await expect(page.getByText(enAuth.errors.unavailable.login)).toBeVisible();
  expect(await sessionCookie(page)).toBeUndefined();

  // Signed in with a 1 s access token; the backend then goes down and the token expires.
  await controlMock({ down: false, expiresIn: 1 });
  await signIn(page);
  await page.waitForURL((url) => url.pathname === "/en/dashboard");
  await controlMock({ down: true });
  await page.waitForTimeout(1500);

  await page.goto("/en/dashboard");
  await page.waitForURL((url) => url.pathname === "/en/login");
  expect(await sessionView(page)).toEqual(SIGNED_OUT);
  // The cookie is kept, so the session can recover once the backend is back.
  expect(await sessionCookie(page)).toBeDefined();

  await controlMock({ down: false, expiresIn: 1800 });
  await page.goto("/en/dashboard");
  await expect(accountMenu(page)).toBeVisible();
});

test("BFF routes on the built app: cross-site, non-JSON and oversized requests are rejected", async ({
  request,
}) => {
  const login = { email: "student@example.test", password: PASSWORD };
  const crossSite = await request.post("/api/auth/login", {
    headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
    data: login,
  });
  expect(crossSite.status()).toBe(403);
  const plain = await request.post("/api/auth/login", {
    headers: { Origin: "http://localhost:3201", "Content-Type": "text/plain" },
    data: JSON.stringify(login),
  });
  expect(plain.status()).toBe(403);
  const oversized = await request.post("/api/auth/login", {
    headers: { Origin: "http://localhost:3201", "Content-Type": "application/json" },
    data: JSON.stringify({ ...login, padding: "x".repeat(5000) }),
  });
  expect(oversized.status()).toBe(400);
  for (const response of [crossSite, plain, oversized]) {
    expect(response.headers()["set-cookie"] ?? "").not.toContain("munsit");
  }
});
