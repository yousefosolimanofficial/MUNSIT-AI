import { randomBytes } from "node:crypto";

import { defineConfig, devices } from "@playwright/test";

/*
 * Built-app BFF security suite (Phase 21 A4, owner requirement 2026-12-06).
 *
 * The protected-page caching issue only showed on a built app: `next dev` always sends
 * `Cache-Control: no-store` and hides it. This suite therefore runs against `next build` +
 * `next start` with the development BFF enabled (`NEXT_PUBLIC_APP_ENV=development`,
 * `MUNSIT_AUTH_BFF=enabled`), as a development deployment would run it. The backend is the
 * deterministic mock in `tests/e2e-bff/mock-backend.mjs`, never a live backend.
 *
 * - Its own test folder, port, report and output folders; never reuses a running server.
 * - The session secret is random for each run and never stored or printed.
 * - Production is unaffected: `test:e2e:prod` still proves every BFF route answers 404.
 *
 * Run: `corepack pnpm test:e2e:bff`. The build overwrites `.next` (as `pnpm build` does).
 */

const PORT = 3201;
const MOCK_PORT = 9320;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e-bff",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  failOnFlakyTests: !!process.env.CI,
  outputDir: "test-results-bff",
  reporter: process.env.CI
    ? [["list"], ["github"], ["html", { open: "never", outputFolder: "playwright-report-bff" }]]
    : "list",
  use: { baseURL, trace: "on-first-retry", colorScheme: "dark" },
  // No WebKit project: Playwright's WebKit does not send the `__Host-`/`Secure` session cookie
  // over plain-HTTP localhost, so no session can be tested there, and `next start` has no HTTPS.
  // Safari's bfcache is covered by the `pageshow` safeguard and its simulated-restore test.
  projects: [
    { name: "bff-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "bff-firefox", use: { ...devices["Desktop Firefox"] } },
  ],
  webServer: [
    {
      command: "node tests/e2e-bff/mock-backend.mjs",
      url: `http://127.0.0.1:${MOCK_PORT}/health`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: { MOCK_BACKEND_PORT: String(MOCK_PORT) },
    },
    {
      command: `next build && next start --port ${PORT}`,
      url: `${baseURL}/login`,
      reuseExistingServer: false,
      timeout: 300_000,
      env: {
        NEXT_PUBLIC_APP_ENV: "development",
        NEXT_TELEMETRY_DISABLED: "1",
        MUNSIT_AUTH_BFF: "enabled",
        MUNSIT_PUBLIC_ORIGIN: baseURL,
        MUNSIT_API_BASE_URL: `http://127.0.0.1:${MOCK_PORT}`,
        MUNSIT_SESSION_SECRET: randomBytes(48).toString("hex"),
      },
    },
  ],
});
