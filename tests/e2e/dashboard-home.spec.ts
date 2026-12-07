import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import arDashboard from "../../src/i18n/messages/ar/dashboard.json" with { type: "json" };
import enDashboard from "../../src/i18n/messages/en/dashboard.json" with { type: "json" };
import arNav from "../../src/i18n/messages/ar/nav.json" with { type: "json" };
import enNav from "../../src/i18n/messages/en/nav.json" with { type: "json" };
import { expect, test } from "./test";

/*
 * Dashboard D1: Home Foundation and First-Time UI (owner approval 2026-12-04; design-values §18).
 *
 * - `/dashboard` has no data source: the `unavailable` state (approved static UI). It never shows
 *   the First-Time state, statistics or lecture data, and makes no API request (the development
 *   BFF is not configured in E2E, so the greeting has no name).
 * - The First-Time and named-greeting looks are presentation fixtures on
 *   `/dev/fixtures/dashboard` (not a route in production).
 * - The shell (Sidebar, Rail, Top Bars, bottom navigation) is the Phase 05 shell, unchanged.
 */

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FIXTURE = "/dev/fixtures/dashboard";
const LOCALES = [
  { prefix: "", dir: "rtl", copy: arDashboard, nav: arNav },
  { prefix: "/en", dir: "ltr", copy: enDashboard, nav: enNav },
] as const;

async function open(page: Page, path: string, width: number) {
  await page.setViewportSize({ width, height: 900 });
  const response = await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  return response;
}

function trackApiRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/")) urls.push(request.url());
  });
  return urls;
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

