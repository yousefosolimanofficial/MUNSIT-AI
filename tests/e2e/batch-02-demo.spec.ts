import AxeBuilder from "@axe-core/playwright";

import { expect, test, waitForHydration } from "./test";

/*
 * Batch 02 dev demo (fixture routes only): Question Bank library → quiz → results → review,
 * generator validation (generation stays unavailable), Flashcards library → deck → study →
 * completion, links from Lecture Details / Summary Reader, and honest production routes.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const ready = (page: import("@playwright/test").Page) =>
  waitForHydration(page, page.locator("main button, main a"));

test.describe("Batch 02 Question Bank", () => {
  test("library filters, mode dialog and practice quiz to results", async ({ page }) => {
    await page.goto("/dev/fixtures/questions");
    await ready(page);
    await expect(page.locator("[data-qb-card]")).toHaveCount(6);
    await page.locator("[data-qb-search]").fill("avl");
    await expect(page.locator("[data-qb-card]")).toHaveCount(1);
    await page.locator("[data-qb-search]").fill("zzz");
    await page.locator("[data-qb-clear]").click();
    await expect(page.locator("[data-qb-card]")).toHaveCount(6);
    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);

    await page.locator('[data-qb-start="qs-avl"]').click();
    await expect(page.locator("[data-qb-mode-dialog]")).toBeVisible();
    await page.locator('[data-qb-mode-dialog] [data-qb-mode="practice"]').click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/quiz\?id=qs-avl&mode=practice/);
    await ready(page);
    for (let i = 0; i < 4; i += 1) {
      await page.locator('label[data-qb-option="b"]').click();
      await page.locator("[data-qb-confirm]").click();
      await expect(page.locator("[data-qb-feedback]")).toBeVisible();
      if (i < 3) await page.locator("[data-qb-next]").click();
    }
    await page.locator("[data-qb-finish]").click();
    await page.locator("[data-qb-submit-confirm]").click();
    await expect(page.locator("[data-qb-result-score]")).toContainText("3 / 4");
    await page.locator("[data-qb-results-review]").click();
    await page.locator('[data-qb-review-filter="wrong"]').click();
    await expect(page.locator("[data-qb-review-item]")).toHaveCount(1);

    await page.goto("/dev/fixtures/questions");
    await ready(page);
    await expect(page.locator('[data-qb-card="qs-avl"]')).toHaveAttribute(
      "data-qb-status",
      "completed",
    );
  });

  test("exam timer expiry submits automatically", async ({ page }) => {
    await page.goto("/dev/fixtures/quiz?id=qs-ai&mode=exam&seconds=2");
    await ready(page);
    await expect(page.locator("[data-qb-timer]")).toBeVisible();
    await page.locator("[data-qb-time-results]").click({ timeout: 6000 });
    await expect(page.locator("[data-qb-results]")).toBeVisible();
  });

  test("generator validates and never generates", async ({ page }) => {
    await page.goto("/dev/fixtures/question-generator");
    await ready(page);
    await page.locator("[data-qg-generate]").click();
    await expect(page.locator('[data-qg-error="source"]')).toBeVisible();
    await page.locator('label[data-qg-source="fx-03"]').click();
    await page.locator("[data-qg-generate]").click();
    await expect(page.locator('[data-qg-outcome="unavailable"]')).toBeVisible();
    await page.locator("[data-qg-sample]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/quiz\?id=qs-bst/);
  });

  test("Lecture Details and Summary Reader link to the generator", async ({ page }) => {
    await page.goto("/dev/fixtures/lecture-details");
    await ready(page);
    await page
      .getByRole("tab", { name: /الأسئلة/ })
      .first()
      .click();
    await page.locator("[data-lecture-open-bank]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/question-generator/);
    await page.goto("/dev/fixtures/summary-reader");
    await ready(page);
    await page.locator("[data-summary-questions]").click();
    await page.locator("[data-summary-questions-continue]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/question-generator/);
  });
});

test.describe("Batch 02 Flashcards", () => {
  test("library → details → study → completion", async ({ page }) => {
    await page.goto("/dev/fixtures/flashcards");
    await ready(page);
    await expect(page.locator("[data-fc-deck]")).toHaveCount(4);
    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);
    await page.locator('[data-fc-subject="الخوارزميات"]').click();
    await expect(page.locator("[data-fc-deck]")).toHaveCount(2);
    await page.locator("[data-fc-search]").fill("Dijkstra");
    await expect(page.locator("[data-fc-clear]")).toBeVisible();
    await page.locator("[data-fc-clear]").click();
    await page.locator('[data-fc-open="dk-inheritance"]').click();
    await expect(page).toHaveURL(/flashcard-deck\?id=dk-inheritance/);
    await ready(page);
    await page.locator("[data-fc-details-study]").click();
    await expect(page).toHaveURL(/flashcard-study\?id=dk-inheritance/);
    await ready(page);
    for (let i = 0; i < 5; i += 1) {
      await page.locator('[data-fc-face="front"]').click();
      await page.locator(`[data-fc-rate="${i === 0 ? "hard" : "know"}"]`).click();
    }
    await expect(page.locator("[data-fc-recall]")).toHaveText("80%");
    await page.locator("[data-fc-review-hard]").click();
    await expect(page.locator("[data-fc-position]")).toContainText("1 / 1");
    await page.goto("/dev/fixtures/flashcards");
    await ready(page);
    await expect(page.locator('[data-fc-deck="dk-inheritance"]')).toHaveAttribute(
      "data-fc-status",
      "inReview",
    );
  });

  test("create stays unavailable and previews loading / error", async ({ page }) => {
    await page.goto("/dev/fixtures/flashcard-create");
    await ready(page);
    await page.locator("[data-fc-generate]").click();
    await expect(page.locator("[data-fc-create-unavailable]")).toBeVisible();
    await page.goto("/dev/fixtures/flashcard-create?state=loading");
    await expect(page.locator("[data-fc-create-loading]")).toBeVisible();
    await page.goto("/dev/fixtures/flashcard-create?state=error");
    await expect(page.locator("[data-fc-create-error]")).toBeVisible();
  });
});

test.describe("Batch 02 production routes stay honest", () => {
  for (const path of ["/questions", "/flashcards"]) {
    test(`${path} shows unavailable`, async ({ page }) => {
      await page.goto(path);
      await expect(
        page.locator('[data-qb-page="unavailable"], [data-fc-page="unavailable"]'),
      ).toBeVisible();
    });
  }
});
