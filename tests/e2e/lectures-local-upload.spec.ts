import AxeBuilder from "@axe-core/playwright";
import type { Locator, Page } from "@playwright/test";

import arLocal from "../../src/i18n/messages/ar/lectures-local.json" with { type: "json" };
import enLocal from "../../src/i18n/messages/en/lectures-local.json" with { type: "json" };
import arLectures from "../../src/i18n/messages/ar/lectures.json" with { type: "json" };
import enLectures from "../../src/i18n/messages/en/lectures.json" with { type: "json" };
import { expect, test, waitForHydration } from "./test";

/*
 * Local lecture upload (development local adapter, `/dev/local-lectures`). Real files are saved
 * in the browser's IndexedDB; every test starts with a fresh browser context (empty storage).
 * Covers: valid uploads, unsupported / renamed / oversized files, drag and drop, reload
 * persistence, course organization, search / filter / sort / view, audio playback, PDF preview,
 * delete confirmation, storage quota failure, Arabic and English, Desktop and Mobile, keyboard
 * and automated accessibility. It also checks that nothing is sent over the network.
 */

const PAGE = "/dev/local-lectures";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const L = arLocal;

/* ---------- real file contents ---------- */

function wav(seconds: number): Buffer {
  const rate = 8000;
  const n = rate * seconds;
  const buf = Buffer.alloc(44 + n);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate, 28);
  buf.writeUInt16LE(1, 32);
  buf.writeUInt16LE(8, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n, 40);
  for (let i = 0; i < n; i++) buf[44 + i] = 128 + Math.round(40 * Math.sin(i / 5));
  return buf;
}

const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);
/* An ISO-BMFF header: valid for validation and storage (not a playable video). */
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(200)]);

type Upload = { name: string; mimeType: string; buffer: Buffer };
const files = {
  wav: (name = "Lecture_6_Graph_Traversal.wav"): Upload => ({
    name,
    mimeType: "audio/wav",
    buffer: wav(3),
  }),
  pdf: (name = "AVL Trees slides.pdf"): Upload => ({
    name,
    mimeType: "application/pdf",
    buffer: PDF,
  }),
  mp4: (name = "Integration lecture.mp4"): Upload => ({ name, mimeType: "video/mp4", buffer: MP4 }),
};

/* ---------- helpers ---------- */

async function open(page: Page, prefix = "") {
  await page.goto(prefix + PAGE);
  await waitForHydration(page, page.locator("[data-local-upload]"));
  await expect(page.locator("[data-local-notice]")).toBeVisible();
}

function dialog(page: Page): Locator {
  return page.locator("dialog[open]").filter({ has: page.locator("[data-local-upload-form]") });
}

async function upload(
  page: Page,
  file: Upload,
  course: { newName: string; newCode?: string } | { existing: string },
  title?: string,
) {
  await page.locator("[data-local-upload]").click();
  const d = dialog(page);
  await expect(d).toBeVisible();
  await d.locator("[data-local-file-input]").setInputFiles(file);
  await expect(d.locator("[data-local-selected]")).toBeVisible();
  if (title !== undefined) await d.locator("[data-local-title]").fill(title);
  if ("existing" in course) {
    await d.locator("[data-local-course]").selectOption({ label: course.existing });
  } else {
    if ((await d.locator("[data-local-new-course]").count()) === 0) {
      await d.locator("[data-local-course]").selectOption("__new__");
    }
    await d.locator("[data-local-new-course-name]").fill(course.newName);
    if (course.newCode) await d.locator("[data-local-new-course-code]").fill(course.newCode);
  }
  await d.locator("[data-local-save]").click();
  await expect(d).toHaveCount(0);
}

const cards = (page: Page) => page.locator("[data-lecture-card]");
const card = (page: Page, title: string) => cards(page).filter({ hasText: title });

/* Fails the test if the page makes any request with a body or to a non-local origin. */
function guardNetwork(page: Page): string[] {
  const offending: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    // Object URLs of the saved files are local reads, not network requests.
    if (url.protocol === "blob:" || url.protocol === "data:") return;
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    const hasBody = (request.postDataBuffer()?.length ?? 0) > 0;
    if (!local || (hasBody && !url.pathname.startsWith("/_next"))) {
      offending.push(`${request.method()} ${url.origin}${url.pathname}`);
    }
  });
  return offending;
}

/* ---------- tests ---------- */