for (const { prefix, dir, copy, nav } of LOCALES) {
  test.describe(`Dashboard route (${dir})`, () => {
    test("unavailable state: hero row only, no first-time, no data, no API request", async ({
      page,
    }) => {
      const api = trackApiRequests(page);
      const response = await open(page, `${prefix}/dashboard`, 1440);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page).toHaveTitle(new RegExp(`^${nav.destinations.dashboard}`));
      await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/);
      const home = page.locator("[data-dashboard-home]");
      await expect(home).toHaveAttribute("data-dashboard-home", "unavailable");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(copy.hero.greetingNoName);
      // D1-3: the neutral subtitle; the Figma progress subtitle needs confirmed data.
      await expect(page.getByText(copy.hero.subtitleUnavailable)).toBeVisible();
      await expect(page.getByText(copy.hero.subtitle)).toHaveCount(0);
      // D1-4: the non-blocking notice below the Hero row, with no action.
      const notice = page.locator("[data-dashboard-unavailable-notice]");
      await expect(notice.getByRole("status")).toHaveText(copy.unavailableNotice);
      await expect(notice.getByRole("button")).toHaveCount(0);
      expect((await rect(page, "[data-dashboard-unavailable-notice]")).y).toBeGreaterThan(
        (await rect(page, "[data-dashboard-hero]")).y,
      );
      await expect(page.getByText(copy.motivation.text)).toBeVisible();
      await expect(page.locator("[data-dashboard-first-time]")).toHaveCount(0);
      await expect(page.getByText(copy.firstTime.title)).toHaveCount(0);
      await page.waitForTimeout(300);
      expect(api).toEqual([]);
    });

    test("Upload is unavailable: aria-disabled, no navigation, no dialog", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      const upload = page.locator("[data-dashboard-upload]");
      await expect(upload).toHaveAttribute("aria-disabled", "true");
      await expect(upload).toHaveAccessibleName(new RegExp(copy.quickActions.upload.title));
      const before = page.url();
      // aria-disabled: Playwright's actionability check treats it as disabled, so force the click.
      await upload.click({ force: true });
      await upload.press("Enter");
      expect(page.url()).toBe(before);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      // D1-6: it does not look clickable.
      expect(await upload.evaluate((el) => getComputedStyle(el).cursor)).toBe("not-allowed");
    });

    test("the home destination stays active (shell unchanged)", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator("nav a[aria-current='page']:visible")).toHaveText(
        nav.destinations.dashboard,
      );
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}px: no horizontal overflow, hero row inside main`, async ({ page }) => {
        await open(page, `${prefix}/dashboard`, width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const main = await rect(page, "main");
        const hero = await rect(page, "[data-dashboard-hero]");
        expect(hero.x).toBeGreaterThanOrEqual(main.x);
        expect(hero.x + hero.w).toBeLessThanOrEqual(main.x + main.w);
      });
    }

    test("axe (WCAG 2.2 AA): route at 1440 and 390", async ({ page }) => {
      for (const width of [1440, 390]) {
        await open(page, `${prefix}/dashboard`, width);
        const results = await new AxeBuilder({ page })
          .withTags(WCAG_TAGS)
          .exclude("nextjs-portal")
          .analyze();
        expect(results.violations.map((v) => ({ id: v.id, target: v.nodes[0]?.target }))).toEqual(
          [],
        );
      }
    });
  });

  test.describe(`Dashboard geometry (${dir}, Figma 2211:74 / 2224:372 / 2238:741)`, () => {
    test("Desktop 1440: hero 840 × 224 at the inline start, Quick Actions 300 at the end", async ({
      page,
    }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      const hero = await rect(page, "[data-dashboard-hero]");
      const actions = await rect(page, "[data-dashboard-quick-actions]");
      const upload = await rect(page, "[data-dashboard-upload]");
      const motivation = await rect(page, "[data-dashboard-motivation]");
      expect(hero.w).toBe(840);
      expect(actions.w).toBe(300);
      expect(hero.h).toBe(actions.h);
      // Figma heights, in both locales (D1-5: the English motivation line fits two lines).
      expect(hero.h).toBe(224);
      expect(upload.h).toBe(102);
      expect(motivation.h).toBe(102);
      expect(motivation.y - (upload.y + upload.h)).toBe(20);
      // RTL: the hero is on the right; LTR: on the left.
      if (dir === "rtl") expect(hero.x).toBeGreaterThan(actions.x);
      else expect(hero.x).toBeLessThan(actions.x);
      expect(Math.abs(hero.y - actions.y)).toBeLessThanOrEqual(1);
    });

    test("Tablet 768: hero 648 × 208, then two equal cards in one row", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 768);
      const hero = await rect(page, "[data-dashboard-hero]");
      const upload = await rect(page, "[data-dashboard-upload]");
      const motivation = await rect(page, "[data-dashboard-motivation]");
      expect(hero.w).toBe(648);
      expect(hero.h).toBe(208);
      expect(upload.y - (hero.y + hero.h)).toBe(20);
      expect(upload.y).toBe(motivation.y);
      // Figma 2224:419: Upload at the inline end (left in RTL, right in LTR).
      if (dir === "rtl") expect(upload.x).toBeLessThan(motivation.x);
      else expect(upload.x).toBeGreaterThan(motivation.x);
      // Figma draws 315 / 313 (the bordered card is 2 px narrower): equal flex shares.
      expect(Math.abs(upload.w - motivation.w)).toBeLessThanOrEqual(2);
      expect(upload.h).toBe(motivation.h);
      // Figma height, in both locales (D1-5).
      expect(upload.h).toBe(102);
    });

    test("Mobile 390: hero 350 × 128, Upload 84, Motivation 100, stacked with gap 20", async ({
      page,
    }) => {
      await open(page, `${prefix}/dashboard`, 390);
      const hero = await rect(page, "[data-dashboard-hero]");
      const upload = await rect(page, "[data-dashboard-upload]");
      const motivation = await rect(page, "[data-dashboard-motivation]");
      const visual = await rect(page, "[data-dashboard-hero-visual]");
      expect(hero.w).toBe(350);
      expect(hero.h).toBe(128);
      expect(visual.w).toBe(116);
      expect(upload.w).toBe(350);
      expect(upload.h).toBe(84);
      expect(motivation.h).toBe(100);
      expect(upload.y - (hero.y + hero.h)).toBe(20);
      expect(motivation.y - (upload.y + upload.h)).toBe(20);
    });
  });

  test.describe(`Dashboard fixtures (${dir})`, () => {
    test("first-time: full-width hero with the First-Time subtitle and the empty state", async ({
      page,
    }) => {
      await open(page, `${prefix}${FIXTURE}?state=first-time`, 1440);
      await expect(page.locator("[data-dashboard-home]")).toHaveAttribute(
        "data-dashboard-home",
        "first-time",
      );
      await expect(page.getByText(copy.hero.subtitleFirstTime)).toBeVisible();
      await expect(page.locator("[data-dashboard-quick-actions]")).toHaveCount(0);
      // D1-4: never the data-unavailable notice for First-Time.
      await expect(page.locator("[data-dashboard-unavailable-notice]")).toHaveCount(0);
      const empty = page.locator("[data-dashboard-first-time]");
      await expect(empty.getByRole("heading", { level: 2 })).toHaveText(copy.firstTime.title);
      for (const name of [copy.firstTime.addFirst, copy.firstTime.record]) {
        const button = empty.getByRole("button", { name });
        await expect(button).toHaveAttribute("aria-disabled", "true");
        // D1-6: not-allowed cursor, and hovering changes nothing.
        await expect(button).toHaveCSS("cursor", "not-allowed");
        const before = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
        await button.hover({ force: true });
        expect(await button.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(before);
      }
      const hero = await rect(page, "[data-dashboard-hero]");
      const box = await rect(page, "[data-dashboard-first-time] > div");
      expect(hero.w).toBe(1160);
      expect(box.w).toBe(1160);
    });

    test("first-time Mobile 390: Title M, actions stacked at full width", async ({ page }) => {
      await open(page, `${prefix}${FIXTURE}?state=first-time`, 390);
      const empty = page.locator("[data-dashboard-first-time]");
      const title = empty.getByRole("heading", { level: 2 });
      expect(await title.evaluate((el) => getComputedStyle(el).fontSize)).toBe("20px");
      const add = await rect(page, "[data-dashboard-first-upload]");
      const record = await rect(page, "[data-dashboard-first-record]");
      expect(add.w).toBe(308);
      expect(record.w).toBe(308);
      expect(record.y - (add.y + add.h)).toBe(12);
      expect(await noHorizontalOverflow(page)).toBe(true);
    });

    for (const width of [320, 390]) {
      test(`first-time ${width}px: the whole card scrolls clear of the bottom navigation`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 700 });
        await page.goto(`${prefix}${FIXTURE}?state=first-time`);
        await page.evaluate(() => document.fonts.ready);
        // Scroll to the end of the page, as a user would.
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const card = await page.locator("[data-dashboard-first-time] > div").boundingBox();
        const bar = await page.locator('[data-shell="bottom-nav"]').boundingBox();
        if (!card || !bar) throw new Error("no box for the card or the bottom navigation");
        // The fixed bar sits at the bottom of the viewport, and the card ends above it.
        expect(Math.round(bar.y + bar.height)).toBe(700);
        expect(card.y + card.height).toBeLessThanOrEqual(bar.y);
      });
    }

    test("default (isolated preview): the Figma subtitle and no notice", async ({ page }) => {
      await open(page, `${prefix}${FIXTURE}?state=default`, 1440);
      await expect(page.getByText(copy.hero.subtitle)).toBeVisible();
      await expect(page.locator("[data-dashboard-unavailable-notice]")).toHaveCount(0);
    });

    test("sample name (labelled fixture): the named greeting", async ({ page }) => {
      await open(page, `${prefix}${FIXTURE}?name=sample`, 1440);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        copy.hero.greeting.replace("{name}", dir === "rtl" ? "أحمد" : "Ahmed"),
      );
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}px first-time: no horizontal overflow`, async ({ page }) => {
        await open(page, `${prefix}${FIXTURE}?state=first-time`, width);
        expect(await noHorizontalOverflow(page)).toBe(true);
      });
    }

    test("axe (WCAG 2.2 AA): first-time at 1440 and 390", async ({ page }) => {
      for (const width of [1440, 390]) {
        await open(page, `${prefix}${FIXTURE}?state=first-time`, width);
        const results = await new AxeBuilder({ page })
          .withTags(WCAG_TAGS)
          .exclude("nextjs-portal")
          .exclude("[data-dashboard-fixture-banner]")
          .analyze();
        expect(results.violations.map((v) => ({ id: v.id, target: v.nodes[0]?.target }))).toEqual(
          [],
        );
      }
    });
  });
}

/*
 * Dashboard D3: Progress Summary and Statistic Cards (Figma 2219:149 / 2224:475 / 2238:823).
 * Production shows no statistics (no contract); the sample, loading and unavailable looks are on
 * the labelled fixture (`?stats=`). Card widths are Figma's at 1440 and 768; Mobile checks the
 * 2 × 2 grid and gap, since a desktop browser's classic scrollbar narrows the 390 viewport.
 */
