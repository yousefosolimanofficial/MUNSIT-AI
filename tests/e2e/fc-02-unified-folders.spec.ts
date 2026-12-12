import AxeBuilder from "@axe-core/playwright";

import arFolders from "../../src/i18n/messages/ar/folders.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * FC-02 — Unified Folders & Learning Preferences. My Folders is the single source of truth for
 * folders used by My Notes (F-5); the Quiz Generator starts from the saved study preferences
 * (F-9); legacy summary type `brief` reads as `short` (F-10); cross-module consistency (F-16).
 */

type Page = import("@playwright/test").Page;
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const ready = (page: Page) => waitForHydration(page, page.locator("main button, main a"));
const PREFS_KEY = "munsit-learning-preferences";
const COLLECTIONS_KEY = "munsit.demo.collections.v1";
const navCount = (page: Page, id: string) =>
  page.locator(`[data-note-folder-nav="${id}"] span`).last();

async function notes(page: Page, prefix = "") {
  await page.goto(`${prefix}/dev/fixtures/notes`);
  await ready(page);
}

async function createFolder(page: Page, name: string) {
  await page.goto("/dev/fixtures/folders");
  await ready(page);
  await page.locator("[data-folder-create]").click();
  await page.locator("[data-folder-name-input]").fill(name);
  await page.locator("[data-folder-dialog-submit]").click();
  await expect(page.locator("main")).toContainText(name);
}

test.describe("FC-02 F-5: My Folders is the single source of truth for Notes folders", () => {
  test("former Notes folders are migrated once, with derived counts and no duplicates", async ({
    page,
  }) => {
    await notes(page);
    await expect(navCount(page, "all")).toHaveText("6");
    await expect(navCount(page, "notes-lectures")).toHaveText("2");
    await expect(navCount(page, "notes-personal")).toHaveText("4");
    await expect(navCount(page, "notes-exams")).toHaveText("0");
    await page.reload();
    await ready(page);
    await page.goto("/dev/fixtures/folders");
    await ready(page);
    for (const id of ["notes-lectures", "notes-personal", "notes-exams"])
      await expect(page.locator(`[data-folder-card="${id}"]`)).toHaveCount(1);
    await expect(page.locator("[data-folder-card]")).toHaveCount(7);
  });

  test("existing session data is migrated safely (seed folders and memberships kept)", async ({
    page,
  }) => {
    // A pre-FC-02 session: one custom folder already holding a note, no migration marker.
    await page.goto("/dev/fixtures/folders");
    await page.evaluate((key) => {
      window.sessionStorage.setItem(
        key,
        JSON.stringify({
          favorites: [],
          folders: [
            {
              id: "old",
              name: "Old folder",
              description: "",
              color: "sky",
              updated: "2026-10-01",
              items: [{ key: "note:nx-1", added: "2026-10-01" }],
            },
          ],
        }),
      );
    }, COLLECTIONS_KEY);
    await notes(page);
    await expect(navCount(page, "old")).toHaveText("1");
    await expect(navCount(page, "notes-lectures")).toHaveText("2");
    const stored = await page.evaluate(
      (key) => JSON.parse(window.sessionStorage.getItem(key) ?? "{}"),
      COLLECTIONS_KEY,
    );
    expect(stored.migrations).toEqual(["notes-folders-v1"]);
    expect(stored.folders).toHaveLength(4);
  });

  test("create note → assign folder → listed in My Folders; remove → counts follow", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/note-editor?id=new");
    await ready(page);
    await page.locator("[data-note-title]").fill("FC02 exam note");
    await page.locator("[data-note-folder]").selectOption("notes-exams");
    await page.locator("[data-note-save]").click();
    await expect(page).toHaveURL(/id=local-/);
    await notes(page);
    await expect(navCount(page, "notes-exams")).toHaveText("1");
    await expect(navCount(page, "all")).toHaveText("7");

    await page.goto("/dev/fixtures/folder?id=notes-exams");
    await ready(page);
    await expect(page.locator("main")).toContainText("FC02 exam note");
    const row = page.locator("[data-folder-item-more^='note:local-']");
    await row.click();
    await page.getByRole("menuitem", { name: /إزالة/ }).click();
    await notes(page);
    await expect(navCount(page, "notes-exams")).toHaveText("0");
    await expect(navCount(page, "all")).toHaveText("7");
  });

  test("a folder created, renamed or deleted in My Folders follows in Notes; notes are kept", async ({
    page,
  }) => {
    await createFolder(page, "FC02 folder");
    await notes(page);
    await expect(
      page.locator("[data-note-folder-nav]").filter({ hasText: "FC02 folder" }),
    ).toHaveCount(1);

    // Move a note into it from Notes.
    await page.goto("/dev/fixtures/folders");
    await ready(page);
    const card = page.locator("[data-folder-card]").filter({ hasText: "FC02 folder" });
    const id = await card.getAttribute("data-folder-card");
    await notes(page);
    await page.locator('[data-note-card-more="nx-2"]').click();
    await page.getByRole("menuitem", { name: "نقل إلى مجلد" }).click();
    await page
      .locator("label")
      .filter({ has: page.locator(`[data-move-folder="${id}"]`) })
      .click();
    await page.locator("[data-note-move-confirm]").click();
    await expect(navCount(page, id ?? "")).toHaveText("1");

    // Rename in My Folders.
    await page.goto("/dev/fixtures/folders");
    await ready(page);
    await page.locator(`[data-folder-more="${id}"]`).click();
    await page.getByRole("menuitem", { name: arFolders.menu.rename }).click();
    await page.locator("[data-folder-name-input]").fill("FC02 renamed");
    await page.locator("[data-folder-dialog-submit]").click();
    await notes(page);
    await expect(page.locator(`[data-note-folder-nav="${id}"]`)).toContainText("FC02 renamed");

    // Delete in My Folders: the note survives.
    await page.goto("/dev/fixtures/folders");
    await ready(page);
    await page.locator(`[data-folder-more="${id}"]`).click();
    await page.getByRole("menuitem", { name: arFolders.menu.delete }).click();
    await page.locator("[data-folder-delete-confirm]").click();
    await notes(page);
    await expect(page.locator(`[data-note-folder-nav="${id}"]`)).toHaveCount(0);
    await expect(page.locator('[data-note-card="nx-2"]')).toHaveCount(1);
    await expect(navCount(page, "all")).toHaveText("6");
  });

  test("deleting a note cleans its folder references; reload stays consistent", async ({
    page,
  }) => {
    await notes(page);
    await page.locator('[data-note-card-more="nx-6"]').click();
    await page.getByRole("menuitem", { name: /حذف/ }).click();
    await page.locator("[data-note-card-delete-confirm]").click();
    await expect(navCount(page, "notes-personal")).toHaveText("3");
    await page.reload();
    await ready(page);
    await expect(navCount(page, "notes-personal")).toHaveText("3");
    await page.goto("/dev/fixtures/folder?id=notes-personal");
    await ready(page);
    await expect(page.locator('[data-folder-item-more="note:nx-6"]')).toHaveCount(0);
  });
});

