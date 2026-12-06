import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./test";

/*
 * Continue Learning card (Dashboard D2, package M-01; TEST-PLAN E2E groups 1–9). Figma: Desktop
 * `2217:178` (1160 × 218), Tablet `2224:441` (648 × 298), Mobile `2238:790` (350 × 486).
 *
 * Runs on the development fixture `/dev/fixtures/dashboard-continue-learning` (not a route in
 * production), inside the Phase 05 shell, in Arabic (RTL) and English (LTR). The fixture passes
 * labelled sample values only. The translation keys do not exist yet (integration request), so the
 * copy below is the contract's table: Arabic verbatim from Figma, English PROPOSED.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FIXTURE = "/dev/fixtures/dashboard-continue-learning";
const LOCALES = [
  { prefix: "", dir: "rtl", heading: "تابع من حيث توقفت", action: "متابعة المحاضرة" },
  { prefix: "/en", dir: "ltr", heading: "Continue where you left off", action: "Continue lecture" },
] as const;

const CARD = "[data-dashboard-continue-learning]";
const THUMB = "[data-cl-thumbnail]";
const INFO = "[data-cl-info]";
const TEXT_STACK = "[data-cl-info] > div";
const ACTION = `${CARD} button`;

async function open(page: Page, path: string, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  const response = await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  return response;
}

async function noHorizontalOverflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  );
}

async function rect(page: Page, selector: string) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return {
    x: Math.round(box.x),
    y: Math.round(box.y),
    w: Math.round(box.width),
    h: Math.round(box.height),
  };
}

/** Width of `main`'s content box (its width minus inline padding). */
async function mainContentWidth(page: Page) {
  return page.locator("main").evaluate((main) => {
    const style = getComputedStyle(main);
    return Math.round(
      main.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    );
  });
}

/**
 * Course line geometry: the `<p data-cl-course>` line box, its `<bdi dir="ltr">` text box, and the
 * layout positions of the first five and the last characters (a Range reports a position even when
 * the character is clipped by `overflow: hidden`).
 */
async function courseLine(page: Page) {
  return page.locator(`${CARD} [data-cl-course]`).evaluate((line) => {
    const bdi = line.querySelector("bdi");
    const textNode = bdi?.firstChild;
    if (!bdi || !textNode || textNode.nodeType !== Node.TEXT_NODE) throw new Error("no course bdi");
    const length = textNode.textContent?.length ?? 0;
    const range = (start: number, end: number) => {
      const r = document.createRange();
      r.setStart(textNode, start);
      r.setEnd(textNode, end);
      const box = r.getBoundingClientRect();
      return { left: box.left, right: box.right };
    };
    const lineBox = line.getBoundingClientRect();
    const textBox = bdi.getBoundingClientRect();
    const style = getComputedStyle(bdi);
    return {
      lineHeight: parseFloat(getComputedStyle(line).lineHeight),
      lineBoxHeight: lineBox.height,
      line: { left: lineBox.left, right: lineBox.right },
      text: { left: textBox.left, right: textBox.right },
      direction: style.direction,
      textOverflow: style.textOverflow,
      truncated: bdi.scrollWidth > bdi.clientWidth,
      firstChars: range(0, Math.min(5, length)),
      lastChar: range(length - 1, length),
    };
  });
}

/** The course text sits at the inline start of its line: right in RTL, left in LTR. */
function expectCourseAtInlineStart(course: Awaited<ReturnType<typeof courseLine>>, dir: string) {
  expect(course.direction).toBe("ltr");
  expect(course.textOverflow).toBe("ellipsis");
  if (dir === "rtl") expect(Math.abs(course.text.right - course.line.right)).toBeLessThanOrEqual(1);
  else expect(Math.abs(course.text.left - course.line.left)).toBeLessThanOrEqual(1);
}