for (const { prefix, dir, copy } of LOCALES) {
  test.describe(`Dashboard Progress Summary (${dir})`, () => {
    const fixture = (stats: string) => `${prefix}${FIXTURE}?state=default&stats=${stats}`;
    const cards = (page: Page) =>
      page.locator("[data-dashboard-stat], [data-dashboard-stat-skeleton]").evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return {
            x: Math.round(r.x),
            y: Math.round(r.y),
            w: Math.round(r.width),
            h: Math.round(r.height),
          };
        }),
      );

    test("production route: no Progress Summary and no numbers", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator("[data-dashboard-progress]")).toHaveCount(0);
      await expect(page.getByText(copy.progress.title)).toHaveCount(0);
    });

    test("1440: one row of four 275 × 144 cards, gap 20, Figma order from the inline start", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const section = page.getByRole("region", { name: copy.progress.title });
      await expect(section.getByRole("listitem")).toHaveCount(4);
      const c = await cards(page);
      expect(c.map((r) => [r.w, r.h])).toEqual(Array(4).fill([275, 144]));
      expect(new Set(c.map((r) => r.y)).size).toBe(1);
      const ordered = dir === "rtl" ? [...c].reverse() : c;
      for (let i = 1; i < 4; i++) {
        const prev = ordered[i - 1];
        const cur = ordered[i];
        if (!prev || !cur) throw new Error("missing card");
        expect(cur.x - (prev.x + prev.w)).toBe(20);
      }
      const first = c[0];
      if (!first) throw new Error("missing card");
      expect(dir === "rtl" ? first.x > (c[3]?.x ?? 0) : first.x < (c[3]?.x ?? 0)).toBe(true);
      await expect(section.getByText(copy.progress.labels.lecturesStudied)).toBeVisible();
    });

    test("768: 2 × 2 grid of 314 × 144 cards, gap 20", async ({ page }) => {
      await open(page, fixture("sample"), 768);
      const c = await cards(page);
      expect(c.map((r) => [r.w, r.h])).toEqual(Array(4).fill([314, 144]));
      const [a, b, d] = c;
      if (!a || !b || !d) throw new Error("missing card");
      expect(Math.abs(a.x - b.x) - 314).toBe(20);
      expect(d.y - a.y - 144).toBe(20);
    });

    for (const width of [390, 320]) {
      test(`${width}: 2 × 2 grid, gap 12, labels never truncated, no overflow`, async ({
        page,
      }) => {
        await open(page, fixture("sample"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const c = await cards(page);
        const [a, b] = c;
        if (!a || !b) throw new Error("missing card");
        expect(a.y).toBe(b.y);
        expect(Math.abs(a.x - b.x) - a.w).toBe(12);
        const clipped = await page
          .locator("[data-dashboard-stat] *")
          .evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
        expect(clipped).toBe(0);
      });
    }

    test("loading: skeletons at the loaded geometry (no layout shift)", async ({ page }) => {
      await open(page, fixture("sample"), 1440);
      const loaded = await cards(page);
      await open(page, fixture("loading"), 1440);
      await expect(page.locator("[aria-busy='true'] [data-dashboard-stat-skeleton]")).toHaveCount(
        4,
      );
      expect(await cards(page)).toEqual(loaded);
    });

    test("unavailable: the approved message, no values", async ({ page }) => {
      await open(page, fixture("unavailable"), 1440);
      const section = page.locator("[data-dashboard-progress='unavailable']");
      await expect(section.getByRole("status")).toHaveText(copy.unavailableNotice);
      await expect(section.locator("[data-dashboard-stat]")).toHaveCount(0);
    });

    test("hover: lifts 4 inside the reserved space; the row does not move", async ({ page }) => {
      await open(page, fixture("sample"), 1440);
      const li = page.locator("[data-dashboard-stat]").first();
      const before = await li.boundingBox();
      await li.hover();
      await expect
        .poll(() =>
          li.evaluate((el) => getComputedStyle(el.firstElementChild as Element).translate),
        )
        .toBe("0px -4px");
      expect(await li.boundingBox()).toEqual(before);
    });

    test("axe (WCAG 2.2 AA): sample, loading and unavailable at 1440 and 390", async ({ page }) => {
      for (const stats of ["sample", "loading", "unavailable"]) {
        for (const width of [1440, 390]) {
          await open(page, fixture(stats), width);
          const results = await new AxeBuilder({ page })
            .include("[data-dashboard-progress]")
            .withTags(WCAG_TAGS)
            .analyze();
          expect(results.violations.map((v) => v.id)).toEqual([]);
        }
      }
    });
  });
}

/*
 * Dashboard D5: Recent Activity and Upcoming Goals (Figma 2220:338 / 2224:544 / 2238:892).
 * Production shows neither card (no contract); the sample, loading and unavailable looks are on
 * the labelled fixture (`?row=`). Widths at 768 and 390 follow the main column (a desktop browser's
 * classic scrollbar narrows it), so those checks use the column, not Figma's fixed numbers.
 */
