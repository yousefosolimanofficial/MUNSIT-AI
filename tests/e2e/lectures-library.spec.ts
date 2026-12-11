import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test, waitForHydration } from "./test";

/*
 * Lecture Library (Phase 10 P10-1). Figma page 04 `2173:809`: Desktop `2256:1463`, Tablet
 * `2256:1661`, Mobile `2256:1852`, Filter Sheet `2268:1863`.
 *
 * - `/lectures`: no data source exists, so it shows the unavailable notice and no lectures.
 * - `/dev/fixtures/lectures`: labelled samples (development only) for grid / list, search,
 *   filters, Filter Sheet, Load More and the system states, in Arabic (RTL) and English (LTR).
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FIXTURE = "/dev/fixtures/lectures";
const LOCALES = [
  {
    prefix: "",
    dir: "rtl",
    search: "ابحث عن محاضرة",
    more: "عرض المزيد",
    shown6: "تم عرض 6 من 12 محاضرة",
    status: "الحالة",
    failed: "فشلت المعالجة",
    filter: "تصفية المحاضرات",
    apply: "تطبيق",
    list: "عرض قائمة",
    unavailable: "محاضراتك مش متاحة حاليًا. حاول مرة تانية لاحقًا.",
  },
  {
    prefix: "/en",
    dir: "ltr",
    search: "Search lectures",
    more: "Show more",
    shown6: "Showing 6 of 12 lectures",
    status: "Status",
    failed: "Failed",
    filter: "Filter lectures",
    apply: "Apply",
    list: "List view",
    unavailable: "Your lectures aren't available right now. Try again later.",
  },
] as const;

const CARD = "[data-lecture-card]";

async function open(page: Page, path: string, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  await page.goto(path);
  await waitForHydration(page, page.locator("[data-lectures-page]"));
  await page.evaluate(() => document.fonts.ready);
}

async function noHorizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
}

for (const l of LOCALES) {
  test.describe(`Lecture Library (${l.dir})`, () => {
    test("route: unavailable notice, no lectures, no toolbar", async ({ page }) => {
      await open(page, `${l.prefix}/lectures`, 1440);
      await expect(page.locator("html")).toHaveAttribute("dir", l.dir);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText(l.unavailable)).toBeVisible();
      await expect(page.locator(CARD)).toHaveCount(0);
      await expect(page.getByRole("search")).toHaveCount(0);
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`fixture ${width}: grid, no overflow, axe`, async ({ page }) => {
        await open(page, `${l.prefix}${FIXTURE}`, width);
        await expect(page.locator(CARD)).toHaveCount(6);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(results.violations).toEqual([]);
      });
    }

    test("columns: 3 desktop, 2 tablet, 1 mobile", async ({ page }) => {
      for (const [width, cols] of [
        [1440, 3],
        [768, 2],
        [390, 1],
      ] as const) {
        await open(page, `${l.prefix}${FIXTURE}`, width);
        const tops = await page
          .locator(CARD)
          .evaluateAll((els) =>
            els.slice(0, 3).map((e) => Math.round(e.getBoundingClientRect().y)),
          );
        expect(tops.filter((t) => t === tops[0]).length, `width ${width}`).toBe(cols);
      }
    });

    test("Load More, search and keyboard filter menu", async ({ page }) => {
      await open(page, `${l.prefix}${FIXTURE}`, 1440);
      await expect(page.getByText(l.shown6)).toBeVisible();
      await page.getByRole("button", { name: l.more }).click();
      await expect(page.locator(CARD)).toHaveCount(12);

      await page.getByRole("searchbox", { name: l.search }).fill("AVL");
      await expect(page.locator(CARD)).toHaveCount(1);
      await page.getByRole("searchbox", { name: l.search }).fill("");

      const status = page.getByRole("button", { name: new RegExp(`^${l.status}`) });
      await status.focus();
      await page.keyboard.press("Enter");
      const item = page.getByRole("menuitemradio", { name: l.failed });
      await expect(item).toBeVisible();
      await item.focus();
      await page.keyboard.press("Enter");
      await expect(page.locator(CARD)).toHaveCount(1);
      await expect(page.locator("[data-lecture-status]")).toHaveAttribute(
        "data-lecture-status",
        "failed",
      );
      await expect(status).toBeFocused();
    });

    test("view switcher: list layout by keyboard", async ({ page }) => {
      await open(page, `${l.prefix}${FIXTURE}`, 1440);
      await page.getByRole("radio", { name: l.list }).click();
      await expect(page.locator("[data-lecture-card=list]")).toHaveCount(6);
      await page.keyboard.press("ArrowRight");
      await expect(page.locator("[data-lecture-card=grid]")).toHaveCount(6);
    });

    test("mobile Filter Sheet applies, Esc closes, focus returns", async ({ page }) => {
      await open(page, `${l.prefix}${FIXTURE}`, 390);
      const trigger = page.getByRole("button", { name: l.filter });
      await trigger.click();
      const sheet = page.getByRole("dialog");
      await expect(sheet).toBeVisible();
      await sheet.getByRole("button", { name: new RegExp(`^${l.status}`) }).click();
      await page.getByRole("menuitemradio", { name: l.failed }).click();
      await sheet.getByRole("button", { name: l.apply }).click();
      await expect(sheet).toBeHidden();
      await expect(page.locator(CARD)).toHaveCount(1);
      await expect(trigger).toBeFocused();

      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toBeHidden();
    });

    test("unsupported actions are disabled and do nothing (D-P10-9)", async ({ page }) => {
      await open(page, `${l.prefix}${FIXTURE}`, 1440, 1400);
      const url = page.url();
      const all = page.locator(
        // The demo "open" link on ready cards (Batch 01 dev demo) is a real link, not unsupported.
        "[data-lecture-action]:not([data-lecture-open]), [data-lecture-more], [data-lectures-upload]",
      );
      for (const el of await all.all()) {
        await expect(el).toHaveAttribute("aria-disabled", "true");
      }
      /* Playwright already treats them as disabled; force the click to prove it does nothing. */
      const kinds = [
        "[data-lectures-upload]",
        "[data-lecture-action=ready]",
        "[data-lecture-action=processing]",
        "[data-lecture-action=pending]",
        "[data-lecture-action=failed]",
        "[data-lecture-more]",
      ];
      for (const selector of kinds) {
        await page.locator(selector).first().click({ force: true });
      }
      expect(page.url()).toBe(url);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("menu")).toHaveCount(0);
    });

    for (const state of ["loading", "error", "partial", "empty", "unavailable"] as const) {
      test(`state ${state}: renders, axe clean`, async ({ page }) => {
        await open(page, `${l.prefix}${FIXTURE}?state=${state}`, 1440);
        await expect(page.locator(`[data-lectures-state=${state}]`)).toBeVisible();
        const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(results.violations).toEqual([]);
      });
    }
  });
}
