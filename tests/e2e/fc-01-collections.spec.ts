import AxeBuilder from "@axe-core/playwright";

import arNotes from "../../src/i18n/messages/ar/notes.json" with { type: "json" };
import arQb from "../../src/i18n/messages/ar/questionBank.json" with { type: "json" };
import arSummaries from "../../src/i18n/messages/ar/summaries.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * FC-01 — Shared Collections & Data Consistency. Favorites and My Folders follow the live demo
 * stores of Notes, Summaries and the Question Bank: created, renamed, duplicated and deleted items
 * are reflected everywhere, with no stale references (findings F-1 to F-4, F-6 to F-8, F-12).
 */

type Page = import("@playwright/test").Page;
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const ready = (page: Page) => waitForHydration(page, page.locator("main button, main a"));
const tabCount = (page: Page, tab: string) =>
  page.locator(`[data-collection-tab="${tab}"] span`).last();

async function openFavorites(page: Page, prefix = "") {
  await page.goto(`${prefix}/dev/fixtures/favorites`);
  await ready(page);
}

test.describe("FC-01 Collections follow the live demo stores", () => {
  test("F-1: a new favourite note appears in Favorites and can be added to a folder", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/note-editor?id=new");
    await ready(page);
    await page.locator("[data-note-title]").fill("FC01 new note");
    await page.locator("[data-note-body]").fill("Body of the new note.");
    await page.locator("[data-note-favorite]").click();
    await page.locator("[data-note-save]").click();
    await expect(page).toHaveURL(/id=local-/);

    await openFavorites(page);
    await expect(tabCount(page, "note")).toHaveText("7");
    await expect(page.locator("main")).toContainText("FC01 new note");

    await page.goto("/dev/fixtures/folder?id=key-notes");
    await ready(page);
    await page.locator("[data-folder-add]").click();
    await expect(page.locator('[data-folder-add-item^="note:local-"]')).toHaveCount(1);
  });

  test("F-2: a renamed note shows its new title in Favorites and My Folders", async ({ page }) => {
    await page.goto("/dev/fixtures/note-editor?id=nx-1");
    await ready(page);
    await page.locator("[data-note-title]").fill("FC01 renamed note");
    await page.locator("[data-note-save]").click();
    await expect(page.locator("[data-note-status]")).toBeVisible();

    await openFavorites(page);
    await expect(page.locator('[data-collection-card="note:nx-1"]')).toContainText(
      "FC01 renamed note",
    );
    await page.goto("/dev/fixtures/folder?id=key-notes");
    await ready(page);
    await expect(page.locator('[data-collection-card="note:nx-1"]')).toContainText(
      "FC01 renamed note",
    );
  });

  test("F-3: deleting a note removes its favourite and folder membership", async ({ page }) => {
    await page.goto("/dev/fixtures/notes");
    await ready(page);
    await page.locator('[data-note-card-more="nx-1"]').click();
    await page.getByRole("menuitem", { name: arNotes.menu.delete, exact: true }).click();
    await page.locator("[data-note-card-delete-confirm]").click();
    await expect(page.locator('[data-note-card="nx-1"]')).toHaveCount(0);

    await openFavorites(page);
    await expect(tabCount(page, "note")).toHaveText("5");
    await expect(page.locator('[data-collection-card="note:nx-1"]')).toHaveCount(0);
    await page.goto("/dev/fixtures/folders");
    await ready(page);
    await expect(page.locator('[data-folder-total="key-notes"]')).toHaveText("عنصر واحد");
  });

  test("F-3: cancelling a delete changes nothing", async ({ page }) => {
    await page.goto("/dev/fixtures/questions");
    await ready(page);
    await page.locator('[data-qb-more="qs-bst"]').click();
    await page.getByRole("menuitem", { name: arQb.menu.delete }).click();
    await page.getByText(arQb.deleteDialog.cancel, { exact: true }).click();
    await expect(page.locator('[data-qb-card="qs-bst"]')).toHaveCount(1);
    await openFavorites(page);
    await expect(tabCount(page, "questions")).toHaveText("3");
  });

  test("F-3/F-8: deleting a question set removes it from Favorites and folders", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/questions");
    await ready(page);
    await page.locator('[data-qb-more="qs-bst"]').click();
    await page.getByRole("menuitem", { name: arQb.menu.delete }).click();
    await page.locator("[data-qb-delete-confirm]").click();
    await openFavorites(page);
    await expect(tabCount(page, "questions")).toHaveText("2");
    await expect(page.locator('[data-collection-card="questions:qs-bst"]')).toHaveCount(0);
  });

  test("F-4: a deleted summary stays deleted after reload and leaves Favorites", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/summaries");
    await ready(page);
    await page.locator('[data-summary-more="sx-3"]').click();
    await page.getByRole("menuitem", { name: arSummaries.menu.delete }).click();
    await page.locator("[data-summary-delete-confirm]").click();
    await expect(page.locator('[data-summary-card="sx-3"]')).toHaveCount(0);
    await page.reload();
    await ready(page);
    await expect(page.locator('[data-summary-card="sx-3"]')).toHaveCount(0);
    await openFavorites(page);
    await expect(tabCount(page, "summary")).toHaveText("3");
  });

  test("F-6: question sets can be favourited and unfavourited from the Question Bank", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/questions");
    await ready(page);
    const star = page.locator('[data-qb-favorite="qs-bst"]');
    await expect(star).toHaveAttribute("aria-pressed", "true");
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "false");
    await openFavorites(page);
    await expect(tabCount(page, "questions")).toHaveText("2");
    await page.goto("/dev/fixtures/questions");
    await ready(page);
    await page.locator('[data-qb-favorite="qs-bst"]').click();
    await openFavorites(page);
    await expect(tabCount(page, "questions")).toHaveText("3");
  });

  test("F-8: a duplicated question set can be favourited and shows in Favorites", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/questions");
    await ready(page);
    await page.locator('[data-qb-more="qs-oop"]').click();
    await page.getByRole("menuitem", { name: arQb.menu.duplicate }).click();
    const copy = page.locator('[data-qb-favorite^="local-"]');
    await expect(copy).toHaveCount(1);
    await copy.click();
    await openFavorites(page);
    await expect(tabCount(page, "questions")).toHaveText("4");
  });

  test("F-7: only a lecture with a details page links to it; others say so", async ({ page }) => {
    await openFavorites(page);
    await expect(page.locator('[data-collection-open="lecture:fx-03"]')).toHaveAttribute(
      "href",
      /\/dev\/fixtures\/lecture-details$/,
    );
    await expect(page.locator('[data-collection-open="lecture:fx-05"]')).toHaveCount(0);
    await expect(
      page.locator('[data-collection-open-unavailable="lecture:fx-05"]'),
    ).toHaveAttribute("aria-disabled", "true");
  });

  test("removing from a folder and undo restores membership and counts", async ({ page }) => {
    await page.goto("/dev/fixtures/folder?id=key-notes");
    await ready(page);
    await expect(page.locator("[data-folder-count-total]")).toHaveText("عنصران");
    await page.locator('[data-folder-item-more="note:nx-3"]').click();
    await page.getByRole("menuitem", { name: /إزالة/ }).click();
    await expect(page.locator("[data-folder-count-total]")).toHaveText("عنصر واحد");
    await page.getByRole("button", { name: "تراجع" }).click();
    await expect(page.locator("[data-folder-count-total]")).toHaveText("عنصران");
  });

  for (const prefix of ["", "/en"]) {
    for (const theme of ["dark", "light"] as const) {
      test(`axe clean after changes (${prefix || "/ar"}, ${theme})`, async ({ page }) => {
        // Pre-existing defect found while reproducing FC-01 (backlog A-11, not in FC-01 scope):
        // Light theme, English — collection type badges and the active tab count are below
        // 4.5:1. Marked as an expected failure so it stays visible until fixed.
        test.fail(prefix === "/en" && theme === "light", "A-11 light-theme badge contrast");
        await page.emulateMedia({ colorScheme: theme });
        await page.goto(`${prefix}/dev/fixtures/note-editor?id=new`);
        await ready(page);
        await page.locator("[data-note-title]").fill("FC01 axe note");
        await page.locator("[data-note-favorite]").click();
        await page.locator("[data-note-save]").click();
        await expect(page).toHaveURL(/id=local-/);
        for (const path of ["/dev/fixtures/favorites", "/dev/fixtures/questions"]) {
          await page.goto(`${prefix}${path}`);
          await ready(page);
          const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
          expect(axe.violations, path).toEqual([]);
        }
      });
    }
  }
});