for (const { prefix, dir, copy } of LOCALES) {
  test.describe(`Dashboard Activity + Goals (${dir})`, () => {
    const fixture = (row: string) => `${prefix}${FIXTURE}?state=default&row=${row}`;
    const ACTIVITY = "[data-dashboard-activity]";
    const GOALS = "[data-dashboard-goals]";

    test("production route: no activity and no goals", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator(`${ACTIVITY}, ${GOALS}`)).toHaveCount(0);
      await expect(page.getByText(copy.activity.title)).toHaveCount(0);
      await expect(page.getByText(copy.goals.title)).toHaveCount(0);
    });

    test("1440: one row, Activity 640 at the inline start, Goals 500, both 374 high", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const activity = await rect(page, ACTIVITY);
      const goals = await rect(page, GOALS);
      expect([activity.w, activity.h, goals.w, goals.h]).toEqual([640, 374, 500, 374]);
      expect(activity.y).toBe(goals.y);
      expect(dir === "rtl" ? activity.x > goals.x : activity.x < goals.x).toBe(true);
      const gap =
        dir === "rtl" ? activity.x - (goals.x + goals.w) : goals.x - (activity.x + activity.w);
      expect(gap).toBe(20);
      const items = await page
        .locator("[data-dashboard-activity-item]")
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
      expect(items).toEqual([76, 76, 76, 58]);
      await expect(page.locator(`${GOALS} img`)).toBeVisible();
    });

    for (const width of [768, 390]) {
      test(`${width}: stacked (Activity first), 374 + 282, gap 20`, async ({ page }) => {
        await open(page, fixture("sample"), width);
        const activity = await rect(page, ACTIVITY);
        const goals = await rect(page, GOALS);
        // Figma heights with the Arabic copy; longer English wraps and grows (content-driven).
        if (dir === "rtl") expect([activity.h, goals.h]).toEqual([374, 282]);
        else expect(activity.h).toBeGreaterThanOrEqual(374);
        expect(goals.y - (activity.y + activity.h)).toBe(20);
        expect(goals.w).toBe(activity.w);
        await expect(page.locator(`${GOALS} img`)).toBeVisible({ visible: width >= 768 });
      });
    }

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}: no horizontal overflow, nothing clipped`, async ({ page }) => {
        await open(page, fixture("sample"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const clipped = await page.locator(`${ACTIVITY} *, ${GOALS} *`).evaluateAll(
          (els) =>
            // Visually hidden status text (sr-only) is clipped by design.
            els.filter(
              (el) => !el.classList.contains("sr-only") && el.scrollWidth > el.clientWidth + 1,
            ).length,
        );
        expect(clipped).toBe(0);
      });
    }

    test("goals: derived 1 / 4 chip; status read with each goal, never operable; no tab stops", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const goals = page.getByRole("region", { name: copy.goals.title });
      await expect(goals.locator("[data-dashboard-goals-progress]")).toHaveText("1 / 4");
      // Status is informational: read with each goal, no control or interactive role.
      const items = goals.getByRole("listitem");
      await expect(items).toHaveCount(4);
      await expect(items.nth(1).locator("[data-dashboard-goal-status]")).toHaveText(
        copy.goals.status.done,
      );
      await expect(items.nth(0).locator("[data-dashboard-goal-status]")).toHaveText(
        copy.goals.status.open,
      );
      await expect(goals.locator("input, label, button, a, [role='checkbox']")).toHaveCount(0);
      // Visually hidden, so the 24 indicator and the label keep the Figma layout.
      const statusBox = await items.nth(1).locator("[data-dashboard-goal-status]").boundingBox();
      expect((statusBox?.width ?? 0) <= 1).toBe(true);
      expect(
        await items.nth(1).evaluate((el) => Math.round(el.getBoundingClientRect().height)),
      ).toBe(44);
      // Keyboard: nothing in the row is a tab stop (disabled inputs are skipped by Tab).
      const tabStops = await page
        .locator("[data-dashboard-activity-goals] *")
        .evaluateAll(
          (els) =>
            els.filter(
              (el) =>
                (el as HTMLElement).tabIndex >= 0 &&
                !(el as HTMLInputElement).disabled &&
                getComputedStyle(el).display !== "none",
            ).length,
        );
      expect(tabStops).toBe(0);
    });

    test("loading and unavailable: no items, no counts", async ({ page }) => {
      await open(page, fixture("loading"), 1440);
      await expect(page.locator(`${ACTIVITY} [aria-busy='true']`)).toHaveCount(1);
      await expect(page.locator(`${GOALS} [aria-busy='true']`)).toHaveCount(1);
      await expect(
        page.locator("[data-dashboard-activity-item], [data-dashboard-goal]"),
      ).toHaveCount(0);
      await open(page, fixture("unavailable"), 1440);
      await expect(page.locator(`${ACTIVITY} [role='status']`)).toHaveText(copy.unavailableNotice);
      await expect(page.locator(`${GOALS} [role='status']`)).toHaveText(copy.unavailableNotice);
      await expect(page.locator("[data-dashboard-goals-progress]")).toHaveCount(0);
    });

    test("axe (WCAG 2.2 AA): sample, loading and unavailable at 1440 and 390", async ({ page }) => {
      for (const row of ["sample", "loading", "unavailable"]) {
        for (const width of [1440, 390]) {
          await open(page, fixture(row), width);
          const results = await new AxeBuilder({ page })
            .include("[data-dashboard-activity-goals]")
            .withTags(WCAG_TAGS)
            .analyze();
          expect(results.violations.map((v) => v.id)).toEqual([]);
        }
      }
    });
  });
}

/*
 * Dashboard D6: Needs Attention and Performance Chart (Figma 2220:270 / 2224:491 / 2238:839).
 * Production shows neither card (no contract); the sample, loading and unavailable looks are on the
 * labelled fixture (`?chart=`). Time runs left to right in both locales (owner decision).
 */
for (const { prefix, dir, copy } of LOCALES) {
  test.describe(`Dashboard Needs Attention + Performance Chart (${dir})`, () => {
    const fixture = (chart: string, extra = "") =>
      `${prefix}${FIXTURE}?state=default&chart=${chart}${extra}`;
    const ATTENTION = "[data-dashboard-attention]";
    const CHART = "[data-dashboard-performance]";
    const PLOT = "[data-dashboard-chart-plot]";
    const TIP = "[data-dashboard-chart-tooltip]";

    test("production route: no topics, no series, no Smart Review", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator(`${ATTENTION}, ${CHART}`)).toHaveCount(0);
      await expect(page.getByText(copy.attention.title)).toHaveCount(0);
      await expect(page.getByText(copy.performance.title)).toHaveCount(0);
      await expect(page.getByText("AVL Rotations")).toHaveCount(0);
      await expect(page.locator("[data-dashboard-smart-review]")).toHaveCount(0);
    });

    test("1440: one row, Needs Attention 540 at the inline start, equal heights, gap 20", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const attention = await rect(page, ATTENTION);
      const chart = await rect(page, CHART);
      expect(attention.w).toBe(540);
      expect(attention.h).toBe(chart.h);
      expect(attention.y).toBe(chart.y);
      expect(dir === "rtl" ? attention.x > chart.x : attention.x < chart.x).toBe(true);
      const gap =
        dir === "rtl" ? attention.x - (chart.x + chart.w) : chart.x - (attention.x + attention.w);
      expect(gap).toBe(20);
      const main = await rect(page, "[data-dashboard-attention-chart]");
      expect(attention.w + chart.w + 20).toBe(main.w);
    });

    for (const width of [768, 390]) {
      test(`${width}: stacked (Needs Attention first), gap 20, equal widths`, async ({ page }) => {
        await open(page, fixture("sample"), width);
        const attention = await rect(page, ATTENTION);
        const chart = await rect(page, CHART);
        expect(chart.y - (attention.y + attention.h)).toBe(20);
        expect(chart.w).toBe(attention.w);
        // Chart height is fixed by the plot geometry (Figma 358 / 338).
        expect(chart.h).toBe(width >= 768 ? 358 : 338);
      });
    }

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}: no horizontal overflow, nothing clipped, tooltip inside the plot`, async ({
        page,
      }) => {
        await open(page, fixture("sample"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const clipped = await page.locator(`${ATTENTION} *, ${CHART} *`).evaluateAll((els) =>
          els
            .filter(
              (el) =>
                !el.closest(".sr-only") &&
                // The plot is a graphic clipped to its own box (overflow hidden).
                !el.closest("[data-dashboard-chart-plot]") &&
                !el.querySelector("[data-dashboard-chart-plot]") &&
                el.scrollWidth > el.clientWidth + 1,
            )
            .map((el) => el.outerHTML.slice(0, 120)),
        );
        expect(clipped).toEqual([]);
        await page.locator(PLOT).scrollIntoViewIfNeeded();
        for (const key of ["Home", "End"]) {
          await page.locator(PLOT).press(key);
          const plot = await rect(page, PLOT);
          const tip = await rect(page, TIP);
          expect(tip.x).toBeGreaterThanOrEqual(plot.x);
          expect(tip.x + tip.w).toBeLessThanOrEqual(plot.x + plot.w + 1);
          expect(tip.y).toBeGreaterThanOrEqual(plot.y);
        }
      });
    }

    test("topics: three in source order, derived chip, fills follow the data", async ({ page }) => {
      await open(page, fixture("sample"), 1440);
      const card = page.getByRole("region", { name: copy.attention.title });
      await expect(card.getByRole("listitem")).toHaveCount(3);
      await expect(card.locator("[data-dashboard-attention-count]")).toHaveText(
        copy.attention.countChip.replace("{count}", "3"),
      );
      const bars = card.getByRole("progressbar");
      await expect(bars.nth(0)).toHaveAccessibleName("AVL Rotations");
      expect(
        await bars.evaluateAll((els) => els.map((el) => el.getAttribute("aria-valuenow"))),
      ).toEqual(["25", "50", "58"]);
    });

    test("Smart Review is unavailable: aria-disabled, no navigation, no request", async ({
      page,
    }) => {
      const api = trackApiRequests(page);
      await open(page, fixture("sample"), 1440);
      const button = page.locator("[data-dashboard-smart-review]");
      await expect(button).toHaveAttribute("aria-disabled", "true");
      await expect(button).toHaveAccessibleName(copy.attention.smartReview);
      const before = page.url();
      await button.click({ force: true });
      await button.press("Enter");
      await page.waitForTimeout(300);
      expect(page.url()).toBe(before);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(api).toEqual([]);
    });

    test("chart: latest week by default; the dev reference selects week 7", async ({ page }) => {
      await open(page, fixture("sample"), 1440);
      const slider = page.getByRole("slider", { name: copy.performance.title });
      await expect(slider).toHaveAttribute("aria-valuenow", "8");
      await expect(page.locator(TIP)).toContainText("76%");
      await open(page, fixture("sample", "&week=7"), 1440);
      await expect(slider).toHaveAttribute("aria-valuenow", "7");
      await expect(slider).toHaveAttribute(
        "aria-valuetext",
        `${copy.performance.weekLabel.replace("{week}", "7")}: 78%`,
      );
    });

    test("chart keyboard: focus ring, ← / → chronological, Home / End, no navigation", async ({
      page,
    }) => {
      const api = trackApiRequests(page);
      await open(page, fixture("sample"), 1440);
      const before = page.url();
      const slider = page.locator(PLOT);
      await slider.focus();
      await page.keyboard.press("ArrowLeft");
      expect(await slider.evaluate((el) => el.matches(":focus-visible"))).toBe(true);
      expect(await slider.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
      await expect(slider).toHaveAttribute("aria-valuenow", "7");
      await page.keyboard.press("ArrowRight");
      await expect(slider).toHaveAttribute("aria-valuenow", "8");
      await page.keyboard.press("Home");
      await expect(slider).toHaveAttribute("aria-valuenow", "1");
      await page.keyboard.press("End");
      await expect(slider).toHaveAttribute("aria-valuenow", "8");
      expect(page.url()).toBe(before);
      expect(api).toEqual([]);
    });

    test(`chart direction: time runs left to right (${dir} page)`, async ({ page }) => {
      await open(page, fixture("sample"), 1440);
      const slider = page.locator(PLOT);
      await expect(slider).toHaveAttribute("dir", "ltr");
      await slider.scrollIntoViewIfNeeded();
      await slider.press("Home");
      const first = await rect(page, TIP);
      await slider.press("End");
      const last = await rect(page, TIP);
      expect(first.x).toBeLessThan(last.x);
      // Labels read in the page language: "أسبوع 1" / "Week 1".
      await slider.press("Home");
      await expect(page.locator(TIP)).toContainText(
        copy.performance.weekLabel.replace("{week}", "1"),
      );
    });

    test("chart pointer: hover and touch select the nearest week", async ({ page }) => {
      await open(page, fixture("sample"), 1440);
      const slider = page.locator(PLOT);
      await slider.scrollIntoViewIfNeeded();
      const plot = await rect(page, PLOT);
      // Hover near the first point (x 60 inside the plot).
      // Retried until hydration has attached the handlers.
      await expect(async () => {
        await page.mouse.move(plot.x + 64, plot.y + 120);
        await page.mouse.move(plot.x + 62, plot.y + 121);
        await expect(slider).toHaveAttribute("aria-valuenow", "1", { timeout: 500 });
      }).toPass();
      // Touch (pointerType touch) on the third point's column.
      const step = (plot.w - 28 - 60) / 7;
      await expect(async () => {
        await slider.dispatchEvent("pointerdown", {
          pointerType: "touch",
          isPrimary: true,
          clientX: plot.x + 60 + step * 2,
          clientY: plot.y + 120,
        });
        await expect(slider).toHaveAttribute("aria-valuenow", "3", { timeout: 500 });
      }).toPass();
    });

    test("reduced motion: no transitions or animations, selection still works", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, fixture("sample"), 1440);
      const animated = await page.locator(`${PLOT}, ${PLOT} *`).evaluateAll(
        (els) =>
          els.filter((el) => {
            const s = getComputedStyle(el);
            return s.animationName !== "none" || parseFloat(s.transitionDuration) > 0;
          }).length,
      );
      expect(animated).toBe(0);
      await page.locator(PLOT).press("Home");
      await expect(page.locator(PLOT)).toHaveAttribute("aria-valuenow", "1");
    });

    test("accessible table: caption, Week / Score headers, every point", async ({ page }) => {
      await open(page, fixture("sample"), 1440);
      const figure = page.getByRole("figure", { name: copy.performance.title });
      const table = figure.getByRole("table", { name: copy.performance.title });
      await expect(table.getByRole("columnheader")).toHaveText([
        copy.performance.tableWeek,
        copy.performance.tableScore,
      ]);
      await expect(table.locator("tbody tr")).toHaveCount(8);
      await expect(figure.locator("svg")).toHaveAttribute("aria-hidden", "true");
    });

    test("loading and unavailable: no topics, no plot, never 0%", async ({ page }) => {
      await open(page, fixture("loading"), 1440);
      await expect(page.locator(`${ATTENTION} [aria-busy='true']`)).toHaveCount(1);
      await expect(page.locator(`${CHART} [aria-busy='true']`)).toHaveCount(1);
      await expect(page.locator(`[data-dashboard-topic], ${PLOT}`)).toHaveCount(0);
      await open(page, fixture("unavailable"), 1440);
      await expect(page.locator(`${ATTENTION} [role='status']`)).toHaveText(copy.unavailableNotice);
      await expect(page.locator(`${CHART} [role='status']`)).toHaveText(copy.unavailableNotice);
      await expect(page.locator("[data-dashboard-attention-chart]")).not.toContainText("0%");
      await expect(page.locator("[data-dashboard-smart-review]")).toHaveCount(0);
    });

    test("axe (WCAG 2.2 AA): sample, loading and unavailable at 1440 and 390", async ({ page }) => {
      for (const chart of ["sample", "loading", "unavailable"]) {
        for (const width of [1440, 390]) {
          await open(page, fixture(chart), width);
          const results = await new AxeBuilder({ page })
            .include("[data-dashboard-attention-chart]")
            .withTags(WCAG_TAGS)
            .analyze();
          expect(results.violations.map((v) => v.id)).toEqual([]);
        }
      }
    });
  });
}