test.describe("Local lecture upload (Arabic, Desktop)", () => {
  test("saves a real audio file under a new course, keeps it after reload and plays it", async ({
    page,
  }) => {
    const offending = guardNetwork(page);
    await open(page);
    await expect(page.getByText(arLectures.empty.title)).toBeVisible();

    await upload(page, files.wav(), { newName: "Data Structures", newCode: "CS201" });
    await expect(page.getByText(L.dialog.saved).first()).toBeVisible();

    const saved = card(page, "Lecture 6 Graph Traversal");
    await expect(saved).toBeVisible();
    await expect(saved.getByText(L.savedOnDevice)).toBeVisible();
    await expect(saved.getByText("CS201 — Data Structures")).toBeVisible();
    await expect(saved.getByText("0:03")).toBeVisible();
    await expect(saved.getByText(arLectures.status.ready)).toHaveCount(0);

    await page.reload();
    await waitForHydration(page, page.locator("[data-local-upload]"));
    await expect(card(page, "Lecture 6 Graph Traversal")).toBeVisible();

    await card(page, "Lecture 6 Graph Traversal").locator("[data-lecture-open]").click();
    const audio = page.locator('[data-local-player="audio"]');
    await expect(audio).toHaveAttribute("src", /^blob:/);
    const duration = await audio.evaluate(
      (el: HTMLAudioElement) =>
        new Promise<number>((resolve) => {
          if (el.readyState >= 1) resolve(el.duration);
          else el.addEventListener("loadedmetadata", () => resolve(el.duration), { once: true });
        }),
    );
    expect(Math.round(duration)).toBe(3);
    await audio.evaluate(async (el: HTMLAudioElement) => {
      el.muted = true;
      await el.play();
    });
    // Playback advances (polled: timing varies under parallel load).
    await expect
      .poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 5000 })
      .toBeGreaterThan(0);

    await page.locator("[data-local-preview-close]").click();
    await expect(audio).toHaveCount(0);
    expect(offending).toEqual([]);
  });

  test("rejects unsupported, renamed and oversized files, and accepts a dropped file", async ({
    page,
  }) => {
    await open(page);
    await page.locator("[data-local-upload]").click();
    const d = dialog(page);
    const input = d.locator("[data-local-file-input]");
    const error = d.locator("[data-local-file-error]");

    await input.setInputFiles({
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hi"),
    });
    await expect(error).toHaveText(L.errors.type);
    await expect(d.locator("[data-local-selected]")).toHaveCount(0);

    await input.setInputFiles({
      name: "fake.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("this is not a pdf"),
    });
    await expect(error).toHaveText(L.errors.type);

    await input.setInputFiles({
      name: "empty.mp3",
      mimeType: "audio/mpeg",
      buffer: Buffer.alloc(0),
    });
    await expect(error).toHaveText(L.errors.empty);

    // Oversized PDF (> 50 MB) dropped on the zone; the File is built in the page (no transfer).
    await d.locator("[data-local-dropzone]").evaluate((zone) => {
      const big = new Uint8Array(50 * 1024 * 1024 + 1);
      big.set([0x25, 0x50, 0x44, 0x46, 0x2d]);
      const transfer = new DataTransfer();
      transfer.items.add(new File([big], "huge.pdf", { type: "application/pdf" }));
      zone.dispatchEvent(new DragEvent("drop", { dataTransfer: transfer, bubbles: true }));
    });
    await expect(error).toHaveText(L.errors.tooLarge.replace("{max}", "50.0 MB"));

    // A valid dropped file is accepted.
    await d.locator("[data-local-dropzone]").evaluate((zone) => {
      const transfer = new DataTransfer();
      const bytes = new TextEncoder().encode("%PDF-1.4\n%%EOF\n");
      transfer.items.add(new File([bytes], "dropped.pdf", { type: "application/pdf" }));
      zone.dispatchEvent(new DragEvent("drop", { dataTransfer: transfer, bubbles: true }));
    });
    await expect(d.locator("[data-local-selected]")).toContainText("dropped.pdf");
    await expect(error).toHaveText("");
    await expect(d.locator('[data-local-option="pdf"]')).toBeChecked();
  });

  test("organizes lectures by course with search, course filter, sort and list view", async ({
    page,
  }) => {
    await open(page);
    await upload(page, files.pdf(), { newName: "Data Structures", newCode: "CS201" }, "AVL Trees");
    await upload(page, files.mp4(), { newName: "Calculus II", newCode: "MATH202" }, "Integration");
    await upload(
      page,
      files.wav("bst.wav"),
      { existing: "CS201 — Data Structures" },
      "Binary Search Trees",
    );
    await expect(cards(page)).toHaveCount(3);
    await expect(card(page, "Integration").getByText(L.kind.video)).toBeVisible();
    await expect(card(page, "AVL Trees").getByText(L.kind.pdf)).toBeVisible();

    // Newest first by default.
    await expect(cards(page).first()).toContainText("Binary Search Trees");

    // Search.
    await page.locator("[data-lecture-search]").fill("avl");
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toContainText("AVL Trees");
    await page.locator("[data-lecture-search]").fill("");

    // Course filter (no Status filter for saved files).
    await expect(
      page.locator(`[data-lecture-filter="${arLectures.toolbar.statusLabel}"]`),
    ).toHaveCount(0);
    await page.locator(`[data-lecture-filter="${arLectures.toolbar.courseLabel}"]`).click();
    await page.getByRole("menuitemradio", { name: "Calculus II" }).click();
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toContainText("Integration");
    await page.locator(`[data-lecture-filter="${arLectures.toolbar.courseLabel}"]`).click();
    await page.getByRole("menuitemradio", { name: "Data Structures" }).click();
    await expect(cards(page)).toHaveCount(2);

    // Sort by name.
    await page.locator(`[data-lecture-filter="${arLectures.toolbar.sortLabel}"]`).click();
    await page.getByRole("menuitemradio", { name: arLectures.sort.name }).click();
    await expect(cards(page).first()).toContainText("AVL Trees");

    // List view.
    await page.locator('[data-lecture-view="list"]').click();
    await expect(page.locator('[data-lectures-results="list"]')).toBeVisible();
    await expect(page.locator('[data-lecture-card="list"]')).toHaveCount(2);
  });

  test("previews a PDF and deletes a lecture only after confirmation", async ({ page }) => {
    await open(page);
    await upload(page, files.pdf(), { newName: "Data Structures" }, "AVL Trees");
    await card(page, "AVL Trees").locator("[data-lecture-open]").click();
    await expect(page.locator('[data-local-player="pdf"]')).toHaveAttribute("src", /^blob:/);
    await expect(page.locator("[data-local-open-tab]")).toHaveAttribute("href", /^blob:/);

    await page.locator("[data-local-delete]").click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm).toContainText(L.remove.title);
    await expect(confirm).toContainText("AVL Trees");
    await confirm.locator("[data-local-delete-cancel]").click();
    await expect(confirm).toHaveCount(0);
    await page.locator("[data-local-preview-close]").click();
    await expect(cards(page)).toHaveCount(1);

    await card(page, "AVL Trees").locator("[data-lecture-open]").click();
    await page.locator("[data-local-delete]").click();
    await page.getByRole("alertdialog").locator("[data-local-delete-confirm]").click();
    await expect(page.getByText(L.remove.done).first()).toBeVisible();
    await expect(cards(page)).toHaveCount(0);
    await page.reload();
    await waitForHydration(page, page.locator("[data-local-upload]"));
    await expect(page.getByText(arLectures.empty.title)).toBeVisible();
  });

  test("reports a storage quota failure and saves nothing", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator.storage, "estimate", {
        value: () => Promise.resolve({ usage: 0, quota: 16 }),
      });
    });
    await open(page);
    await page.locator("[data-local-upload]").click();
    const d = dialog(page);
    await d.locator("[data-local-file-input]").setInputFiles(files.wav());
    await d.locator("[data-local-new-course-name]").fill("Physics");
    await d.locator("[data-local-save]").click();
    await expect(d.locator("[data-local-form-error]")).toHaveText(L.errors.quota);
    await expect(d.locator("[data-local-selected]")).toBeVisible();
    await d.locator("[data-local-cancel]").click();
    await page.reload();
    await waitForHydration(page, page.locator("[data-local-upload]"));
    await expect(page.getByText(arLectures.empty.title)).toBeVisible();
  });

  test("is keyboard operable and has no automated accessibility violations", async ({ page }) => {
    await open(page);
    await upload(page, files.pdf(), { newName: "Data Structures" }, "AVL Trees");

    const uploadButton = page.locator("[data-local-upload]");
    await uploadButton.focus();
    await page.keyboard.press("Enter");
    const d = dialog(page);
    await expect(d).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include("dialog[open]")
      .withTags(WCAG_TAGS)
      .analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(d).toHaveCount(0);
    await expect(uploadButton).toBeFocused();

    const pageResults = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(pageResults.violations).toEqual([]);
  });
});

