import AxeBuilder from "@axe-core/playwright";

import arFolders from "../../src/i18n/messages/ar/folders.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * Batch 05 (Phases 18-19): Favorites and Folders. Production routes show honest unavailable
 * states; the dev fixture routes share one demo collections store with Lectures, Summaries and
 * Notes, so a change in one module is reflected everywhere, and counts are derived, not hardcoded.
 */

type Page = import("@playwright/test").Page;
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PROD = ["/favorites", "/folders", "/folders/final-review"];
const FIXTURES = [
  "/dev/fixtures/favorites",
  "/dev/fixtures/favorites?state=loading",
  "/dev/fixtures/favorites?state=error",
  "/dev/fixtures/folders",
  "/dev/fixtures/folders?state=error",
  "/dev/fixtures/folder?id=final-review",
  "/dev/fixtures/folder?id=missing",
];
const ready = (page: Page) => waitForHydration(page, page.locator("main button, main a"));
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const tabCount = (page: Page, tab: string) =>
  page.locator(`[data-collection-tab="${tab}"] span`).last();

test.describe("Batch 05 production routes stay honest", () => {
  for (const path of PROD) {
    test(`${path} shows no demo data and no axe violations`, async ({ page }) => {
      await page.goto(path);
      await ready(page);
      await expect(page.locator("[data-collection-card], [data-folder-card]")).toHaveCount(0);
      await expect(page.locator("main")).not.toContainText("مراجعة الفاينل");
      const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(axe.violations).toEqual([]);
    });
  }
});

test.describe("Batch 05 fixtures", () => {
  for (const path of FIXTURES) {
    test(`${path}: axe clean`, async ({ page }) => {
      await page.goto(path);
      await ready(page);
      const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(axe.violations).toEqual([]);
    });
  }

  test("a favorite toggled in Lecture Details shows up in Favorites, and persists", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/favorites");
    await ready(page);
    await expect(tabCount(page, "lecture")).toHaveText("5");
    await page.goto("/dev/fixtures/lecture-details");
    await ready(page);
    const star = page.locator("[data-lecture-favorite]");
    await expect(star).toHaveAttribute("aria-pressed", "true");
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "false");
    await page.goto("/dev/fixtures/favorites");
    await ready(page);
    await expect(tabCount(page, "lecture")).toHaveText("4");
    await page.reload();
    await ready(page);
    await expect(tabCount(page, "lecture")).toHaveText("4");
  });

  test("removing a favorite in Favorites updates the Summaries library", async ({ page }) => {
    await page.goto("/dev/fixtures/favorites");
    await ready(page);
    await page.locator('[data-favorite-star="summary:sx-1"]').click();
    await expect(tabCount(page, "summary")).toHaveText("3");
    await page.goto("/dev/fixtures/summaries");
    await ready(page);
    await expect(page.locator('[data-summary-favorite="sx-1"]')).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("create, then delete a folder: counts are derived and favorites survive", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/folders");
    await ready(page);
    // 4 seed folders + the 3 former Notes folders (FC-02 migration `notes-folders-v1`).
    await expect(page.locator("[data-folder-card]")).toHaveCount(7);
    await page.locator("[data-folder-create]").click();
    await page.locator("[data-folder-name-input]").fill("مراجعة سريعة");
    await page.locator("[data-folder-dialog-submit]").click();
    await expect(page.locator("[data-folder-card]")).toHaveCount(8);
    await page.reload();
    await ready(page);
    await expect(page.locator("[data-folder-card]")).toHaveCount(8);

    await page.locator('[data-folder-more="final-review"]').click();
    await page.getByRole("menuitem", { name: arFolders.menu.delete }).click();
    await page.locator("[data-folder-delete-confirm]").click();
    await expect(page.locator('[data-folder-card="final-review"]')).toHaveCount(0);
    await page.goto("/dev/fixtures/favorites");
    await ready(page);
    await expect(tabCount(page, "all")).toHaveText("18");
  });

  test("adding content to a folder updates its derived count", async ({ page }) => {
    await page.goto("/dev/fixtures/folder?id=key-notes");
    await ready(page);
    await expect(page.locator("[data-folder-count-total]")).toHaveText("عنصران");
    await page.locator("[data-folder-add]").click();
    await page.locator("[data-folder-add-item]:not([disabled])").first().check();
    await page.locator("[data-folder-add-submit]").click();
    await expect(page.locator("[data-folder-count-total]")).toHaveText("3 عناصر");
    await page.goto("/dev/fixtures/folders");
    await ready(page);
    await expect(page.locator('[data-folder-total="key-notes"]')).toHaveText("3 عناصر");
  });

  for (const width of [1440, 768, 390, 320]) {
    test(`no horizontal overflow at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of FIXTURES) {
        await page.goto(path);
        await ready(page);
        expect(await overflow(page), `${path} @ ${width}`).toBeLessThanOrEqual(0);
      }
    });
  }
});
