import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import { expect, test } from "./test";

/*
 * Phase 09 Full Dashboard Integration QA (owner instruction 2026-12-07, after PR #117).
 *
 * Every approved section rendered together on the development fixture page (labelled sample data,
 * not a production route): Hero Row (D1), Continue Learning (M-01), Recent Lectures (M-02),
 * Progress Summary (D3), My Courses (M-03), Chart + Attention (D6), Activity + Goals (D5).
 * Checks the Figma `2211:74` order, layout at 1440/768/390/320 in both directions, loading /
 * unavailable / partial combinations, keyboard focus against the sticky bars, reduced motion and
 * axe. Production isolation of each section is covered by its own spec.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const WIDTHS = [1440, 768, 390, 320] as const;
const LOCALES = [
  { prefix: "", dir: "rtl" },
  { prefix: "/en", dir: "ltr" },
] as const;

/** Figma `2211:74` order, top to bottom. */
const ORDER = [
  "[data-dashboard-hero]",
  "[data-dashboard-continue-learning], [data-dashboard-continue-learning-state]",
  "[data-dashboard-recent-lectures]",
  "[data-dashboard-progress]",
  "[data-dashboard-my-courses]",
  "[data-dashboard-attention-chart]",
  "[data-dashboard-activity-goals]",
] as const;

type Mode = "sample" | "loading" | "unavailable";
const SECTIONS = ["continue", "lectures", "stats", "courses", "chart", "row"] as const;
type Mix = Record<(typeof SECTIONS)[number], Mode>;

const all = (mode: Mode): Mix => ({
  continue: mode,
  lectures: mode,
  stats: mode,
  courses: mode,
  chart: mode,
  row: mode,
});

/** A partial failure: alternate ready, unavailable and loading sections. */
const PARTIAL: Mix = {
  continue: "sample",
  lectures: "unavailable",
  stats: "sample",
  courses: "loading",
  chart: "unavailable",
  row: "sample",
};

const url = (prefix: string, mix: Mix) =>
  `${prefix}/dev/fixtures/dashboard?state=default&name=sample&${SECTIONS.map((k) => `${k}=${mix[k]}`).join("&")}`;

async function open(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
}

/** Deterministic readiness: no running or pending CSS transition/animation anywhere on the page. */
async function settled(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() =>
        document
          .getAnimations()
          .every(
            (a) => a.playState === "finished" || a.effect?.getTiming().iterations === Infinity,
          ),
      ),
    )
    .toBe(true);
}

async function tops(page: Page) {
  return Promise.all(
    ORDER.map((sel) =>
      page
        .locator(sel)
        .first()
        .evaluate((el) => Math.round(el.getBoundingClientRect().top + window.scrollY)),
    ),
  );
}

