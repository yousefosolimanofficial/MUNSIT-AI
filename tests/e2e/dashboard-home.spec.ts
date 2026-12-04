import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import arDashboard from "../../src/i18n/messages/ar/dashboard.json" with { type: "json" };
import enDashboard from "../../src/i18n/messages/en/dashboard.json" with { type: "json" };
import arNav from "../../src/i18n/messages/ar/nav.json" with { type: "json" };
import enNav from "../../src/i18n/messages/en/nav.json" with { type: "json" };
import { expect, test } from "./test";

/*
 * Dashboard D1: Home Foundation and First-Time UI (owner approval 2026-12-04; design-values §18).
 *
 * - `/dashboard` has no data source: the `unavailable` state (approved static UI). It never shows
 *   the First-Time state, statistics or lecture data, and makes no API request (the development
 *   BFF is not configured in E2E, so the greeting has no name).
 * - The First-Time and named-greeting looks are presentation fixtures on
 *   `/dev/fixtures/dashboard` (not a route in production).
 * - The shell (Sidebar, Rail, Top Bars, bottom navigation) is the Phase 05 shell, unchanged.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FIXTURE = "/dev/fixtures/dashboard";
const LOCALES = [
  { prefix: "", dir: "rtl", copy: arDashboard, nav: arNav },
  { prefix: "/en", dir: "ltr", copy: enDashboard, nav: enNav },
] as const;

async function open(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 900 });
  const response = await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  return response;
}

function trackApiRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) urls.push(request.url());
  });
  return urls;
}

async function noHorizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
}

async function rect(page: Page, selector: string) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    w: Math.round(box.width),
    h: Math.round(box.height),
  };
}

for (const { prefix, dir, copy, nav } of LOCALES) {
  test.describe(`Dashboard route (${dir})`, () => {
    test("unavailable state: hero row only, no first-time, no data, no API request", async ({
      page,
    }) => {
      const api = trackApiRequests(page);
      const response = await open(page, `${prefix}/dashboard`, 1440);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page).toHaveTitle(new RegExp(`^${nav.destinations.dashboard}`));
      await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
      const home = page.locator("[data-dashboard-home]");
      await expect(home).toHaveAttribute("data-dashboard-home", "unavailable");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.hero.greetingNoName);
      await expect(page.getByText(copy.hero.subtitle)).toBeVisible();
      await expect(page.getByText(copy.motivation.text)).toBeVisible();
      await expect(page.locator("[data-dashboard-first-time]")).toHaveCount(0);
      await expect(page.getByText(copy.firstTime.title)).toHaveCount(0);
      await page.waitForTimeout(300);
      expect(api).toEqual([]);
    });

    test("Upload is unavailable: aria-disabled, no navigation, no dialog", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      const upload = page.locator("[data-dashboard-upload]");
      await expect(upload).toHaveAttribute("aria-disabled", "true");
      await expect(upload).toHaveAccessibleName(new RegExp(copy.quickActions.upload.title));
      const before = page.url();
      // aria-disabled: Playwright's actionability check treats it as disabled, so force the click.
      await upload.click({ force: true });
      await upload.press("Enter");
      expect(page.url()).toBe(before);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("the home destination stays active (shell unchanged)", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator("nav a[aria-current='page']:visible")).toHaveText(
        nav.destinations.dashboard,
      );
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}px: no horizontal overflow, hero row inside main`, async ({ page }) => {
        await open(page, `${prefix}/dashboard`, width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const main = await rect(page, "main");
        const hero = await rect(page, "[data-dashboard-hero]");
        expect(hero.x).toBeGreaterThanOrEqual(main.x);
        expect(hero.x + hero.w).toBeLessThanOrEqual(main.x + main.w);
      });
    }

    test("axe (WCAG 2.2 AA): route at 1440 and 390", async ({ page }) => {
      for (const width of [1440, 390]) {
        await open(page, `${prefix}/dashboard`, width);
        const results = await new AxeBuilder({ page })
          .withTags(WCAG_TAGS)
          .exclude("nextjs-portal")
          .analyze();
        expect(results.violations.map((v) => ({ id: v.id, target: v.nodes[0]?.target }))).toEqual(
          [],
        );
      }
    });
  });

  test.describe(`Dashboard geometry (${dir}, Figma 2211:74 / 2224:372 / 2238:741)`, () => {
    test("Desktop 1440: hero 840 × 224 at the inline start, Quick Actions 300 at the end", async ({
      page,
    }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      const hero = await rect(page, "[data-dashboard-hero]");
      const actions = await rect(page, "[data-dashboard-quick-actions]");
      const upload = await rect(page, "[data-dashboard-upload]");
      const motivation = await rect(page, "[data-dashboard-motivation]");
      expect(hero.w).toBe(840);
      expect(actions.w).toBe(300);
      expect(hero.h).toBe(actions.h);
      if (dir === "rtl") {
        // Figma (Arabic) heights. The PROPOSED English motivation line wraps to three lines.
        expect(hero.h).toBe(224);
        expect(upload.h).toBe(102);
        expect(motivation.h).toBe(102);
      }
      expect(motivation.y - (upload.y + upload.h)).toBe(20);
      // RTL: the hero is on the right; LTR: on the left.
      if (dir === "rtl") expect(hero.x).toBeGreaterThan(actions.x);
      else expect(hero.x).toBeLessThan(actions.x);
      expect(Math.abs(hero.y - actions.y)).toBeLessThanOrEqual(1);
    });

    test("Tablet 768: hero 648 × 208, then two equal cards in one row", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 768);
      const hero = await rect(page, "[data-dashboard-hero]");
      const upload = await rect(page, "[data-dashboard-upload]");
      const motivation = await rect(page, "[data-dashboard-motivation]");
      expect(hero.w).toBe(648);
      expect(hero.h).toBe(208);
      expect(upload.y - (hero.y + hero.h)).toBe(20);
      expect(upload.y).toBe(motivation.y);
      // Figma 2224:419: Upload at the inline end (left in RTL, right in LTR).
      if (dir === "rtl") expect(upload.x).toBeLessThan(motivation.x);
      else expect(upload.x).toBeGreaterThan(motivation.x);
      // Figma draws 315 / 313 (the bordered card is 2 px narrower): equal flex shares.
      expect(Math.abs(upload.w - motivation.w)).toBeLessThanOrEqual(2);
      expect(upload.h).toBe(motivation.h);
      // Figma (Arabic) height; the PROPOSED English motivation line wraps to three lines.
      if (dir === "rtl") expect(upload.h).toBe(102);
    });

    test("Mobile 390: hero 350 × 128, Upload 84, Motivation 100, stacked with gap 20", async ({
      page,
    }) => {
      await open(page, `${prefix}/dashboard`, 390);
      const hero = await rect(page, "[data-dashboard-hero]");
      const upload = await rect(page, "[data-dashboard-upload]");
      const motivation = await rect(page, "[data-dashboard-motivation]");
      const visual = await rect(page, "[data-dashboard-hero-visual]");
      expect(hero.w).toBe(350);
      expect(hero.h).toBe(128);
      expect(visual.w).toBe(116);
      expect(upload.w).toBe(350);
      expect(upload.h).toBe(84);
      expect(motivation.h).toBe(100);
      expect(upload.y - (hero.y + hero.h)).toBe(20);
      expect(motivation.y - (upload.y + upload.h)).toBe(20);
    });
  });

  test.describe(`Dashboard fixtures (${dir})`, () => {
    test("first-time: full-width hero with the First-Time subtitle and the empty state", async ({
      page,
    }) => {
      await open(page, `${prefix}${FIXTURE}?state=first-time`, 1440);
      await expect(page.locator("[data-dashboard-home]")).toHaveAttribute(
        "data-dashboard-home",
        "first-time",
      );
      await expect(page.getByText(copy.hero.subtitleFirstTime)).toBeVisible();
      await expect(page.locator("[data-dashboard-quick-actions]")).toHaveCount(0);
      const empty = page.locator("[data-dashboard-first-time]");
      await expect(empty.getByRole("heading", { level: 2 })).toHaveText(copy.firstTime.title);
      for (const name of [copy.firstTime.addFirst, copy.firstTime.record]) {
        await expect(empty.getByRole("button", { name })).toHaveAttribute("aria-disabled", "true");
      }
      const hero = await rect(page, "[data-dashboard-hero]");
      const box = await rect(page, "[data-dashboard-first-time] > div");
      expect(hero.w).toBe(1160);
      expect(box.w).toBe(1160);
    });

    test("first-time Mobile 390: Title M, actions stacked at full width", async ({ page }) => {
      await open(page, `${prefix}${FIXTURE}?state=first-time`, 390);
      const empty = page.locator("[data-dashboard-first-time]");
      const title = empty.getByRole("heading", { level: 2 });
      expect(await title.evaluate((el) => getComputedStyle(el).fontSize)).toBe("20px");
      const add = await rect(page, "[data-dashboard-first-upload]");
      const record = await rect(page, "[data-dashboard-first-record]");
      expect(add.w).toBe(308);
      expect(record.w).toBe(308);
      expect(record.y - (add.y + add.h)).toBe(12);
      expect(await noHorizontalOverflow(page)).toBe(true);
    });

    test("sample name (labelled fixture): the named greeting", async ({ page }) => {
      await open(page, `${prefix}${FIXTURE}?name=sample`, 1440);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        copy.hero.greeting.replace("{name}", dir === "rtl" ? "أحمد" : "Ahmed"),
      );
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}px first-time: no horizontal overflow`, async ({ page }) => {
        await open(page, `${prefix}${FIXTURE}?state=first-time`, width);
        expect(await noHorizontalOverflow(page)).toBe(true);
      });
    }

    test("axe (WCAG 2.2 AA): first-time at 1440 and 390", async ({ page }) => {
      for (const width of [1440, 390]) {
        await open(page, `${prefix}${FIXTURE}?state=first-time`, width);
        const results = await new AxeBuilder({ page })
          .withTags(WCAG_TAGS)
          .exclude("nextjs-portal")
          .exclude("[data-dashboard-fixture-banner]")
          .analyze();
        expect(results.violations.map((v) => ({ id: v.id, target: v.nodes[0]?.target }))).toEqual(
          [],
        );
      }
    });
  });
}
