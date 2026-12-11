import AxeBuilder from "@axe-core/playwright";

import { expect, test, waitForHydration } from "./test";

/*
 * Batch 01 dev demo (fixture routes only): navigation between Lectures, Lecture Details, Summaries,
 * the Summary Reader, My Notes and the Note Editor; local note persistence; unsaved-changes guard;
 * production Reader/Editor routes stay honest (unavailable).
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("Batch 01 demo navigation", () => {
  test("Lecture Library → Details → Summary Reader → Lecture", async ({ page }) => {
    await page.goto("/dev/fixtures/lectures");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-lecture-open]").first().click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/lecture-details\?id=/);
    await waitForHydration(page, page.locator("main button, main a"));
    await page
      .getByRole("tab", { name: /الملخص/ })
      .first()
      .click();
    await page.locator("[data-lecture-open-summary]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/summary-reader\?id=sx-1/);
    await expect(page.locator('[data-summary-reader="ready"]')).toBeVisible();
    await page.locator("[data-summary-open-lecture]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/lecture-details\?id=fx-03/);
  });

  test("Summaries → Reader; type selector, dialogs and axe", async ({ page }) => {
    await page.goto("/dev/fixtures/summaries");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-summary-read]").first().click();
    await expect(page).toHaveURL(/summary-reader\?id=sx-1/);
    await waitForHydration(page, page.locator("main button, main a"));
    await expect(page.locator("[data-summary-document]")).toHaveAttribute(
      "data-summary-document",
      "detailed",
    );
    await page.getByRole("tab", { name: "مختصر" }).click();
    await expect(page.locator("[data-summary-document]")).toHaveAttribute(
      "data-summary-document",
      "short",
    );
    await page.locator("[data-summary-questions]").click();
    await expect(page.getByRole("dialog", { name: "حوّل الملخص لأسئلة" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("[data-summary-export]").click();
    await expect(page.getByRole("dialog", { name: "تصدير الملخص" })).toBeVisible();
    await page.keyboard.press("Escape");
    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("Reader: missing source lecture opens the Figma dialog", async ({ page }) => {
    await page.goto("/dev/fixtures/summary-reader?state=lecture-missing");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-summary-open-lecture]").click();
    await expect(page.getByRole("dialog", { name: "المحاضرة الأصلية غير متاحة" })).toBeVisible();
  });
});

test.describe("Batch 01 demo notes", () => {
  test("edit, guard, save, persist, delete", async ({ page }) => {
    await page.goto("/dev/fixtures/notes");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-note-open]").first().click();
    await expect(page).toHaveURL(/note-editor\?id=nx-1/);
    await waitForHydration(page, page.locator("main button, main a"));
    const title = page.locator("[data-note-title]");
    await title.fill("BST Properties (edited)");
    await expect(page.locator("[data-note-status]")).toHaveAttribute("data-note-status", "unsaved");

    await page.locator("[data-note-back]").click();
    const guard = page.getByRole("alertdialog");
    await expect(guard).toBeVisible();
    await guard.getByRole("button").first().click();
    await expect(page).toHaveURL(/note-editor/);

    await page.locator("[data-note-save]").click();
    await expect(page.locator("[data-note-status]")).toHaveAttribute("data-note-status", "saved");
    await page.locator("[data-note-back]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/notes$/);
    await expect(page.locator("[data-note-card] h2").first()).toHaveText("BST Properties (edited)");

    await page.locator("[data-note-open]").first().click();
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-note-more]").click();
    await page.getByRole("menuitem", { name: "حذف الملاحظة" }).click();
    await page.locator("[data-note-delete-confirm]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/notes$/);
    await expect(page.locator('[data-note-card="nx-1"]')).toHaveCount(0);
  });

  test("create a new note with a tag", async ({ page }) => {
    await page.goto("/dev/fixtures/notes");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-note-create]").first().click();
    await expect(page).toHaveURL(/note-editor\?id=new/);
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-note-title]").fill("Demo note");
    await page.locator("[data-note-body]").fill("Hello");
    await page.locator("[data-note-add-tag]").click();
    await page.locator("[data-note-tag-input]").fill("Exam");
    await page.keyboard.press("Enter");
    await page.locator("[data-note-save]").click();
    await expect(page).toHaveURL(/note-editor\?id=local-/);
    await page.locator("[data-note-back]").click();
    await expect(page.locator("[data-note-card] h2").first()).toHaveText("Demo note");
    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("editor passes axe (LTR, mobile)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en/dev/fixtures/note-editor?id=nx-1");
    await waitForHydration(page, page.locator("main button, main a"));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });
});

test.describe("Batch 01 production routes stay honest", () => {
  for (const path of ["/summaries/sx-1", "/notes/nx-1", "/notes/new"]) {
    test(`${path} shows the unavailable state`, async ({ page }) => {
      await page.goto(path);
      await expect(
        page.locator('[data-summary-reader="unavailable"], [data-note-editor-page="unavailable"]'),
      ).toBeVisible();
      await expect(page.locator("[data-fixture-banner]")).toHaveCount(0);
    });
  }
});
