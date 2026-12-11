import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";

import { expect, test, waitForHydration } from "./test";

/*
 * Batch 01 (Phase 11 Lecture Details, Phase 14 My Summaries, Phase 16 My Notes).
 * Figma pages 05 / 08 / 10. Production routes show the honest unavailable notice; the dev fixture
 * routes show labelled Figma samples. RTL and LTR, 1440 / 768 / 390 and a 320 overflow check.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const PAGES = [
  {
    name: "Lecture Details",
    route: "/lectures/fx-03",
    fixture: "/dev/fixtures/lecture-details",
    root: "[data-lecture-detail]",
    item: "[data-lecture-workspace]",
    unavailable: {
      ar: "تفاصيل المحاضرة غير متاحة حاليًا.",
      en: "Lecture details are not available yet.",
    },
  },
  {
    name: "My Summaries",
    route: "/summaries",
    fixture: "/dev/fixtures/summaries",
    root: "[data-summaries-page]",
    item: "[data-summary-card]",
    unavailable: { ar: "الملخصات غير متاحة حاليًا.", en: "Summaries are not available yet." },
  },
  {
    name: "My Notes",
    route: "/notes",
    fixture: "/dev/fixtures/notes",
    root: "[data-notes-page]",
    item: "[data-note-card]",
    unavailable: { ar: "الملاحظات غير متاحة حاليًا.", en: "Notes are not available yet." },
  },
] as const;

const LOCALES = [
  { prefix: "", dir: "rtl", key: "ar" },
  { prefix: "/en", dir: "ltr", key: "en" },
] as const;

async function open(page: Page, path: string, root: string, width: number): Promise<Locator> {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(path);
  const el = page.locator(root);
  await waitForHydration(page, el);
  await page.evaluate(() => document.fonts.ready);
  return el;
}

const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const p of PAGES) {
  for (const l of LOCALES) {
    test.describe(`${p.name} (${l.dir})`, () => {
      test("production route: unavailable notice and no sample content", async ({ page }) => {
        await open(page, `${l.prefix}${p.route}`, p.root, 1440);
        await expect(page.locator("html")).toHaveAttribute("dir", l.dir);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        await expect(page.getByText(p.unavailable[l.key])).toBeVisible();
        await expect(page.locator(p.item)).toHaveCount(0);
      });

      for (const width of [1440, 768, 390, 320]) {
        test(`fixture ${width}: renders, no overflow, axe`, async ({ page }) => {
          await open(page, `${l.prefix}${p.fixture}`, p.root, width);
          await expect(page.locator("[data-fixture-banner]")).toBeVisible();
          expect(await page.locator(p.item).count()).toBeGreaterThan(0);
          expect(await noOverflow(page)).toBe(true);
          const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
          expect(results.violations).toEqual([]);
        });
      }
    });
  }
}

test.describe("Lecture Details interactions", () => {
  test("tabs switch by keyboard and the transcript seeks the player", async ({ page }) => {
    await open(page, "/dev/fixtures/lecture-details", "[data-lecture-detail]", 1440);
    const seek = page.locator("[data-player-seek]");
    await page.locator('[data-seek="272"]').first().click();
    await expect(seek).toHaveValue("272");
    await page.getByRole("tab", { name: "التفريغ النصي" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "الملخص الذكي" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.locator('[data-panel="summary"]')).toBeVisible();
  });

  test("mobile: assistant opens from the FAB as a sheet and Esc closes it", async ({ page }) => {
    await open(page, "/dev/fixtures/lecture-details", "[data-lecture-detail]", 390);
    await expect(page.locator("[data-assistant-panel]")).toBeHidden();
    await page.locator("[data-assistant-fab]").click();
    const dialog = page.getByRole("dialog", { name: "مساعد مُنصت الذكي" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  for (const state of ["loading", "processing", "error", "transcript-empty", "transcript-error"]) {
    test(`state ${state} renders without axe violations`, async ({ page }) => {
      await open(
        page,
        `/dev/fixtures/lecture-details?state=${state}`,
        "[data-lecture-detail]",
        1440,
      );
      const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
