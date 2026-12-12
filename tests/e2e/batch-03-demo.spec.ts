import AxeBuilder from "@axe-core/playwright";

import arRecording from "../../src/i18n/messages/ar/liveRecording.json" with { type: "json" };
import arTutor from "../../src/i18n/messages/ar/aiTutor.json" with { type: "json" };
import enRecording from "../../src/i18n/messages/en/liveRecording.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * Batch 03 dev demo (fixture routes): Live Recording with Chromium's fake microphone (local only,
 * no upload, no transcript), AI Tutor setup → lesson → quiz → completion with no fabricated answers,
 * links from the Lecture Library / Lecture Details, and the honest production record route.
 */

test.use({
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
  permissions: ["microphone"],
});

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const ready = (page: import("@playwright/test").Page) =>
  waitForHydration(page, page.locator("main button, main a"));
const overflow = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("Batch 03 Live Recording", () => {
  test("records locally: start, pause, resume, end, review, discard", async ({ page }) => {
    await page.goto("/dev/fixtures/recording");
    await ready(page);
    await expect(page.locator("[data-recording-status]")).toContainText(arRecording.status.idle);
    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);

    await page.locator("[data-recording-start]").click();
    await expect(page.locator("[data-recording-status]")).toContainText(
      arRecording.status.recording,
    );
    await expect(page.locator("[data-recording-timer]")).not.toHaveText("00:00:00", {
      timeout: 5000,
    });
    await page.locator("[data-recording-note-input]").fill("نقطة مهمة");
    await page.locator("[data-recording-note-add]").click();
    await expect(page.locator("[data-recording-note]")).toHaveCount(1);

    await page.locator("[data-recording-pause]").click();
    await expect(page.locator("[data-recording-status]")).toContainText(arRecording.status.paused);
    await page.locator("[data-recording-resume]").click();
    await page.locator("[data-recording-end]").click();
    await page.locator("[data-recording-continue]").click();
    await expect(page.locator("[data-recording-status]")).toContainText(
      arRecording.status.recording,
    );
    await page.locator("[data-recording-end]").click();
    await page.locator("[data-recording-end-confirm]").click();

    await expect(page.locator("[data-recording-review]")).toBeVisible();
    await expect(page.locator("[data-recording-audio]")).toHaveAttribute("src", /^blob:/);
    await expect(page.locator("[data-recording-save]")).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator("[data-recording-transcript]")).not.toContainText("AVL");

    await page.locator("[data-recording-discard]").click();
    await page.locator("[data-recording-discard-confirm]").click();
    await expect(page.locator("[data-recording-start]")).toBeVisible();
  });

  test("microphone selector: accessible name contains its visible text (WCAG 2.5.3, en)", async ({
    page,
  }) => {
    await page.goto("/en/dev/fixtures/recording");
    const mic = page.locator("[data-recording-mic]");
    await waitForHydration(page, mic);
    // Name = hidden purpose prefix + exactly the visible device name and status, in order.
    await expect(mic).toHaveAccessibleName(
      new RegExp(`^${enRecording.mic.trigger}: ${enRecording.mic.default} \\S`),
    );
    const axe = await new AxeBuilder({ page }).withRules(["label-content-name-mismatch"]).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("labelled previews render", async ({ page }) => {
    for (const preview of ["saving", "saved", "processing", "save-failed", "connection"]) {
      await page.goto(`/dev/fixtures/recording?preview=${preview}`);
      await expect(page.getByText(arRecording.preview).first()).toBeVisible();
    }
  });

  test("production route is honest and never asks for the microphone", async ({ page }) => {
    await page.goto("/en/lectures/record");
    await expect(page.locator("[data-recording-unavailable]")).toContainText(
      enRecording.unavailable,
    );
    await expect(page.locator("[data-recording-start]")).toHaveCount(0);
    const axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);
  });

  test("Lecture Library links to the recorder", async ({ page }) => {
    await page.goto("/dev/fixtures/lectures");
    await ready(page);
    await page.locator("[data-lectures-record]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/recording/);
  });
});

test.describe("Batch 03 AI Tutor", () => {
  test("Lecture Details → setup → lesson → quiz → completion", async ({ page }) => {
    await page.goto("/dev/fixtures/lecture-details");
    await ready(page);
    await page.locator("[data-lecture-tutor]").click();
    await expect(page).toHaveURL(/\/dev\/fixtures\/tutor/);
    await ready(page);
    let axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);

    await page.locator('[data-tutor-avatar="nour"]').click();
    await page.locator("[data-tutor-start]").click();
    await expect(page.locator('[data-tutor-page="workspace"]')).toBeVisible();
    await expect(page.locator("[data-tutor-avatar-panel]")).toContainText(
      arTutor.avatars.nour.name,
    );
    axe = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(axe.violations).toEqual([]);

    for (let step = 2; step <= 5; step += 1) {
      await page.locator("[data-tutor-next]").click();
      await expect(page.locator("[data-tutor-board]")).toHaveAttribute(
        "data-tutor-board",
        String(step),
      );
    }
    await expect(page.locator('[data-node="60"]')).toHaveAttribute("data-state", "found");

    await page.locator('[data-tutor-quick="quiz"]').click();
    await page.getByText("Left Subtree").click();
    await page.locator("[data-tutor-quiz-confirm]").click();
    await expect(page.locator("[data-tutor-quiz-feedback]")).toHaveAttribute(
      "data-tutor-quiz-feedback",
      "correct",
    );
  });

  test("questions return the designed error, never an answer", async ({ page }) => {
    await page.goto("/dev/fixtures/tutor?state=workspace");
    await ready(page);
    await page.locator("[data-tutor-input]").fill("إيه هو الـRoot؟");
    await page.locator("[data-tutor-send]").click();
    await expect(page.locator('[data-tutor-entry="error"]')).toContainText(
      arTutor.panel.errorTitle,
    );
    await expect(page.locator('[data-tutor-entry="sample"]')).toHaveCount(0);
  });

  test("completed state shows the session summary", async ({ page }) => {
    await page.goto("/dev/fixtures/tutor?state=completed");
    await ready(page);
    await expect(page.locator("[data-tutor-completion]")).toContainText(
      arTutor.completion.summaryLabel,
    );
  });
});

test.describe("Batch 03 viewports", () => {
  for (const width of [1440, 768, 390, 320] as const) {
    for (const url of [
      "/dev/fixtures/recording",
      "/dev/fixtures/tutor",
      "/dev/fixtures/tutor?state=sample",
      "/en/dev/fixtures/tutor?state=workspace",
    ]) {
      test(`${url} has no horizontal overflow at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(url);
        await ready(page);
        expect(await overflow(page)).toBe(0);
      });
    }
  }

  test("mobile opens the ask panel as a sheet", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dev/fixtures/tutor?state=workspace");
    await ready(page);
    await page.locator("[data-tutor-open-panel]").click();
    await expect(page.getByRole("dialog")).toContainText(arTutor.panel.title);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
