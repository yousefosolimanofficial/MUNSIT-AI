import AxeBuilder from "@axe-core/playwright";

import arCopy from "../../src/i18n/messages/ar/presentationCoach.json" with { type: "json" };
import enCopy from "../../src/i18n/messages/en/presentationCoach.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * Batch 06 — AI Presentation Coach, on the development server with Chromium's fake camera (a
 * generated test pattern; nothing is recorded or uploaded). The production route is checked in
 * tests/e2e-production. Covers: no camera on load, permission, real preview, timer, pause,
 * collapse, focus, End confirmation, report, Practice again, camera release, RTL/LTR, themes and
 * the 1440 / 768 / 390 / 320 layouts (no horizontal overflow).
 */

test.use({
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
  permissions: ["camera"],
});

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
type PageT = import("@playwright/test").Page;
const ready = (page: PageT) => waitForHydration(page, page.locator("main button, main a"));
const overflow = (page: PageT) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Number of live (not ended) video tracks the page still holds. */
const liveTracks = (page: PageT) =>
  page.evaluate(() => {
    const w = window as unknown as { __tracks?: MediaStreamTrack[] };
    return (w.__tracks ?? []).filter((t) => t.readyState === "live").length;
  });
const trackSpy = (page: PageT) =>
  page.addInitScript(() => {
    const w = window as unknown as { __tracks: MediaStreamTrack[] };
    w.__tracks = [];
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => {
      const s = await original(c);
      s.getTracks().forEach((t) => w.__tracks.push(t));
      return s;
    };
  });

test.describe("Presentation Coach demo (fixture route)", () => {
  test("full session: setup → live → end confirmation → report → practice again", async ({
    page,
  }) => {
    await trackSpy(page);
    await page.goto("/dev/fixtures/presentation-coach");
    await ready(page);
    expect(await liveTracks(page)).toBe(0); // the camera is never started on load
    await expect(page.locator("[data-sample-badge]").first()).toBeVisible();
    const axe0 = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe0.violations).toEqual([]);

    await page.locator("[data-pc-start]").click();
    await expect(page.locator("[data-pc-session-start]")).toBeDisabled();
    await page.locator("[data-pc-camera-allow]").click();
    await expect(page.locator("[data-pc-camera-status]")).toHaveAttribute(
      "data-pc-camera-status",
      "active",
    );
    // A genuine local preview: the video plays frames from the fake device.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const v = document.querySelector<HTMLVideoElement>("[data-camera-preview]");
          return !!v && v.readyState >= 2 && v.videoWidth > 0;
        }),
      )
      .toBe(true);
    expect(await liveTracks(page)).toBe(1);
    await expect(page.locator("[data-pc-calibration]")).toContainText(
      arCopy.setup.calibration.demoBadge,
    );
    const axe1 = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe1.violations).toEqual([]);

    await page.locator("[data-pc-title]").fill("مناقشة المشروع");
    await page.locator("[data-pc-session-start]").click();
    await expect(page.locator("[data-pc-screen='live']")).toBeVisible();
    await expect(page.locator("[data-pc-timer]")).not.toContainText("00:00", { timeout: 5000 });

    await page.locator("[data-pc-pause]").click();
    await expect(page.locator("[data-pc-paused-overlay]")).toBeVisible();
    await page.locator("[data-pc-resume]").click();
    await expect(page.locator("[data-pc-paused-overlay]")).toHaveCount(0);

    await page.locator("[data-pc-panel-collapse]").click();
    await expect(page.locator("[data-pc-panel='collapsed']")).toBeVisible();
    await page.locator("[data-pc-panel-expand]").click();
    await page.locator("[data-pc-more]").click();
    await expect(page.locator("[data-pc-secondary] [data-metric]")).toHaveCount(3);
    await page.locator("[data-pc-focus-toggle]").click();
    await expect(page.locator("[data-pc-focus='on']")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-pc-focus='off']")).toBeVisible();
    const axe2 = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe2.violations).toEqual([]);

    // Ending never bypasses the confirmation.
    await page.locator("[data-pc-end]").click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await expect(page.locator("[data-pc-screen='report']")).toHaveCount(0);
    await page.locator("[data-pc-end-continue]").click();
    await expect(page.locator("[data-pc-screen='live']")).toBeVisible();
    expect(await liveTracks(page)).toBe(1);

    await page.locator("[data-pc-end]").click();
    await page.locator("[data-pc-end-confirm]").click();
    await expect(page.locator("[data-pc-screen='report']")).toBeVisible();
    expect(await liveTracks(page)).toBe(0); // every track released
    await expect(page.locator("[data-pc-duration-value]")).not.toHaveText("00:00");
    const axe3 = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe3.violations).toEqual([]);

    await page.locator("[data-pc-again]").click();
    await expect(page.locator("[data-pc-screen='setup']")).toBeVisible();
    expect(await liveTracks(page)).toBe(0);
  });

  test("leaving the page releases the camera", async ({ page }) => {
    await trackSpy(page);
    await page.goto("/dev/fixtures/presentation-coach");
    await ready(page);
    await page.locator("[data-pc-start]").click();
    await page.locator("[data-pc-camera-allow]").click();
    await expect(page.locator("[data-pc-camera-status='active']")).toBeVisible();
    await page.locator("[data-pc-back]").click();
    await expect(page.locator("[data-pc-screen='overview']")).toBeVisible();
    expect(await liveTracks(page)).toBe(0);
  });
});