test.describe("Local lecture upload (English, Mobile)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("uses the bottom sheet, mirrors to LTR and does not overflow", async ({ page }) => {
    await open(page, "/en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByText(enLocal.notice, { exact: false })).toBeVisible();

    await page.locator("[data-local-upload]").click();
    const sheet = dialog(page);
    await expect(sheet).toContainText(enLocal.dialog.title);
    // Bottom-anchored once its slide-up entrance has finished.
    await expect
      .poll(async () => {
        const box = await sheet.boundingBox();
        return box && Math.round(box.y + box.height);
      })
      .toBe(844);
    await sheet.locator("[data-local-file-input]").setInputFiles(files.pdf("Week 1.pdf"));
    await sheet.locator("[data-local-new-course-name]").fill("Algorithms");
    await sheet.locator("[data-local-save]").click();
    await expect(sheet).toHaveCount(0);

    const saved = card(page, "Week 1");
    await expect(saved.getByText(enLocal.savedOnDevice)).toBeVisible();
    await expect(saved.getByText(enLocal.open)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.getByText(enLectures.toolbar.statusAll)).toHaveCount(0);
  });
});

test("the production /lectures route is unchanged by the local adapter", async ({ page }) => {
  await page.goto("/dev/fixtures/lectures?state=unavailable");
  await expect(page.getByText(arLectures.states.unavailable)).toBeVisible();
  await expect(page.getByText(L.savedOnDevice)).toHaveCount(0);
});
