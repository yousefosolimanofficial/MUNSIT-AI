import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./test";

/*
 * Recent Lecture Row (Dashboard D2, package M-02; TEST-PLAN E2E groups 1–9). Figma: component set
 * `2482:1484`, `Size=Wide` `2482:1464` (1126 Desktop, 614 Tablet), `Size=Compact` `2482:1474`
 * (316 Mobile).
 *
 * Runs on the development fixture `/dev/fixtures/dashboard-recent-lecture-row` (not a route in
 * production), inside the Phase 05 shell, in Arabic (RTL) and English (LTR). The rows sit in a
 * fixture-only `<ul>` inside the shared `Card` `surface` `padding="md"`. The translation keys do not
 * exist yet (integration request), so the copy below is the contract's table.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FIXTURE = "/dev/fixtures/dashboard-recent-lecture-row";
const LOCALES = [
  {
    prefix: "",
    dir: "rtl",
    open: "فتح",
    statuses: ["قيد المعالجة", "جاهزة", "في الانتظار", "فشلت المعالجة"],
  },
  {
    prefix: "/en",
    dir: "ltr",
    open: "Open",
    statuses: ["Processing", "Ready", "Pending", "Failed"],
  },
] as const;

const ROW = "[data-dashboard-recent-lecture]";
const nth = (index: number) => `${ROW} >> nth=${index}`;

type Box = { x: number; y: number; w: number; h: number };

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

async function box(page: Page, selector: string): Promise<Box> {
  const b = await page.locator(selector).first().boundingBox();
  if (!b) throw new Error(`no box for ${selector}`);
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}

/** Boxes of one row's parts (index = row position in the list). */
async function parts(page: Page, index = 0) {
  const row = nth(index);
  return {
    row: await box(page, row),
    title: await box(page, `${row} >> [data-rl-title]`),
    badge: await box(page, `${row} >> [data-rl-status]`),
    date: await box(page, `${row} >> [data-rl-date]`),
    button: await box(page, `${row} >> [data-rl-open]`),
    course: await box(page, `${row} >> [data-rl-course]`),
  };
}

const centreY = (b: Box) => b.y + b.h / 2;
const right = (b: Box) => b.x + b.w;
const bottom = (b: Box) => b.y + b.h;

/** Wide: one line. Badge, date and button are vertically centred on the row (±1). */
function expectWide(p: Awaited<ReturnType<typeof parts>>, dir: string) {
  for (const part of [p.badge, p.date, p.button]) {
    expect(Math.abs(centreY(part) - centreY(p.row))).toBeLessThanOrEqual(1);
  }
  // The course sits under the title (title block), on the same side.
  expect(p.course.y).toBeGreaterThanOrEqual(bottom(p.title) - 0.5);
  // Order, inline start → end: title block · badge · date · button, gap 16.
  if (dir === "rtl") {
    expect(p.title.x).toBeGreaterThan(right(p.badge));
    expect(Math.round(p.badge.x - right(p.date))).toBe(16);
    expect(Math.round(p.date.x - right(p.button))).toBe(16);
    expect(Math.round(right(p.row) - right(p.title))).toBe(17);
    expect(Math.round(p.button.x - p.row.x)).toBe(17);
  } else {
    expect(right(p.title)).toBeLessThan(p.badge.x);
    expect(Math.round(p.date.x - right(p.badge))).toBe(16);
    expect(Math.round(p.button.x - right(p.date))).toBe(16);
    expect(Math.round(p.title.x - p.row.x)).toBe(17);
    expect(Math.round(right(p.row) - right(p.button))).toBe(17);
  }
}

