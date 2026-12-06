import { expect, test } from "../e2e/test";
import type { Page, Response } from "@playwright/test";

import { resetMock } from "./helpers";

/*
 * Phase 21 A4 security regression (owner requirement 2026-12-06), on the BUILT app with the
 * development BFF enabled (playwright.bff.config.ts) and the mock backend.
 *
 * The defect: a built app served signed-in protected pages with `s-maxage=31536000`, and Back
 * after logout showed the Dashboard again without passing the proxy guard.
 *
 * Two separate mechanisms can show a page again without a server round trip, and each is
 * checked on its own:
 * - the HTTP cache: the response headers must forbid storing (`private, no-store`), and the Back
 *   navigation must reach the server (the guard answers 307 to Login);
 * - the back/forward cache (bfcache): `no-store` does not guarantee eviction in every browser, so
 *   the test records `pageshow` events and fails if the Dashboard was ever restored from it.
 */

test.beforeEach(resetMock);

const SESSION = "__Host-munsit_session";
const DASHBOARD = "/en/dashboard";
const LECTURES = "/en/lectures";

/** Records every `pageshow` (path and `persisted`) in sessionStorage, across documents. */
async function recordPageShows(page: Page) {
  await page.addInitScript(() => {
    window.addEventListener("pageshow", (event) => {
      const key = "a4-pageshows";
      const list = JSON.parse(sessionStorage.getItem(key) ?? "[]") as unknown[];
      list.push({ path: location.pathname, persisted: event.persisted });
      sessionStorage.setItem(key, JSON.stringify(list));
    });
  });
}

const pageShows = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(sessionStorage.getItem("a4-pageshows") ?? "[]") as {
        path: string;
        persisted: boolean;
      }[],
  );

const accountMenu = (page: Page) => page.getByRole("button", { name: "Account menu" });

async function signIn(page: Page) {
  await page.goto("/en/login");
  await page.getByLabel("Email").fill("student@example.test");
  await page.getByLabel("Password", { exact: true }).fill("Fixture1a");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => url.pathname === DASHBOARD);
}

async function expectSignedOut(page: Page) {
  const cookie = (await page.context().cookies()).find((c) => c.name === SESSION);
  expect(cookie, "no session cookie remains").toBeUndefined();
  const view = await page.evaluate(async () => {
    const response = await fetch("/api/auth/session", { cache: "no-store" });
    return { body: (await response.json()) as unknown, jsCookie: document.cookie };
  });
  expect(view.body).toEqual({ authenticated: false, role: null, name: null });
  expect(view.jsCookie).not.toContain("munsit");
}

const isPrivateNoStore = (response: Pick<Response, "headers"> | null) => {
  const value = response?.headers()["cache-control"] ?? "";
  return /\bprivate\b/.test(value) && /\bno-store\b/.test(value);
};

test("signed-in protected pages are private and never stored; public pages are unchanged", async ({
  page,
  request,
}) => {
  await signIn(page);
  const dashboard = await page.goto(DASHBOARD);
  expect(dashboard?.status()).toBe(200);
  expect(isPrivateNoStore(dashboard), dashboard?.headers()["cache-control"]).toBe(true);
  await expect(accountMenu(page)).toBeVisible();

  // Guest-only pages depend on the session too.
  const login = await request.get("/en/login", { maxRedirects: 0 });
  expect(isPrivateNoStore(login)).toBe(true);
  // The Landing does not depend on the session and keeps Next's caching.
  const landing = await request.get("/en", { maxRedirects: 0 });
  expect(landing.headers()["cache-control"] ?? "").not.toContain("no-store");
});

test("Logout → Back never shows the Dashboard; the guard sends the user to Login", async ({
  page,
}) => {
  await recordPageShows(page);
  await signIn(page);
  await page.goto(DASHBOARD);
  await expect(accountMenu(page)).toBeVisible();
  // A second protected page, so the Dashboard is the history entry that Back returns to.
  await page.goto(LECTURES);
  await expect(accountMenu(page)).toBeVisible();

  // Sign out through the real User menu (POST /api/auth/logout, then a full reload to Login).
  await accountMenu(page).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await page.waitForURL((url) => url.pathname === "/en/login");
  await expectSignedOut(page);

  // Back to the Dashboard entry. The request must reach the server, where the guard redirects.
  const guarded = page.waitForResponse(
    (r) => new URL(r.url()).pathname === DASHBOARD && r.status() === 307,
  );
  await page.goBack();
  await guarded;
  await page.waitForURL((url) => url.pathname === "/en/login");
  expect(new URL(page.url()).searchParams.get("next")).toBe("/dashboard");
  await expect(accountMenu(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

  // bfcache: the Dashboard was never restored from memory.
  const restored = (await pageShows(page)).filter((e) => e.persisted);
  expect(restored, "pages restored from the back/forward cache").toEqual([]);

  // Reload, then open the protected URL directly: still Login, still signed out.
  await page.reload();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await page.goto(DASHBOARD);
  await page.waitForURL((url) => url.pathname === "/en/login");
  expect(new URL(page.url()).searchParams.get("next")).toBe("/dashboard");
  await expect(accountMenu(page)).toHaveCount(0);
  await expectSignedOut(page);
});

/*
 * Safeguard for browsers that keep `no-store` pages in the bfcache anyway (Safari has done so).
 * A protected page restored from memory must reload, so the request passes the guard again. A
 * real restore cannot be forced here (Chromium and Firefox evict the page, as the test above
 * shows), so the restore is simulated with the same event the browser fires: `pageshow` with
 * `persisted: true`.
 */
test("a protected page restored from the bfcache reloads and re-checks the session", async ({
  page,
}) => {
  await signIn(page);
  await page.goto(DASHBOARD);
  await expect(accountMenu(page)).toBeVisible();

  // The session ends elsewhere (another tab signs out); this page is still on screen.
  const loggedOut = await page.evaluate(async () => {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    return response.status;
  });
  expect(loggedOut).toBe(200);
  await expect(accountMenu(page)).toBeVisible();

  const guarded = page.waitForResponse(
    (r) => new URL(r.url()).pathname === DASHBOARD && r.status() === 307,
  );
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await guarded;
  await page.waitForURL((url) => url.pathname === "/en/login");
  expect(new URL(page.url()).searchParams.get("next")).toBe("/dashboard");
  await expect(accountMenu(page)).toHaveCount(0);
  await expectSignedOut(page);
});

test("a normal page show (not restored) does not reload a protected page", async ({ page }) => {
  await signIn(page);
  await page.goto(DASHBOARD);
  await expect(accountMenu(page)).toBeVisible();
  // A marker on the window survives anything except a real reload of the document.
  await page.evaluate(() => {
    (window as unknown as { a4Marker: number }).a4Marker = 1;
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false }));
  });
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { a4Marker?: number }).a4Marker)).toBe(1);
  expect(new URL(page.url()).pathname).toBe(DASHBOARD);
});
