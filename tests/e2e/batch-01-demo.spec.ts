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

test.describe("Batch 01 final pass", () => {
  const pick = (page: import("@playwright/test").Page, attr: string) =>
    page.locator("label").filter({ has: page.locator(attr) });

  test("Summaries: list view, card menu, favourite, delete, create (unavailable)", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/summaries");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator('[data-summary-view="list"]').click();
    await expect(page.locator('[data-summary-list="list"]')).toBeVisible();
    // Favourites come from the shared collections demo store (Batch 05 seed: sx-1..sx-4).
    await expect(page.locator('[data-summary-stat="star"]')).toHaveText("4");
    await page.locator('[data-summary-favorite="sx-1"]').click();
    await expect(page.locator('[data-summary-stat="star"]')).toHaveText("3");
    await page.locator('[data-summary-more="sx-3"]').click();
    await page.getByRole("menuitem", { name: "حذف" }).click();
    await page.locator("[data-summary-delete-confirm]").click();
    await expect(page.locator('[data-summary-card="sx-3"]')).toHaveCount(0);
    await expect(page.locator('[data-summary-stat="fileText"]')).toHaveText("5");
    await page.locator("[data-summary-create]").click();
    await pick(page, '[data-create-lecture="fx-06"]').click();
    await pick(page, '[data-create-type="short"]').click();
    await page.locator("[data-summary-create-submit]").click();
    await expect(page.locator("[data-summary-create-unavailable]")).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);
  });

  test("Summaries: course filter and sort", async ({ page }) => {
    await page.goto("/dev/fixtures/summaries");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.getByRole("button", { name: /^المادة،/ }).click();
    await page.getByRole("menuitemradio", { name: "Calculus" }).click();
    await expect(page.locator("[data-summary-card]")).toHaveCount(1);
  });

  test("Reader assistant opens; its actions are unavailable", async ({ page }) => {
    await page.goto("/dev/fixtures/summary-reader?id=sx-1");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-summary-ask]").click();
    const panel = page.locator("[data-summary-assistant]");
    await expect(panel).toBeVisible();
    for (const b of await panel.locator("button[aria-disabled]").all())
      await expect(b).toHaveAttribute("aria-disabled", "true");
  });

  test("Notes: move to folder updates counts; favourite updates stats", async ({ page }) => {
    await page.goto("/dev/fixtures/notes");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator('[data-note-card-more="nx-2"]').click();
    await page.getByRole("menuitem", { name: "نقل إلى مجلد" }).click();
    await pick(page, '[data-move-folder="notes-exams"]').click();
    await page.locator("[data-note-move-confirm]").click();
    await page.locator('[data-note-folder-nav="notes-exams"]').click();
    await expect(page.locator("[data-note-card]")).toHaveCount(1);
    // Favourites come from the shared collections demo store (Batch 05 seed: nx-1..nx-6).
    await expect(page.locator('[data-note-stat="star"]')).toHaveText("6");
    await page.locator('[data-note-card-favorite="nx-2"]').click();
    await expect(page.locator('[data-note-stat="star"]')).toHaveText("5");
  });

  test("Editor: delete with unsaved edits does not prompt; link lecture; assistant", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/note-editor?id=nx-3");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-note-link]").click();
    await pick(page, '[data-link-lecture="Lecture 5: AVL Trees"]').click();
    await page.locator("[data-note-link-confirm]").click();
    await expect(page.locator("[data-note-unlink]")).toBeVisible();
    await page.locator("[data-note-ask]").click();
    await expect(page.locator("[data-note-assistant]")).toBeVisible();
    await page.locator("[data-note-title]").fill("Edited, then deleted");
    await page.locator("[data-note-more]").click();
    await page.getByRole("menuitem", { name: "حذف الملاحظة" }).click();
    await page.locator("[data-note-delete-confirm]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/notes$/);
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect(page.locator('[data-note-card="nx-3"]')).toHaveCount(0);
    await expect(page.locator('[data-note-stat="note"]')).toHaveText("5");
  });

  test("Lecture: speed menu and slides", async ({ page }) => {
    await page.goto("/dev/fixtures/lecture-details");
    await waitForHydration(page, page.locator("main button, main a"));
    await page.locator("[data-player-speed]").click();
    await page.getByRole("menuitemradio").nth(2).click();
    await expect(page.locator("[data-player-speed]")).toHaveAttribute("data-player-speed", "1.5");
    await page.getByRole("tab").last().click();
    await page.locator("[data-slide-next]").first().click();
    await expect(page.locator("[data-slide-index] [data-slide-art]").first()).toHaveAttribute(
      "data-slide-art",
      "property",
    );
    await page.locator("[data-slide-expand]").click();
    await expect(page.locator("[data-slide-expanded]")).toBeVisible();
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