/** Compact: title + badge on line 1, meta + button on line 2, row gap 10. */
function expectCompact(p: Awaited<ReturnType<typeof parts>>, dir: string) {
  // The badge's top is within line 1, and the button sits below the title.
  expect(p.badge.y).toBeLessThan(bottom(p.title));
  expect(p.button.y).toBeGreaterThanOrEqual(bottom(p.title));
  expect(p.course.y).toBeGreaterThanOrEqual(bottom(p.title));
  const line1Bottom = Math.max(bottom(p.title), bottom(p.badge));
  const line2Top = Math.min(p.course.y, p.button.y);
  expect(Math.round(line2Top - line1Bottom)).toBe(10);
  if (dir === "rtl") {
    expect(p.title.x).toBeGreaterThan(p.badge.x);
    expect(p.course.x).toBeGreaterThan(p.button.x);
    expect(Math.round(p.title.x - right(p.badge))).toBeGreaterThanOrEqual(10);
    expect(Math.round(right(p.row) - right(p.title))).toBe(17);
    expect(Math.round(p.badge.x - p.row.x)).toBe(17);
    expect(Math.round(p.button.x - p.row.x)).toBe(17);
  } else {
    expect(p.title.x).toBeLessThan(p.badge.x);
    expect(p.course.x).toBeLessThan(p.button.x);
    expect(Math.round(p.badge.x - right(p.title))).toBeGreaterThanOrEqual(10);
    expect(Math.round(p.title.x - p.row.x)).toBe(17);
    expect(Math.round(right(p.row) - right(p.badge))).toBe(17);
    expect(Math.round(right(p.row) - right(p.button))).toBe(17);
  }
}

