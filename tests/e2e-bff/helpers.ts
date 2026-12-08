import type { Page } from "@playwright/test";

import { expect } from "../e2e/test";

/*
 * Shared helpers for the built-app BFF suite (playwright.bff.config.ts). The mock backend is
 * `tests/e2e-bff/mock-backend.mjs`; its `/__*` endpoints are test controls, not contract routes.
 */

export const MOCK = "http://127.0.0.1:9320";
export const SESSION = "__Host-munsit_session";
export const PASSWORD = "Fixture1a";

/** Restores the mock fixtures and defaults (every test starts from the same state). */
export async function resetMock() {
  expect((await fetch(`${MOCK}/__reset`, { method: "POST" })).status).toBe(200);
}

export async function controlMock(control: {
  down?: boolean;
  expiresIn?: number;
  refresh?: "accept" | "reject";
  resend?: "accept" | "cooldown" | "limited" | "fail";
}) {
  const response = await fetch(`${MOCK}/__control`, {
    method: "POST",
    body: JSON.stringify(control),
  });
  expect(response.status).toBe(200);
}

export interface MockStats {
  readonly login: number;
  readonly me: number;
  readonly refresh: number;
  readonly logout: number;
  readonly register: number;
  readonly verify: number;
  readonly resend: number;
  readonly forgot: number;
  readonly reset: number;
}

export async function mockStats(): Promise<MockStats> {
  return (await (await fetch(`${MOCK}/__stats`)).json()) as MockStats;
}

/** Emails the mock received on resend-verification (test control, never a contract route). */
export async function mockResendEmails(): Promise<string[]> {
  return (await (await fetch(`${MOCK}/__resend-emails`)).json()) as string[];
}

export const accountMenu = (page: Page) => page.getByRole("button", { name: "Account menu" });

export async function sessionCookie(page: Page) {
  return (await page.context().cookies()).find((c) => c.name === SESSION && c.value !== "");
}

export async function signIn(page: Page, email = "student@example.test", password = PASSWORD) {
  await page.goto("/en/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** The browser's session view; never a token. */
export function sessionView(page: Page) {
  return page.evaluate(async () => {
    const response = await fetch("/api/auth/session", { cache: "no-store" });
    return (await response.json()) as unknown;
  });
}

export const SIGNED_OUT = { authenticated: false, role: null, name: null };

/** Types a six-digit code into the shared code boxes, clearing any previous code first. */
export async function enterCode(page: Page, code: string) {
  const boxes = page.locator("[data-auth-code-box]");
  const last = boxes.last();
  if ((await last.inputValue()) !== "") {
    await last.focus();
    for (let i = 0; i < 6; i += 1) await page.keyboard.press("Backspace");
  }
  await boxes.first().focus();
  await page.keyboard.type(code);
  await expect(last).toHaveValue(code.slice(-1));
}

/** Records every request URL the page makes, to prove no code, token or email is ever in one. */
export function recordUrls(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  return urls;
}

/**
 * No URL carries a given secret (an email, a code) anywhere, and no query string names an OTP, a
 * token or a password. (Route paths such as `/forgot-password` are not secrets.)
 */
export function expectNoSecretsInUrls(urls: readonly string[], secrets: readonly string[]) {
  for (const raw of urls) {
    const url = new URL(raw);
    const decoded = decodeURIComponent(raw).toLowerCase();
    for (const secret of secrets) {
      expect(decoded, `URL carries "${secret}"`).not.toContain(secret.toLowerCase());
    }
    const query = decodeURIComponent(url.search + url.hash).toLowerCase();
    for (const name of ["otp", "code", "token", "password", "email"]) {
      expect(query, `query string names "${name}"`).not.toContain(name);
    }
  }
}
