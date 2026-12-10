import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import arNav from "../../src/i18n/messages/ar/nav.json" with { type: "json" };
import enNav from "../../src/i18n/messages/en/nav.json" with { type: "json" };
import arShell from "../../src/i18n/messages/ar/shell.json" with { type: "json" };
import enShell from "../../src/i18n/messages/en/shell.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * Theme system (ADR-007): Light, Dark, System (default), stored in localStorage "munsit-theme".
 * Landing and Authentication stay Dark-only. The no-flash check reads `data-theme` before any
 * client script runs (DOMContentLoaded of the server HTML plus the inline head script).
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const KEY = "munsit-theme";
const LOCALES = [
  { prefix: "", dir: "rtl", nav: arNav, shell: arShell },
  { prefix: "/en", dir: "ltr", nav: enNav, shell: enShell },
] as const;

const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const pageBg = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

async function open(page: Page, path: string, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(path);
  await waitForHydration(page, page.locator("body"));
}

async function store(page: Page, value: string) {
  await page.addInitScript(([k, v]) => window.localStorage.setItem(k!, v!), [KEY, value]);
}

for (const { prefix, dir, nav, shell } of LOCALES) {
  const dashboard = `${prefix}/dashboard`;

  test.describe(`theme (${dir})`, () => {
    test("System follows the OS, including live changes, before first paint", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(dashboard, { waitUntil: "commit" });
      await page.waitForLoadState("domcontentloaded");
      expect(await theme(page)).toBe("light");
      await waitForHydration(page, page.locator("body"));
      expect(await pageBg(page)).toBe("rgb(243, 245, 249)");

      await page.emulateMedia({ colorScheme: "dark" });
      await expect.poll(() => theme(page)).toBe("dark");
      await page.emulateMedia({ colorScheme: "light" });
      await expect.poll(() => theme(page)).toBe("light");
    });

    test("manual choice overrides the OS and persists across reload", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await open(page, dashboard);
      await page.getByRole("button", { name: shell.appearance }).click();
      const light = page.getByRole("menuitemradio", { name: shell.theme.light });
      await light.click();
      expect(await theme(page)).toBe("light");
      expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe("light");

      await page.reload();
      expect(await theme(page)).toBe("light");
      await page.emulateMedia({ colorScheme: "light" });
      await page.getByRole("button", { name: shell.appearance }).click();
      await page.getByRole("menuitemradio", { name: shell.theme.dark }).click();
      expect(await theme(page)).toBe("dark");
    });

    test("an invalid stored value falls back to System", async ({ page }) => {
      await store(page, "sepia");
      await page.emulateMedia({ colorScheme: "light" });
      await open(page, dashboard);
      expect(await theme(page)).toBe("light");
      await page.getByRole("button", { name: shell.appearance }).click();
      await expect(page.getByRole("menuitemradio", { name: shell.theme.system })).toHaveAttribute(
        "aria-checked",
        "true",
      );
    });

    test("keyboard: the desktop menu is operable with Enter and arrows", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await open(page, dashboard);
      await page.getByRole("button", { name: shell.appearance }).focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menuitemradio").first()).toBeFocused();
      await page.keyboard.press("Enter");
      expect(await theme(page)).toBe("light");
    });

    test("mobile More sheet selector: radio group with arrow keys", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await open(page, dashboard, 390);
      await page.getByRole("button", { name: nav.more }).click();
      const group = page.getByRole("radiogroup", { name: shell.appearance });
      await expect(group).toBeVisible();
      const system = group.getByRole("radio", { name: shell.theme.system });
      await expect(system).toHaveAttribute("aria-checked", "true");
      await group.getByRole("radio", { name: shell.theme.light }).click();
      expect(await theme(page)).toBe("light");
      await page.keyboard.press("End");
      await expect(system).toBeFocused();
      await expect(system).toHaveAttribute("aria-checked", "true");
      expect(await theme(page)).toBe("dark");
      expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe("system");
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`Light at ${width}: no overflow, no WCAG A/AA violations`, async ({ page }) => {
        await store(page, "light");
        await open(page, dashboard, width);
        expect(await theme(page)).toBe("light");
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
        ).toBe(true);
        const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(results.violations).toEqual([]);
      });
    }

    test("Dark: no WCAG A/AA violations", async ({ page }) => {
      await store(page, "dark");
      await open(page, dashboard);
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(results.violations).toEqual([]);
    });

    for (const path of [prefix || "/", `${prefix}/login`, `${prefix}/register`]) {
      test(`${path} stays Dark-only with Light chosen`, async ({ page }) => {
        await store(page, "light");
        await page.emulateMedia({ colorScheme: "light" });
        await page.goto(path, { waitUntil: "domcontentloaded" });
        expect(await theme(page)).toBe("dark");
        await waitForHydration(page, page.locator("body"));
        expect(await theme(page)).toBe("dark");
      });
    }
  });
}

/*
 * Lecture Library (dev fixture, ADR-007 Decision 4): every state in Light and Dark, the four
 * widths, axe clean, no overflow. The grid thumbnail and its overlays (status badge, more) are a
 * brand-dark surface and keep the Dark tokens in Light.
 */
test.describe("theme: Lecture Library", () => {
  const FIXTURE = "/dev/fixtures/lectures";

  for (const value of ["light", "dark"] as const) {
    for (const state of ["default", "loading", "empty", "error", "partial"]) {
      test(`${value} · state ${state}: axe clean`, async ({ page }) => {
        await store(page, value);
        await open(page, `${FIXTURE}?state=${state}`);
        expect(await theme(page)).toBe(value);
        const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(results.violations).toEqual([]);
      });
    }

    for (const [prefix, width] of [
      ["", 1440],
      ["/en", 768],
      ["", 390],
      ["/en", 320],
    ] as const) {
      test(`${value} · ${prefix || "/ar"} ${width}: no overflow`, async ({ page }) => {
        await store(page, value);
        await open(page, `${prefix}${FIXTURE}`, width);
        await expect(page.locator("[data-lecture-card]").first()).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
        ).toBe(true);
      });
    }
  }

  test("Light: grid thumbnail overlays keep the Dark tokens; list view and filters axe clean", async ({
    page,
  }) => {
    await store(page, "light");
    await open(page, FIXTURE);
    const badge = page.locator("[data-lecture-card=grid] [data-lecture-status]").first();
    expect(
      await badge.evaluate((el) => el.closest("[data-theme]")?.getAttribute("data-theme")),
    ).toBe("dark");
    await page.getByRole("radio", { name: "عرض قائمة" }).click();
    await expect(page.locator("[data-lecture-card=list]").first()).toBeVisible();
    await page.getByRole("button", { name: /^الحالة/ }).click();
    await expect(page.getByRole("menuitemradio").first()).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("Light: mobile Filter Sheet axe clean", async ({ page }) => {
    await store(page, "light");
    await open(page, FIXTURE, 390);
    await page.getByRole("button", { name: "تصفية المحاضرات" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });
});