for (const { prefix, dir, open: openLabel, statuses } of LOCALES) {
  const url = (variant: string) => `${prefix}${FIXTURE}?variant=${variant}`;

  test.describe(`Recent Lecture Row (${dir})`, () => {
    test("fixture: development only, noindex, banner, rows are li in a ul", async ({ page }) => {
      const response = await open(page, url("default"), 1440);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
      await expect(page.locator("[data-fixture-banner]")).toBeVisible();
      await expect(page.locator(`ul > li${ROW}`)).toHaveCount(3);
      await expect(page.locator(ROW).first()).toHaveAttribute("data-size", "auto");
    });

    test("1. 1440 default: Wide rows, title block at the inline start, button at the end", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      for (const index of [0, 1, 2]) {
        const p = await parts(page, index);
        expect(Math.round(p.row.w)).toBe(1126);
        expectWide(p, dir);
      }
    });

    test("2. 1440: row height = button height + 26 (70 with the shared 44 Button)", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      for (const index of [0, 1, 2]) {
        const p = await parts(page, index);
        expect(Math.round(p.button.h)).toBe(44);
        expect(Math.round(p.row.h)).toBe(Math.round(p.button.h) + 26);
        expect(Math.round(p.badge.h)).toBe(30);
      }
      // Rows are 10 apart inside the fixture list.
      const first = await box(page, nth(0));
      const second = await box(page, nth(1));
      expect(Math.round(second.y - bottom(first))).toBe(10);
    });

    test("3. 768: Wide at 614; badge, date and button widths unchanged from 1440", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      const wide = await Promise.all([0, 1, 2].map((index) => parts(page, index)));
      await open(page, url("default"), 768);
      for (const index of [0, 1, 2]) {
        const p = await parts(page, index);
        const ref = wide[index];
        if (!ref) throw new Error("missing 1440 reference");
        expect(Math.round(p.row.w)).toBe(614);
        expectWide(p, dir);
        expect(Math.round(p.badge.w)).toBe(Math.round(ref.badge.w));
        expect(Math.round(p.date.w)).toBe(Math.round(ref.date.w));
        expect(Math.round(p.button.w)).toBe(Math.round(ref.button.w));
        expect(Math.round(p.row.h)).toBe(70);
      }
    });

    test("4. 390: Compact rows (316), badge on line 1, button below the title", async ({
      page,
    }) => {
      await open(page, url("default"), 390);
      for (const index of [0, 1, 2]) {
        const p = await parts(page, index);
        expect(Math.round(p.row.w)).toBe(316);
        expectCompact(p, dir);
      }
    });

    test("forced sizes: `compact` at 1440 and `wide` at 768 ignore the breakpoint", async ({
      page,
    }) => {
      await open(page, url("compact"), 1440);
      await expect(page.locator(ROW).first()).toHaveAttribute("data-size", "compact");
      expectCompact(await parts(page, 0), dir);
      await open(page, url("wide"), 768);
      await expect(page.locator(ROW).first()).toHaveAttribute("data-size", "wide");
      expectWide(await parts(page, 0), dir);
      await open(page, url("wide"), 1440);
      expectWide(await parts(page, 0), dir);
    });

    test("statuses: the four shared badges, each with its own colour", async ({ page }) => {
      await open(page, url("statuses"), 1440);
      const badges = page.locator(`${ROW} [data-rl-status]`);
      await expect(badges).toHaveText([...statuses]);
      const colours = await badges.evaluateAll((elements) =>
        elements.map((el) => getComputedStyle(el).color),
      );
      expect(new Set(colours).size).toBe(4);
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`5. ${width}px: no horizontal overflow; badge and button keep their 1440 widths`, async ({
        page,
      }) => {
        await open(page, url("default"), 1440);
        const ref = await parts(page, 0);
        await open(page, url("default"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const main = await box(page, "main");
        for (const index of [0, 1, 2]) {
          const p = await parts(page, index);
          expect(p.row.x).toBeGreaterThanOrEqual(main.x - 0.5);
          expect(right(p.row)).toBeLessThanOrEqual(right(main) + 0.5);
          // Badge, date and button never spill out of the row.
          for (const part of [p.badge, p.button, p.title]) {
            expect(part.x).toBeGreaterThanOrEqual(p.row.x);
            expect(right(part)).toBeLessThanOrEqual(right(p.row) + 0.5);
          }
        }
        const p = await parts(page, 0);
        expect(Math.round(p.badge.w)).toBe(Math.round(ref.badge.w));
        expect(Math.round(p.button.w)).toBe(Math.round(ref.button.w));
        expect(Math.round(p.badge.h)).toBe(30);
        expect(Math.round(p.button.h)).toBe(44);
        const inner = await page
          .locator(ROW)
          .evaluateAll((rows) => rows.every((row) => row.scrollWidth <= row.clientWidth));
        expect(inner).toBe(true);
      });
    }

    for (const width of [1440, 768, 390, 320]) {
      test(`6. long (${width}px): titles clamp at 2 × 22; no overflow; no empty meta`, async ({
        page,
      }) => {
        await open(page, url("long"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const titles = await page.locator(`${ROW} [data-rl-title]`).evaluateAll((elements) =>
          elements.map((el) => ({
            height: el.getBoundingClientRect().height,
            lineHeight: parseFloat(getComputedStyle(el).lineHeight),
            clipped: el.scrollHeight > el.clientHeight + 0.5,
            length: [...(el.textContent ?? "")].length,
          })),
        );
        for (const title of titles.slice(0, 2)) {
          expect(title.lineHeight).toBe(22);
          expect(title.height).toBeLessThanOrEqual(2 * 22 + 0.5);
          // At 1440 the 1126-wide row fits 140 characters in two lines; from 768 down the clamp
          // must cut the text.
          if (width <= 768) expect(title.clipped).toBe(true);
          // The full text stays in the DOM.
          expect(title.length).toBe(140);
        }
        // The third row has neither course nor date: no <time>, no separator text.
        const third = page.locator(ROW).nth(2);
        await expect(third.locator("time")).toHaveCount(0);
        await expect(third.locator("[data-rl-course]")).toHaveCount(0);
        expect(await third.textContent()).not.toContain("·");
        if (width >= 720) {
          // Wide without a course: the title is vertically centred, the row is still 70.
          const row = await box(page, nth(2));
          const title = await box(page, `${nth(2)} >> [data-rl-title]`);
          expect(Math.round(row.h)).toBe(70);
          expect(Math.abs(centreY(title) - centreY(row))).toBeLessThanOrEqual(1);
        }
        const inner = await page
          .locator(ROW)
          .evaluateAll((rows) => rows.every((row) => row.scrollWidth <= row.clientWidth));
        expect(inner).toBe(true);
        // The long course: Wide = one line, cut at the END (its start "CS201" stays visible);
        // Compact = part of the meta text, at most two lines.
        const course = await page
          .locator(ROW)
          .first()
          .evaluate((row) => {
            const line = row.querySelector<HTMLElement>("[data-rl-course]");
            const bdi = line?.querySelector("bdi");
            const text = bdi?.firstChild;
            if (!line || !bdi || !text) throw new Error("no course");
            const range = document.createRange();
            range.setStart(text, 0);
            range.setEnd(text, 5);
            const first = range.getBoundingClientRect();
            const meta = line.parentElement;
            return {
              size: row.getBoundingClientRect().width >= 600 ? "wide" : "compact",
              bdi: bdi.getBoundingClientRect(),
              first: { left: first.left, right: first.right },
              truncated: bdi.scrollWidth > bdi.clientWidth,
              metaHeight: meta?.getBoundingClientRect().height ?? 0,
              metaLineHeight: parseFloat(getComputedStyle(meta ?? line).lineHeight),
            };
          });
        if (width >= 720) {
          // At 1440 the long course still fits the title column; at 768 it must be cut.
          if (width === 768) expect(course.truncated).toBe(true);
          expect(course.first.left).toBeGreaterThanOrEqual(course.bdi.left - 0.5);
          expect(course.first.right).toBeLessThanOrEqual(course.bdi.right + 0.5);
        } else {
          expect(course.metaHeight).toBeLessThanOrEqual(2 * course.metaLineHeight + 0.5);
        }
      });
    }

    test("7. keyboard: Tab visits the three open buttons in DOM order, with a visible focus ring", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      // Clicking the banner text moves the sequential focus starting point there.
      await page.locator("[data-fixture-banner]").click();
      const buttons = page.locator(`${ROW} [data-rl-open]`);
      await expect(buttons).toHaveCount(3);
      for (const index of [0, 1, 2]) {
        await page.keyboard.press("Tab");
        const button = buttons.nth(index);
        await expect(button).toBeFocused();
        await expect(button).toHaveAccessibleName(openLabel);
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
      }
      // The rows themselves are not focusable: the next Tab leaves the list.
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(() =>
          document.activeElement?.closest("ul")?.contains(document.activeElement),
        ),
      ).not.toBe(true);
    });

    test("8. buttons: aria-disabled, described by the title, inert, not-allowed, no hover change", async ({
      page,
    }) => {
      await open(page, url("default"), 1440);
      const buttons = page.locator(`${ROW} [data-rl-open]`);
      await expect(page.locator(`${ROW} a`)).toHaveCount(0);
      const titles = await page.locator(`${ROW} [data-rl-title]`).allTextContents();
      for (const index of [0, 1, 2]) {
        const button = buttons.nth(index);
        await expect(button).toHaveAttribute("aria-disabled", "true");
        await expect(button).toHaveAttribute("type", "button");
        await expect(button).toHaveAccessibleDescription(titles[index] ?? "");
        const before = page.url();
        // aria-disabled: Playwright's actionability check treats it as disabled, so force the click.
        await button.click({ force: true });
        await button.press("Enter");
        expect(page.url()).toBe(before);
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(button).toHaveCSS("cursor", "not-allowed");
        const look = () =>
          button.evaluate((el) => {
            const style = getComputedStyle(el);
            return [style.backgroundColor, style.borderColor, style.color].join("|");
          });
        const idle = await look();
        await button.hover({ force: true });
        expect(await look()).toBe(idle);
      }
    });

    test("9. axe (WCAG 2.2 AA): no violations at 1440 and 390", async ({ page }) => {
      for (const variant of ["default", "statuses", "long"]) {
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