test.describe("FC-02 F-9 / F-10: learning preferences", () => {
  test("the quiz generator starts from saved preferences; a per-quiz change is not saved", async ({
    page,
  }) => {
    await page.goto("/dev/fixtures/settings?screen=preferences");
    await ready(page);
    await page.locator('[data-settings-option="difficulty:hard"]').click();
    await page.locator('[data-settings-option="quizMode:exam"]').click();
    await page.locator("[data-settings-prefs-save]").click();

    await page.goto("/dev/fixtures/question-generator");
    await ready(page);
    await expect(page.locator('[data-qg-difficulty="hard"]')).toBeChecked();
    await expect(page.locator('[data-qg-mode="exam"]')).toBeChecked();
    await page.locator('[data-qg-difficulty="easy"]').click({ force: true });
    await expect(page.locator('[data-qg-difficulty="easy"]')).toBeChecked();

    await page.goto("/dev/fixtures/settings?screen=preferences");
    await ready(page);
    await expect(page.locator('[data-settings-option="difficulty:hard"] input')).toBeChecked();
  });

  test("a legacy saved summary type `brief` reads as `short`", async ({ page }) => {
    await page.goto("/dev/fixtures/settings?screen=preferences");
    await page.evaluate((key) => {
      window.localStorage.setItem(key, JSON.stringify({ summaryType: "brief", level: "medium" }));
    }, PREFS_KEY);
    await page.reload();
    await ready(page);
    await expect(page.locator('[data-settings-option="summaryType:short"] input')).toBeChecked();
    await expect(page.locator('[data-settings-option="level:medium"] input')).toBeChecked();
  });
});

test.describe("FC-02 accessibility (A-11) across locales and themes", () => {
  for (const prefix of ["", "/en"]) {
    for (const theme of ["dark", "light"] as const) {
      test(`axe clean: Favorites, My Folders, Notes, Question Bank (${prefix || "/ar"}, ${theme})`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: theme });
        for (const path of [
          "/dev/fixtures/favorites",
          "/dev/fixtures/folders",
          "/dev/fixtures/notes",
          "/dev/fixtures/questions",
        ]) {
          await page.goto(`${prefix}${path}`);
          await ready(page);
          await expect(page.locator("html")).toHaveAttribute("dir", prefix ? "ltr" : "rtl");
          const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
          expect(axe.violations, path).toEqual([]);
        }
      });
    }
  }
});
