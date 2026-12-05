import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";

import { expect, test } from "./test";

/**
 * Progress Bar (Phase 09 P0-2, Figma `2210:303`) on the temporary /dev/components gallery:
 * geometry, colours, left-anchored fill in RTL and LTR (owner decision U-01), the three tones, the
 * 0 and 100 ends, no overflow at 320, and axe.
 */

const LOCALES = [
  { path: "/dev/components", dir: "rtl" },
  { path: "/en/dev/components", dir: "ltr" },
] as const;
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const TONES = {
  sky: "rgb(99, 161, 255)",
  coral: "rgb(255, 99, 99)",
  warning: "rgb(255, 176, 32)",
} as const;

async function load(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

function fillOf(bar: Locator): Locator {
  return bar.locator("[data-progress-fill]");
}

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error("element has no box");
  return b;
}

for (const { path, dir } of LOCALES) {
  test.describe(`Progress Bar · ${dir}`, () => {
    test("master: 240 × 6, radius 3, white 8% track, fill from the left at 65%", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await load(page, path);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);

      const bar = page.getByTestId("progress-master").getByRole("progressbar");
      await expect(bar).toHaveAttribute("aria-valuenow", "65");
      const track = await box(bar);
      expect(track.width).toBe(240);
      expect(track.height).toBe(6);
      const style = await bar.evaluate((el) => {
        const s = getComputedStyle(el);
        return { radius: s.borderTopLeftRadius, bg: s.backgroundColor };
      });
      expect(style.radius).toBe("3px");
      expect(style.bg).toMatch(
        /^(rgba\(255, 255, 255, 0\.08\)|oklab\(.*\/ 0\.08\)|color\(srgb 1 1 1 \/ 0\.08\))$/,
      );

      const fill = await box(fillOf(bar));
      expect(fill.x).toBeCloseTo(track.x, 0);
      expect(fill.width).toBeCloseTo(156, 0);
      expect(fill.height).toBe(6);
    });

    test("tones and ends: sky, coral, warning; 0 empty, 100 full, fill always on the left", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await load(page, path);
      for (const [tone, rgb] of Object.entries(TONES)) {
        for (const value of [0, 30, 65, 100]) {
          const bar = page.getByTestId(`progress-${tone}-${value}`);
          await expect(bar).toHaveAttribute("aria-valuenow", String(value));
          const fill = fillOf(bar);
          await expect(fill).toHaveCSS("background-color", rgb);
          const track = await box(bar);
          const width = await fill.evaluate((el) => el.getBoundingClientRect().width);
          expect(width).toBeCloseTo((track.width * value) / 100, 0);
          if (value > 0) expect((await box(fill)).x).toBeCloseTo(track.x, 0);
        }
      }
    });

    test("320: the progress section does not overflow", async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 800 });
      await load(page, path);
      const section = page.getByTestId("gallery-progress");
      const overflow = await section.evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const bar = page.getByTestId("progress-sky-65");
      expect((await box(fillOf(bar))).x).toBeCloseTo((await box(bar)).x, 0);
    });

    test("axe WCAG 2.2 AA: no violations in the progress section", async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await load(page, path);
      const results = await new AxeBuilder({ page })
        .include('[data-testid="gallery-progress"]')
        .withTags(WCAG_TAGS)
        .analyze();
      expect(results.violations).toEqual([]);
    });
  });
}