/*
 * Dashboard D2: Continue Learning section (Figma 2217:178 / 2224:441 / 2238:790), hosting Mariam's
 * ContinueLearningCard (M-01, tested by its own spec). Production shows nothing (no contract); the
 * labelled fixture uses `?continue=`.
 */
for (const { prefix, dir, copy } of LOCALES) {
  test.describe(`Dashboard Continue Learning section (${dir})`, () => {
    const fixture = (cont: string) =>
      `${prefix}${FIXTURE}?state=default&continue=${cont}&stats=sample`;
    const CARD = "[data-dashboard-continue-learning]";

    test("production route: no Continue Learning section", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator(`${CARD}, [data-dashboard-continue-learning-state]`)).toHaveCount(
        0,
      );
      await expect(page.getByText(copy.continueLearning.heading)).toHaveCount(0);
      await expect(page.getByText("Lecture 4: Binary Search Trees")).toHaveCount(0);
    });

    test("1440: below the Hero row, above Progress Summary, full content width", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const hero = await rect(page, "[data-dashboard-hero]");
      const card = await rect(page, CARD);
      const progress = await rect(page, "[data-dashboard-progress]");
      expect(card.y).toBeGreaterThan(hero.y + hero.h);
      expect(progress.y).toBeGreaterThan(card.y + card.h);
      expect(progress.y - (card.y + card.h)).toBe(24);
      expect([card.w, card.h]).toEqual([1160, 218]);
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}: no horizontal overflow; the card stays inside main`, async ({ page }) => {
        await open(page, fixture("sample"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const main = await rect(page, "main");
        const card = await rect(page, CARD);
        expect(card.x).toBeGreaterThanOrEqual(main.x);
        expect(card.x + card.w).toBeLessThanOrEqual(main.x + main.w);
      });
    }

    test("Latin title: LTR reading order, aligned to the page's inline start", async ({ page }) => {
      for (const width of [1440, 768, 390]) {
        await open(page, fixture("sample"), width);
        const box = await page.locator(`${CARD} [data-cl-title]`).evaluate((el) => {
          const p = el.getBoundingClientRect();
          const text = (el.querySelector("bdi") as HTMLElement).getBoundingClientRect();
          return {
            dir: getComputedStyle(el).direction,
            textDir: getComputedStyle(el.querySelector("bdi") as HTMLElement).direction,
            startGap: Math.round(
              getComputedStyle(el).direction === "rtl" ? p.right - text.right : text.left - p.left,
            ),
          };
        });
        expect(box.dir).toBe(dir);
        expect(box.textDir).toBe("ltr");
        expect(box.startGap).toBe(0);
      }
    });

    test("the action is unavailable: no navigation, no request", async ({ page }) => {
      const api = trackApiRequests(page);
      await open(page, fixture("sample"), 1440);
      const action = page.locator(CARD).getByRole("button", { name: copy.continueLearning.action });
      await expect(action).toHaveAttribute("aria-disabled", "true");
      const before = page.url();
      await action.click({ force: true });
      await action.press("Enter");
      await page.waitForTimeout(300);
      expect(page.url()).toBe(before);
      expect(api).toEqual([]);
    });

    test("loading and unavailable: heading kept, no lecture, no action", async ({ page }) => {
      await open(page, fixture("loading"), 1440);
      const loading = page.locator("[data-dashboard-continue-learning-state='loading']");
      await expect(loading.getByRole("heading", { level: 2 })).toHaveText(
        copy.continueLearning.heading,
      );
      await expect(loading.locator("[aria-busy='true']")).toHaveCount(1);
      await expect(page.locator(CARD)).toHaveCount(0);
      await open(page, fixture("unavailable"), 1440);
      const unavailable = page.locator("[data-dashboard-continue-learning-state='unavailable']");
      await expect(unavailable.locator("[role='status']")).toHaveText(copy.unavailableNotice);
      await expect(unavailable.getByRole("button")).toHaveCount(0);
    });

    test("axe (WCAG 2.2 AA): sample, loading and unavailable at 1440 and 390", async ({ page }) => {
      for (const cont of ["sample", "loading", "unavailable"]) {
        for (const width of [1440, 390]) {
          await open(page, fixture(cont), width);
          const results = await new AxeBuilder({ page })
            .include(`${CARD}, [data-dashboard-continue-learning-state]`)
            .withTags(WCAG_TAGS)
            .analyze();
          expect(results.violations.map((v) => v.id)).toEqual([]);
        }
      }
    });
  });
}

/*
 * Dashboard D2: Recent Lectures section (Figma 2482:1485; card 2482:1488 / 2482:1526 / 2482:1564),
 * hosting Mariam's RecentLectureRow (M-02, tested by its own spec). Production shows nothing (no
 * contract); the labelled fixture uses `?lectures=`.
 */
for (const { prefix, dir, copy } of LOCALES) {
  test.describe(`Dashboard Recent Lectures section (${dir})`, () => {
    const fixture = (lectures: string) =>
      `${prefix}${FIXTURE}?state=default&continue=sample&lectures=${lectures}&stats=sample`;
    const SECTION = "[data-dashboard-recent-lectures]";
    const ROW = "[data-dashboard-recent-lecture]";

    test("production route: no Recent Lectures section", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator(`${SECTION}, ${ROW}`)).toHaveCount(0);
      await expect(page.getByText(copy.recentLectures.title)).toHaveCount(0);
      await expect(page.getByText("Lecture 2: Derivatives")).toHaveCount(0);
    });

    test("1440: after Continue Learning, before Progress Summary; three Wide rows", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const cont = await rect(page, "[data-dashboard-continue-learning]");
      const section = await rect(page, SECTION);
      const progress = await rect(page, "[data-dashboard-progress]");
      expect(section.y - (cont.y + cont.h)).toBe(24);
      expect(progress.y - (section.y + section.h)).toBe(24);
      expect(section.w).toBe(1160);
      const rows = page.locator(ROW);
      await expect(rows).toHaveCount(3);
      const boxes = await rows.evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { y: Math.round(r.y), h: Math.round(r.height) };
        }),
      );
      // Rows 10 apart; heading 30 + gap 14 above the card.
      expect((boxes[1]?.y ?? 0) - ((boxes[0]?.y ?? 0) + (boxes[0]?.h ?? 0))).toBe(10);
      const heading = await rect(page, `${SECTION} h2`);
      expect(heading.h).toBe(30);
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}: no horizontal overflow; rows inside the card`, async ({ page }) => {
        await open(page, fixture("sample"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const card = await rect(page, `${SECTION} > div`);
        const rows = await page.locator(ROW).evaluateAll((els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect();
            return [Math.round(r.left), Math.round(r.right)];
          }),
        );
        for (const [left, right] of rows) {
          expect(left).toBeGreaterThanOrEqual(card.x);
          expect(right).toBeLessThanOrEqual(card.x + card.w);
        }
      });
    }

    test("Latin titles: LTR reading order, aligned to the page's inline start", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const gaps = await page.locator(`${ROW} [data-rl-title]`).evaluateAll((els) =>
        els.map((el) => {
          const p = el.getBoundingClientRect();
          const bdi = el.querySelector("bdi") as HTMLElement;
          const t = bdi.getBoundingClientRect();
          const rtl = getComputedStyle(el).direction === "rtl";
          return {
            dir: getComputedStyle(el).direction,
            textDir: getComputedStyle(bdi).direction,
            gap: Math.round(rtl ? p.right - t.right : t.left - p.left),
          };
        }),
      );
      for (const g of gaps) expect(g).toEqual({ dir, textDir: "ltr", gap: 0 });
    });

    test("Open is unavailable on every row: no navigation, no request", async ({ page }) => {
      const api = trackApiRequests(page);
      await open(page, fixture("sample"), 1440);
      const buttons = page.locator(`${ROW} [data-rl-open]`);
      await expect(buttons).toHaveCount(3);
      const before = page.url();
      for (let i = 0; i < 3; i++) {
        await expect(buttons.nth(i)).toHaveAttribute("aria-disabled", "true");
        await buttons.nth(i).click({ force: true });
      }
      await page.waitForTimeout(300);
      expect(page.url()).toBe(before);
      expect(api).toEqual([]);
    });

    test("loading and unavailable: heading kept, no rows", async ({ page }) => {
      await open(page, fixture("loading"), 1440);
      await expect(page.locator(`${SECTION} h2`)).toHaveText(copy.recentLectures.title);
      await expect(page.locator(`${SECTION} [aria-busy='true']`)).toHaveCount(1);
      await expect(page.locator(ROW)).toHaveCount(0);
      await open(page, fixture("unavailable"), 1440);
      await expect(page.locator(`${SECTION} [role='status']`)).toHaveText(copy.unavailableNotice);
      await expect(page.locator(ROW)).toHaveCount(0);
    });

    test("axe (WCAG 2.2 AA): sample, loading and unavailable at 1440 and 390", async ({ page }) => {
      for (const lectures of ["sample", "loading", "unavailable"]) {
        for (const width of [1440, 390]) {
          await open(page, fixture(lectures), width);
          const results = await new AxeBuilder({ page })
            .include(SECTION)
            .withTags(WCAG_TAGS)
            .analyze();
          expect(results.violations.map((v) => v.id)).toEqual([]);
        }
      }
    });
  });
}