for (const { prefix, dir, heading, action } of LOCALES) {
  const url = (variant: string) => `${prefix}${FIXTURE}?variant=${variant}`;

  test.describe(`Continue Learning card (${dir})`, () => {
    test("fixture: development only, noindex, labelled banner, h2 labels the section", async ({
      page,
    }) => {
      const response = await open(page, url("default"), 1440);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
      await expect(page.locator("[data-fixture-banner]")).toBeVisible();
      await expect(page.getByRole("region", { name: heading })).toHaveAttribute(
        "data-dashboard-continue-learning",
        "",
      );
      await expect(page.locator(CARD).getByRole("heading", { level: 2 })).toHaveText(heading);
    });

    test("1. Desktop 1440: full width, thumbnail 300 × 168 at the inline start, action 190 × 44 at the end", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      const card = await rect(page, CARD);
      const thumb = await rect(page, THUMB);
      const stack = await rect(page, TEXT_STACK);
      const button = await rect(page, ACTION);
      expect(card.w).toBe(await mainContentWidth(page));
      expect(card.w).toBe(1160);
      // Figma height: thumbnail 168 + padding 2 × 24 + border 2 × 1.
      expect(card.h).toBe(218);
      expect(thumb.w).toBe(300);
      expect(thumb.h).toBe(168);
      expect(button.w).toBe(190);
      expect(button.h).toBe(44);
      // Lecture Info fills: 1160 − 2 − 48 − 300 − 28 − 28 − 190 = 564 (Figma).
      expect(stack.w).toBe(564);
      // Three-part row, gap 28, items centred vertically.
      if (dir === "rtl") {
        expect(thumb.x).toBeGreaterThan(stack.x);
        expect(stack.x).toBeGreaterThan(button.x);
        expect(thumb.x - (stack.x + stack.w)).toBe(28);
        expect(stack.x - (button.x + button.w)).toBe(28);
        expect(card.x + card.w - (thumb.x + thumb.w)).toBe(25);
      } else {
        expect(thumb.x).toBeLessThan(stack.x);
        expect(stack.x).toBeLessThan(button.x);
        expect(stack.x - (thumb.x + thumb.w)).toBe(28);
        expect(button.x - (stack.x + stack.w)).toBe(28);
        expect(thumb.x - card.x).toBe(25);
      }
      expect(Math.abs(button.y + button.h / 2 - (card.y + card.h / 2))).toBeLessThanOrEqual(1);
      // The wash is at the inline end: physical left in RTL, right in LTR.
      const wash = await page
        .locator(CARD)
        .evaluate((element) => getComputedStyle(element).backgroundImage);
      expect(wash).toContain(dir === "rtl" ? "to right" : "to left");
      // U-01: the progress fill starts at the track's left edge in both directions.
      const track = await rect(page, `${CARD} [role='progressbar']`);
      const fill = await rect(page, `${CARD} [data-progress-fill]`);
      expect(fill.x).toBe(track.x);
      expect(Math.abs(fill.w - Math.round(track.w * 0.65))).toBeLessThanOrEqual(1);
    });

    test("2. Tablet 768: thumbnail 300 × 168 at the inline start; the button inside Info at full width", async ({
      page,
    }) => {
      await open(page, url("default"), 768);
      const card = await rect(page, CARD);
      const thumb = await rect(page, THUMB);
      const info = await rect(page, INFO);
      const button = await rect(page, ACTION);
      expect(card.w).toBe(648);
      // Figma 298: the title wraps to two lines.
      expect(Math.abs(card.h - 298)).toBeLessThanOrEqual(2);
      expect(thumb.w).toBe(300);
      expect(thumb.h).toBe(168);
      expect(info.w).toBe(270);
      if (dir === "rtl") expect(thumb.x).toBeGreaterThan(info.x);
      else expect(thumb.x).toBeLessThan(info.x);
      expect(button.x).toBe(info.x);
      expect(button.w).toBe(info.w);
      expect(button.h).toBe(44);
      expect(button.y + button.h).toBeLessThanOrEqual(info.y + info.h);
      const titleLines = await page
        .locator(`${CARD} [data-cl-title]`)
        .evaluate((el) =>
          Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)),
        );
      expect(titleLines).toBe(2);
    });

    test("3. Mobile 390: the thumbnail above Info, centred; the button spans Info", async ({
      page,
    }) => {
      await open(page, url("default"), 390);
      const card = await rect(page, CARD);
      const thumb = await rect(page, THUMB);
      const info = await rect(page, INFO);
      const button = await rect(page, ACTION);
      expect(card.w).toBe(350);
      expect(thumb.w).toBe(300);
      expect(thumb.h).toBe(168);
      expect(thumb.y + thumb.h).toBeLessThanOrEqual(info.y);
      expect(info.y - (thumb.y + thumb.h)).toBe(18);
      expect(Math.abs(thumb.x + thumb.w / 2 - (card.x + card.w / 2))).toBeLessThanOrEqual(1);
      expect(info.w).toBe(300);
      expect(button.x).toBe(info.x);
      expect(button.w).toBe(info.w);
      expect(button.h).toBe(44);
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`4. ${width}px: no horizontal overflow; the card stays inside main`, async ({
        page,
      }) => {
        await open(page, url("default"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const main = await rect(page, "main");
        const card = await rect(page, CARD);
        expect(card.x).toBeGreaterThanOrEqual(main.x);
        expect(card.x + card.w).toBeLessThanOrEqual(main.x + main.w);
        const inner = await page
          .locator(CARD)
          .evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
        expect(inner.scroll).toBeLessThanOrEqual(inner.client);
        if (width === 320) {
          const thumb = await page.locator(THUMB).boundingBox();
          const innerWidth = await page.locator(CARD).evaluate((el) => {
            const style = getComputedStyle(el);
            return el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
          });
          if (!thumb) throw new Error("no thumbnail box");
          expect(thumb.width).toBeLessThanOrEqual(innerWidth + 0.5);
          expect(thumb.width).toBeLessThan(300);
          expect(Math.abs(thumb.height - (thumb.width * 168) / 300)).toBeLessThanOrEqual(1);
        }
      });
    }

    for (const width of [1440, 768, 390, 320]) {
      test(`5. long (${width}px): the title clamps at two lines, the course at one; no overflow`, async ({
        page,
      }) => {
        await open(page, url("long"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const titleBox = await page.locator(`${CARD} [data-cl-title]`).evaluate((el) => ({
          height: el.getBoundingClientRect().height,
          lineHeight: parseFloat(getComputedStyle(el).lineHeight),
          clipped: el.scrollHeight > el.clientHeight,
          text: el.textContent ?? "",
        }));
        expect(titleBox.height).toBeLessThanOrEqual(2 * titleBox.lineHeight + 0.5);
        expect(titleBox.clipped).toBe(true);
        // The full text stays in the DOM for screen readers.
        expect([...titleBox.text].length).toBe(140);
        const course = await courseLine(page);
        expect(Math.round(course.lineHeight)).toBe(Math.round(course.lineBoxHeight));
        // One line, truncated at the END of the LTR text (also in RTL): "CS201 — …" stays visible.
        expect(course.truncated).toBe(true);
        expectCourseAtInlineStart(course, dir);
        expect(course.firstChars.left).toBeGreaterThanOrEqual(course.text.left - 0.5);
        expect(course.firstChars.right).toBeLessThanOrEqual(course.text.right + 0.5);
        expect(course.lastChar.right).toBeGreaterThan(course.text.right);
        const card = await page
          .locator(CARD)
          .evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
        expect(card.scroll).toBeLessThanOrEqual(card.client);
        await expect(page.locator(`${CARD} [data-cl-progress]`)).toHaveText("7%");
      });
    }

    for (const width of [1440, 768, 390]) {
      test(`5. course line (${width}px): the short Figma course is whole and at the inline start`, async ({
        page,
      }) => {
        await open(page, url("default"), width);
        const course = await courseLine(page);
        expect(course.truncated).toBe(false);
        expectCourseAtInlineStart(course, dir);
        expect(course.firstChars.left).toBeGreaterThanOrEqual(course.text.left - 0.5);
        expect(course.lastChar.right).toBeLessThanOrEqual(course.text.right + 0.5);
        await expect(page.locator(`${CARD} [data-cl-course]`)).toHaveText(
          "CS201 — Data Structures",
        );
      });
    }

    test("6. minimal: no progress row, chip or duration row in the DOM", async ({ page }) => {
      await open(page, url("minimal"), 1440);
      await expect(page.locator(`${CARD} [data-cl-progress]`)).toHaveCount(0);
      await expect(page.locator(`${CARD} [role='progressbar']`)).toHaveCount(0);
      await expect(page.locator(`${CARD} [data-cl-duration]`)).toHaveCount(0);
      await expect(page.locator(`${CARD} [data-cl-course]`)).toHaveCount(0);
      // The chip is the only text the thumbnail can hold.
      await expect(page.locator(THUMB)).toHaveText("");
      await expect(page.locator(`${THUMB} img`)).toHaveCount(0);
      await expect(page.locator(`${THUMB} svg[data-icon='play']`)).toHaveCount(1);
      await expect(page.locator(ACTION)).toHaveCount(1);
    });

    test("image: the sample thumbnail covers the 300 × 168 tile", async ({ page }) => {
      await open(page, url("image"), 1440);
      const img = page.locator(`${THUMB} img`);
      await expect(img).toHaveCount(1);
      await expect(img).toHaveAttribute("alt", "");
      await expect
        .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .toBeGreaterThan(0);
      const thumb = await rect(page, THUMB);
      const box = await rect(page, `${THUMB} img`);
      expect(box).toEqual(thumb);
      expect(await img.evaluate((el) => getComputedStyle(el).objectFit)).toBe("cover");
    });

    test("7. keyboard: Tab from the banner lands on the action, with a 2px solid focus ring", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      // Clicking the banner text moves the sequential focus starting point there.
      await page.locator("[data-fixture-banner]").click();
      await page.keyboard.press("Tab");
      const button = page.locator(ACTION);
      await expect(button).toBeFocused();
      await expect(button).toHaveAccessibleName(action);
      const ring = await button.evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          focusVisible: el.matches(":focus-visible"),
          width: style.outlineWidth,
          style: style.outlineStyle,
          offset: style.outlineOffset,
        };
      });
      expect(ring).toEqual({ focusVisible: true, width: "2px", style: "solid", offset: "2px" });
      // The thumbnail and play disc are not focusable: the next Tab leaves the card.
      await page.keyboard.press("Tab");
      await expect(button).not.toBeFocused();
      expect(
        await page.evaluate(
          (selector) => document.querySelector(selector)?.contains(document.activeElement) ?? false,
          CARD,
        ),
      ).toBe(false);
    });

    test("8. action unavailable: aria-disabled, no navigation on click or Enter, not-allowed, no hover change", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      const button = page.locator(ACTION);
      await expect(button).toHaveCount(1);
      await expect(button).toHaveAttribute("aria-disabled", "true");
      await expect(button).toHaveAttribute("type", "button");
      await expect(page.locator(`${CARD} a`)).toHaveCount(0);
      const before = page.url();
      // aria-disabled: Playwright's actionability check treats it as disabled, so force the click.
      await button.click({ force: true });
      await button.press("Enter");
      expect(page.url()).toBe(before);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(button).toHaveCSS("cursor", "not-allowed");
      const background = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
      await button.hover({ force: true });
      expect(await button.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(background);
    });

    test("9. axe (WCAG 2.2 AA): no violations at 1440 and 390", async ({ page }) => {
      for (const variant of ["default", "image"]) {
        for (const width of [1440, 390]) {
          await open(page, url(variant), width);
          const results = await new AxeBuilder({ page })
            .withTags(WCAG_TAGS)
            .exclude("nextjs-portal")
            .exclude("[data-fixture-banner]")
            .analyze();
          expect(
            results.violations.map((v) => ({ id: v.id, target: v.nodes[0]?.target })),
            `${variant} ${width}`,
          ).toEqual([]);
        }
      }
    });
  });
}
