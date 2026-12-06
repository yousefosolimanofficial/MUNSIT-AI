// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { ProgressSummary, type ProgressSummaryCopy } from "./components/ProgressSummary";
import { PROGRESS_SUMMARY_FIXTURE } from "./model/progress-summary.fixture";

/*
 * Dashboard D3 tests (Progress Summary and Statistic Card). jsdom applies no Tailwind CSS: the
 * grid, card geometry and hover are checked in Chromium E2E. The sample values are the labelled
 * development fixture.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

afterEach(cleanup);

const COPY: ProgressSummaryCopy = {
  title: arDashboard.progress.title,
  labels: arDashboard.progress.labels,
  unavailable: arDashboard.unavailableNotice,
};

describe("copy", () => {
  it("Arabic is verbatim from Figma (Section / Progress Summary 2219:149)", () => {
    expect(arDashboard.progress).toEqual({
      title: "ملخص تقدمك",
      labels: {
        lecturesStudied: "محاضرة تمت دراستها",
        quizAverage: "متوسط درجات الاختبارات",
        aiQuestions: "سؤال تم طرحه للـAI",
        weakPoints: "نقاط ضعف تحتاج مراجعة",
      },
    });
  });

  it("English has the same keys (PROPOSED values)", () => {
    expect(Object.keys(enDashboard.progress.labels)).toEqual(
      Object.keys(arDashboard.progress.labels),
    );
  });
});

describe("ready (fixture values)", () => {
  it("a labelled section with one list of four cards in Figma order", async () => {
    const { container } = render(
      <ProgressSummary
        state={{ status: "ready", stats: PROGRESS_SUMMARY_FIXTURE.ar }}
        copy={COPY}
      />,
    );
    const section = screen.getByRole("region", { name: "ملخص تقدمك" });
    expect(within(section).getByRole("heading", { level: 2 }).textContent).toBe("ملخص تقدمك");
    const items = within(section).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "+2 هذا الأسبوع12محاضرة تمت دراستها",
      "+5% عن الشهر78%متوسط درجات الاختبارات",
      "+12 هذا الأسبوع84سؤال تم طرحه للـAI",
      "تحتاج مراجعة6نقاط ضعف تحتاج مراجعة",
    ]);
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });

  it("values are LTR-isolated; icons are decorative; nothing is focusable", () => {
    const { container } = render(
      <ProgressSummary
        state={{ status: "ready", stats: PROGRESS_SUMMARY_FIXTURE.ar }}
        copy={COPY}
      />,
    );
    const values = [...container.querySelectorAll('bdi[dir="ltr"]')].map((b) => b.textContent);
    expect(values).toEqual(["12", "78%", "84", "6"]);
    for (const svg of container.querySelectorAll("svg")) {
      expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
    }
    expect(container.querySelectorAll("a, button, [tabindex]")).toHaveLength(0);
  });

  it("chip tones follow Figma; the weak-points tile is Coral", () => {
    const { container } = render(
      <ProgressSummary
        state={{ status: "ready", stats: PROGRESS_SUMMARY_FIXTURE.ar }}
        copy={COPY}
      />,
    );
    const tones = [...container.querySelectorAll("[data-dashboard-stat-delta]")].map((c) =>
      c.getAttribute("data-dashboard-stat-delta"),
    );
    expect(tones).toEqual(["success", "success", "info", "coral"]);
    const tiles = container.querySelectorAll('[data-dashboard-stat] span[aria-hidden="true"]');
    expect(tiles[3]?.className).toContain("bg-accent-coral-pulse/12");
    expect(tiles[0]?.className).toContain("bg-accent-electric-sky/12");
  });

  it("a stat without a delta renders no chip", () => {
    const { container } = render(
      <ProgressSummary
        state={{ status: "ready", stats: [{ kind: "lecturesStudied", value: "3" }] }}
        copy={COPY}
      />,
    );
    expect(container.querySelector("[data-dashboard-stat-delta]")).toBeNull();
  });

  it("no hex colours, no physical left/right classes, no truncation", () => {
    const { container } = render(
      <ProgressSummary
        state={{ status: "ready", stats: PROGRESS_SUMMARY_FIXTURE.ar }}
        copy={COPY}
      />,
    );
    const classes = [...container.querySelectorAll("[class]")].map((e) => e.className).join(" ");
    expect(classes).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(classes).not.toMatch(/\b(ml|mr|pl|pr|left|right)-/);
    expect(classes).not.toMatch(/\b(truncate|line-clamp-)/);
  });
});

describe("loading", () => {
  it("busy region, four skeleton cards, no values or labels", async () => {
    const { container } = render(<ProgressSummary state={{ status: "loading" }} copy={COPY} />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.querySelectorAll("[data-dashboard-stat-skeleton]")).toHaveLength(4);
    expect(container.querySelectorAll("[data-dashboard-stat]")).toHaveLength(0);
    expect(container.textContent).not.toContain(arDashboard.progress.labels.lecturesStudied);
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("unavailable", () => {
  it("the approved unavailable message as a polite status; no numbers", async () => {
    const { container } = render(<ProgressSummary state={{ status: "unavailable" }} copy={COPY} />);
    expect(screen.getByRole("status").textContent).toBe(arDashboard.unavailableNotice);
    expect(container.querySelectorAll("[data-dashboard-stat]")).toHaveLength(0);
    expect(container.textContent).not.toMatch(/\d/);
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});