/*
 * Dashboard D4: My Courses section (Figma 2219:218 / 2224:483), hosting Mariam's CourseCard (M-03,
 * tested by its own spec). Production shows nothing (no contract); the labelled fixture uses
 * `?courses=`. Widths follow the main column (a desktop browser's classic scrollbar narrows it).
 */
for (const { prefix, dir, copy } of LOCALES) {
  test.describe(`Dashboard My Courses section (${dir})`, () => {
    const fixture = (courses: string) =>
      `${prefix}${FIXTURE}?state=default&stats=sample&courses=${courses}&chart=sample`;
    const SECTION = "[data-dashboard-my-courses]";
    const CARD = "[data-dashboard-course-card]";

    const cardBoxes = (page: Page) =>
      page.locator(CARD).evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
        }),
      );

    /*
     * Deterministic readiness: CourseCard fades in (`@starting-style`, staggered), so contrast and
     * colour checks wait until every card's opacity transition has finished (computed opacity 1 and
     * no running transition), never a fixed timeout.
     */
    const introSettled = (page: Page) =>
      expect
        .poll(() =>
          page
            .locator(CARD)
            .evaluateAll((els) =>
              els.every(
                (el) =>
                  getComputedStyle(el).opacity === "1" &&
                  el.getAnimations().every((a) => a.playState === "finished"),
              ),
            ),
        )
        .toBe(true);

    test("production route: no My Courses section", async ({ page }) => {
      await open(page, `${prefix}/dashboard`, 1440);
      await expect(page.locator(`${SECTION}, ${CARD}`)).toHaveCount(0);
      await expect(page.getByText(copy.myCourses.title)).toHaveCount(0);
      await expect(page.getByText("MATH101")).toHaveCount(0);
    });

    test("1440: after Progress Summary, before Chart + Attention; four columns, gap 20", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const progress = await rect(page, "[data-dashboard-progress]");
      const section = await rect(page, SECTION);
      const chartRow = await rect(page, "[data-dashboard-attention-chart]");
      expect(section.y - (progress.y + progress.h)).toBe(24);
      expect(chartRow.y - (section.y + section.h)).toBe(24);
      const boxes = await cardBoxes(page);
      expect(boxes).toHaveLength(4);
      expect(new Set(boxes.map((b) => b.y)).size).toBe(1);
      expect(boxes.map((b) => b.w)).toEqual([275, 275, 275, 275]);
      const xs = boxes.map((b) => b.x).sort((a, b) => a - b);
      expect((xs[1] ?? 0) - (xs[0] ?? 0)).toBe(295);
      // Source order runs from the inline start.
      expect(
        dir === "rtl"
          ? (boxes[0]?.x ?? 0) > (boxes[3]?.x ?? 0)
          : (boxes[0]?.x ?? 0) < (boxes[3]?.x ?? 0),
      ).toBe(true);
    });

    test("768: two columns, gap 20; 390: one column, gap 12", async ({ page }) => {
      await open(page, fixture("sample"), 768);
      let boxes = await cardBoxes(page);
      expect(new Set(boxes.map((b) => b.y)).size).toBe(2);
      const row = boxes.filter((b) => b.y === boxes[0]?.y).sort((a, b) => a.x - b.x);
      expect((row[1]?.x ?? 0) - ((row[0]?.x ?? 0) + (row[0]?.w ?? 0))).toBe(20);
      await open(page, fixture("sample"), 390);
      boxes = await cardBoxes(page);
      expect(new Set(boxes.map((b) => b.x)).size).toBe(1);
      const heights = await page
        .locator(CARD)
        .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
      expect((boxes[1]?.y ?? 0) - ((boxes[0]?.y ?? 0) + (heights[0] ?? 0))).toBe(12);
    });

    for (const width of [1440, 768, 390, 320]) {
      test(`${width}: no horizontal overflow; cards inside main`, async ({ page }) => {
        await open(page, fixture("sample"), width);
        expect(await noHorizontalOverflow(page)).toBe(true);
        const main = await rect(page, "main");
        for (const b of await cardBoxes(page)) {
          expect(b.x).toBeGreaterThanOrEqual(main.x);
          expect(b.x + b.w).toBeLessThanOrEqual(main.x + main.w);
        }
      });
    }

    test("Latin course names: LTR reading order, aligned to the page's inline start", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      const gaps = await page.locator(`${CARD} [data-cc-name]`).evaluateAll((els) =>
        els.map((el) => {
          const h = el.getBoundingClientRect();
          const bdi = el.querySelector("bdi") as HTMLElement;
          const t = bdi.getBoundingClientRect();
          const rtl = getComputedStyle(el).direction === "rtl";
          return {
            dir: getComputedStyle(el).direction,
            textDir: getComputedStyle(bdi).direction,
            gap: Math.round(rtl ? h.right - t.right : t.left - h.left),
          };
        }),
      );
      for (const g of gaps) expect(g).toEqual({ dir, textDir: "ltr", gap: 0 });
    });

    test("cards are non-interactive; Open course is unavailable: no navigation, no request", async ({
      page,
    }) => {
      const api = trackApiRequests(page);
      await open(page, fixture("sample"), 1440);
      await expect(page.locator(`${CARD}[data-interactive='false']`)).toHaveCount(4);
      const buttons = page.locator(`${CARD} [data-cc-open]`);
      const before = page.url();
      for (let i = 0; i < 4; i++) {
        await expect(buttons.nth(i)).toHaveAttribute("aria-disabled", "true");
        await buttons.nth(i).click({ force: true });
      }
      await page.waitForTimeout(300);
      expect(page.url()).toBe(before);
      expect(api).toEqual([]);
      await expect(page.locator(`${SECTION} a`)).toHaveCount(0);
    });

    test("loading and unavailable: heading kept, no cards", async ({ page }) => {
      await open(page, fixture("loading"), 1440);
      await expect(page.locator(`${SECTION} h2`)).toHaveText(copy.myCourses.title);
      await expect(page.locator(`${SECTION} [aria-busy='true']`)).toHaveCount(1);
      await expect(page.locator(CARD)).toHaveCount(0);
      await open(page, fixture("unavailable"), 1440);
      await expect(page.locator(`${SECTION} [role='status']`)).toHaveText(copy.unavailableNotice);
      await expect(page.locator(CARD)).toHaveCount(0);
    });

    test("axe (WCAG 2.2 AA): sample, loading and unavailable at 1440 and 390", async ({ page }) => {
      for (const courses of ["sample", "loading", "unavailable"]) {
        for (const width of [1440, 390]) {
          await open(page, fixture(courses), width);
          await introSettled(page);
          const results = await new AxeBuilder({ page })
            .include(SECTION)
            .withTags(WCAG_TAGS)
            .analyze();
          expect(results.violations.map((v) => v.id)).toEqual([]);
        }
      }
    });

    test("accent tones from the data source: Sky, Info Blue, Success Green, Cobalt", async ({
      page,
    }) => {
      await open(page, fixture("sample"), 1440);
      await introSettled(page);
      const tones = await page.locator(CARD).evaluateAll((els) =>
        els.map((el) => ({
          tone: el.getAttribute("data-tone"),
          chip: getComputedStyle(el.querySelector("[data-cc-code]") as Element).color,
          fill: getComputedStyle(el.querySelector("[data-progress-fill]") as Element)
            .backgroundImage,
        })),
      );
      expect(tones.map((t) => t.tone)).toEqual(["sky", "info", "success", "cobalt"]);
      expect(new Set(tones.slice(0, 3).map((t) => t.chip)).size).toBe(3);
      expect(tones[3]?.fill).toContain("gradient");
      expect(await page.locator(`${CARD}[data-interactive='true']`).count()).toBe(0);
    });

    test("reduced motion: no stagger delay or movement; cards settle fully visible", async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await open(page, fixture("sample"), 1440);
      await introSettled(page);
      const motion = await page.locator(CARD).evaluateAll((els) =>
        els.map((el) => ({
          distance: getComputedStyle(el).getPropertyValue("--motion-distance").trim(),
          transform: getComputedStyle(el).transform,
        })),
      );
      motion.forEach((m) => {
        expect(m.distance).toBe("0");
        expect(m.transform).toBe("none");
      });
      const results = await new AxeBuilder({ page }).include(SECTION).withTags(WCAG_TAGS).analyze();
      expect(results.violations.map((v) => v.id)).toEqual([]);
    });
  });
}