test.describe("Presentation Coach production route", () => {
  test("is honest: unavailable indicators, no sample data, camera only after allow", async ({
    page,
  }) => {
    await trackSpy(page);
    await page.goto("/presentation-coach");
    await ready(page);
    await expect(page.locator("h1")).toHaveText(arCopy.pageTitle);
    await expect(page.locator("[data-sample-badge]")).toHaveCount(0);
    expect(await liveTracks(page)).toBe(0);
    await page.locator("[data-pc-start]").click();
    await page.locator("[data-pc-camera-allow]").click();
    await expect(page.locator("[data-pc-camera-status='active']")).toBeVisible();
    await expect(page.locator("[data-pc-calibration='unavailable']")).toBeVisible();
    await page.locator("[data-pc-session-start]").click();
    const states = await page
      .locator("[data-metric-state]")
      .evaluateAll((els) => els.map((e) => e.getAttribute("data-metric-state")));
    expect(states.length).toBeGreaterThan(0);
    expect(states.every((s) => s === "unavailable")).toBe(true);
    await expect(page.locator("[data-pc-engine-note]")).toBeVisible();
    await page.locator("[data-pc-end]").click();
    await page.locator("[data-pc-end-confirm]").click();
    await expect(
      page.locator("[data-pc-timeline='unavailable'], [data-pc-insufficient]").first(),
    ).toBeVisible();
    expect(await liveTracks(page)).toBe(0);
  });

  test("English LTR loads with the English copy", async ({ page }) => {
    await page.goto("/en/presentation-coach");
    await ready(page);
    await expect(page.locator("h1")).toHaveText(enCopy.pageTitle);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("navigation: the item is in the sidebar and the route is current", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/presentation-coach");
    await ready(page);
    const link = page.getByRole("link", { name: "مدرب العروض التقديمية" }).first();
    await expect(link).toHaveAttribute("aria-current", "page");
  });
});

for (const [name, width, height] of [
  ["1440", 1440, 900],
  ["768", 768, 1024],
  ["390", 390, 844],
  ["320", 320, 640],
] as const) {
  for (const locale of ["", "/en"]) {
    for (const scheme of ["dark", "light"] as const) {
      test(`layout ${name}px ${locale === "" ? "RTL" : "LTR"} ${scheme}: no horizontal overflow, live screen`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.setViewportSize({ width, height });
        await page.goto(`${locale}/dev/fixtures/presentation-coach`);
        await ready(page);
        expect(await overflow(page), "overview").toBeLessThanOrEqual(0);
        await page.locator("[data-pc-start]").click();
        await page.locator("[data-pc-camera-allow]").click();
        await expect(page.locator("[data-pc-camera-status='active']")).toBeVisible();
        expect(await overflow(page), "setup").toBeLessThanOrEqual(0);
        await page.locator("[data-pc-session-start]").click();
        await expect(page.locator("[data-pc-screen='live']")).toBeVisible();
        expect(await overflow(page), "live").toBeLessThanOrEqual(0);
        await page.locator("[data-pc-end]").click();
        await page.locator("[data-pc-end-confirm]").click();
        await expect(page.locator("[data-pc-screen='report']")).toBeVisible();
        expect(await overflow(page), "report").toBeLessThanOrEqual(0);
      });
    }
  }
}