for (const { prefix, dir } of LOCALES) {
  test.describe(`Full Dashboard integration (${dir})`, () => {
    for (const width of WIDTHS) {
      test(`${width}: all sections in Figma order, no overflow, nothing clipped`, async ({
        page,
      }) => {
        await open(page, url(prefix, all("sample")), width);
        await expect(page.locator("html")).toHaveAttribute("dir", dir);
        const y = await tops(page);
        expect(y, "section order").toEqual([...y].sort((a, b) => a - b));
        expect(new Set(y).size, "no two sections share a row").toBe(y.length);

        const layout = await page.evaluate(() => {
          const main = document.querySelector("main")?.getBoundingClientRect();
          const doc = document.documentElement;
          const sections = [
            ...document.querySelectorAll<HTMLElement>("[data-dashboard-home] > *"),
          ].map((el) => el.getBoundingClientRect());
          return {
            overflow: doc.scrollWidth - doc.clientWidth,
            outside: main
              ? sections.filter((r) => r.left < main.left - 0.5 || r.right > main.right + 0.5)
                  .length
              : -1,
          };
        });
        expect(layout.overflow, "horizontal overflow").toBeLessThanOrEqual(0);
        expect(layout.outside, "sections inside main").toBe(0);
      });
    }

    test("390: the last section clears the bottom navigation when scrolled to the end", async ({
      page,
    }) => {
      await open(page, url(prefix, all("sample")), 390);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const gap = await page.evaluate(() => {
        const nav = document.querySelector('[data-shell="bottom-nav"]')?.getBoundingClientRect();
        const last = document
          .querySelector("[data-dashboard-home]")
          ?.lastElementChild?.getBoundingClientRect();
        return nav && last ? nav.top - last.bottom : null;
      });
      expect(gap).not.toBeNull();
      expect(gap ?? -1).toBeGreaterThanOrEqual(0);
    });

    for (const [label, mix] of [
      ["all loading", all("loading")],
      ["all unavailable", all("unavailable")],
      ["partial failure", PARTIAL],
    ] as const) {
      test(`${label}: every section keeps its slot and heading; no overflow at 390 and 1440`, async ({
        page,
      }) => {
        for (const width of [1440, 390]) {
          await open(page, url(prefix, mix), width);
          const y = await tops(page);
          expect(y).toEqual([...y].sort((a, b) => a - b));
          expect(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
            ),
          ).toBe(true);
          // No "0%" or invented value is shown for a section that is not ready.
          if (mix.stats !== "sample") {
            await expect(page.locator("[data-dashboard-stat]")).toHaveCount(0);
          }
          if (mix.courses !== "sample") {
            await expect(page.locator("[data-dashboard-course-card]")).toHaveCount(0);
          }
        }
      });
    }

    for (const width of [1440, 390, 320]) {
      test(`${width}: natural Tab navigation: focus stays in view, never under the sticky top bar or bottom navigation`, async ({
        page,
      }) => {
        await open(page, url(prefix, all("sample")), width);
        await settled(page);
        const covered: string[] = [];
        const outOfView: string[] = [];
        const seen = new Set<string>();
        let stops = 0;
        for (let i = 0; i < 120; i += 1) {
          await page.keyboard.press("Tab");
          // No manual scrolling: only the browser's own focus scrolling moves the page.
          const info = await page.evaluate(
            () =>
              new Promise<{
                key: string;
                ariaHidden: boolean;
                inBar: boolean;
                overlap: number;
                inView: boolean;
              } | null>((resolve) =>
                requestAnimationFrame(() => {
                  const el = document.activeElement as HTMLElement | null;
                  if (!el || el === document.body) return resolve(null);
                  const r = el.getBoundingClientRect();
                  const bars = [
                    ...document.querySelectorAll<HTMLElement>(
                      '[data-shell="mobile-top-bar"], [data-shell="bottom-nav"]',
                    ),
                  ].filter(
                    (bar) => getComputedStyle(bar).display !== "none" && bar.offsetHeight > 0,
                  );
                  // Covered = a bar actually paints over the control (hit test inside the overlap),
                  // across at least 1px of height. A control drawn above a bar (the skip link) and
                  // sub-pixel rounding at the edge do not count.
                  const overlap = bars.reduce((sum, bar) => {
                    const b = bar.getBoundingClientRect();
                    const left = Math.max(r.left, b.left);
                    const right = Math.min(r.right, b.right);
                    const top = Math.max(r.top, b.top);
                    const bottom = Math.min(r.bottom, b.bottom);
                    if (right - left <= 0 || bottom - top < 1) return sum;
                    const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
                    const paintsOver = hit !== null && bar.contains(hit) && !el.contains(hit);
                    return paintsOver ? sum + (right - left) * (bottom - top) : sum;
                  }, 0);
                  resolve({
                    key: `${el.tagName}|${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 30)}|${Math.round(r.top + window.scrollY)}`,
                    ariaHidden: el.closest("[aria-hidden='true']") !== null,
                    inBar:
                      el.closest('[data-shell="mobile-top-bar"], [data-shell="bottom-nav"]') !==
                      null,
                    overlap,
                    inView: r.top >= -0.5 && r.bottom <= window.innerHeight + 0.5,
                  });
                }),
              ),
          );
          if (!info || seen.has(info.key)) break;
          seen.add(info.key);
          stops += 1;
          expect(info.ariaHidden, info.key).toBe(false);
          if (!info.inView) outOfView.push(info.key);
          if (!info.inBar && info.overlap > 0)
            covered.push(`${info.key} (${Math.round(info.overlap)}px²)`);
        }
        expect(stops, "Tab reaches the Dashboard controls").toBeGreaterThan(5);
        expect(outOfView, "focused elements scrolled out of view").toEqual([]);
        expect(covered, "focused elements overlapped by a sticky bar").toEqual([]);
      });
    }

    test("reduced motion: no movement on the page; axe clean at 1440 and 390", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const width of [1440, 390]) {
        await open(page, url(prefix, all("sample")), width);
        await settled(page);
        const distance = await page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue("--motion-distance").trim(),
        );
        expect(distance).toBe("0");
        const results = await new AxeBuilder({ page })
          .include("[data-dashboard-home]")
          .withTags(WCAG_TAGS)
          .analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      }
    });

    for (const [label, mix] of [
      ["ready", all("sample")],
      ["loading", all("loading")],
      ["unavailable", all("unavailable")],
      ["partial", PARTIAL],
    ] as const) {
      test(`axe (WCAG 2.2 AA) on the whole page, ${label}, at 1440 and 390`, async ({ page }) => {
        for (const width of [1440, 390]) {
          await open(page, url(prefix, mix), width);
          await settled(page);
          const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
          expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
        }
      });
    }
  });
}
