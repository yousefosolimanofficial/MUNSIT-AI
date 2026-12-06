// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { NeedsAttention } from "./components/NeedsAttention";
import { PerformanceChart } from "./components/PerformanceChart";
import {
  isDrawableSeries,
  MAX_ATTENTION_TOPICS,
  monotonePath,
  type AttentionTopic,
  type PerformanceSeries,
} from "./model/attention-performance";
import {
  NEEDS_ATTENTION_FIXTURE,
  PERFORMANCE_FIXTURE,
} from "./model/attention-performance.fixture";

/*
 * Dashboard D6 tests (Needs Attention, Performance Chart). jsdom applies no Tailwind CSS: geometry
 * is checked in Chromium E2E. The sample items are the labelled development fixture.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const violations = async (el: Element) => (await axe(el, AXE_OPTIONS)).violations;

beforeAll(() => {
  // jsdom has neither API; the plot only needs them to exist.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  window.matchMedia ??= ((query: string) => ({
    matches: true,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  })) as unknown as typeof window.matchMedia;
});

afterEach(cleanup);

const ATTENTION_COPY = {
  title: arDashboard.attention.title,
  countChip: arDashboard.attention.countChip,
  levels: arDashboard.attention.levels,
  smartReview: arDashboard.attention.smartReview,
  unavailable: arDashboard.unavailableNotice,
};
const CHART_COPY = {
  title: arDashboard.performance.title,
  subtitle: arDashboard.performance.subtitle,
  rangeChip: arDashboard.performance.rangeChip,
  weekLabel: arDashboard.performance.weekLabel,
  tableWeek: arDashboard.performance.tableWeek,
  tableScore: arDashboard.performance.tableScore,
  unavailable: arDashboard.unavailableNotice,
};

describe("copy", () => {
  it("Arabic is verbatim from Figma (2220:279, 2220:271)", () => {
    expect(arDashboard.attention.title).toBe("يحتاج إلى اهتمام");
    expect(arDashboard.attention.countChip.replace("{count}", "3")).toBe("أهم 3 مواضيع");
    expect(arDashboard.attention.levels).toEqual({ weak: "ضعيف", medium: "متوسط" });
    expect(arDashboard.attention.smartReview).toBe("ابدأ المراجعة الذكية");
    expect(arDashboard.performance.title).toBe("مخطط الأداء");
    expect(arDashboard.performance.subtitle).toBe("درجات الاختبارات");
    expect(arDashboard.performance.rangeChip.replace("{count}", "8")).toBe("آخر 8 أسابيع");
    expect(arDashboard.performance.weekLabel.replace("{week}", "7")).toBe("أسبوع 7");
  });

  it("table headers (owner decision)", () => {
    expect([arDashboard.performance.tableWeek, arDashboard.performance.tableScore]).toEqual([
      "الأسبوع",
      "الدرجة",
    ]);
    expect([enDashboard.performance.tableWeek, enDashboard.performance.tableScore]).toEqual([
      "Week",
      "Score",
    ]);
  });

  it("English has the same keys", () => {
    expect(Object.keys(enDashboard.attention)).toEqual(Object.keys(arDashboard.attention));
    expect(Object.keys(enDashboard.performance)).toEqual(Object.keys(arDashboard.performance));
  });
});

describe("isDrawableSeries", () => {
  const base = PERFORMANCE_FIXTURE;
  const withPoints = (points: PerformanceSeries["points"]): PerformanceSeries => ({
    ...base,
    points,
  });

  it("accepts the fixture", () => {
    expect(isDrawableSeries(base)).toBe(true);
  });

  it("rejects values outside the domain instead of clamping", () => {
    expect(isDrawableSeries(withPoints([{ week: 1, score: 39 }]))).toBe(false);
    expect(isDrawableSeries(withPoints([{ week: 1, score: 101 }]))).toBe(false);
    expect(isDrawableSeries(withPoints([{ week: 1, score: Number.NaN }]))).toBe(false);
  });

  it("rejects unordered, duplicate or fractional weeks and empty series", () => {
    expect(
      isDrawableSeries(
        withPoints([
          { week: 2, score: 60 },
          { week: 1, score: 60 },
        ]),
      ),
    ).toBe(false);
    expect(
      isDrawableSeries(
        withPoints([
          { week: 1, score: 60 },
          { week: 1, score: 60 },
        ]),
      ),
    ).toBe(false);
    expect(isDrawableSeries(withPoints([{ week: 1.5, score: 60 }]))).toBe(false);
    expect(isDrawableSeries(withPoints([]))).toBe(false);
  });

  it("rejects an invalid domain or ticks", () => {
    expect(isDrawableSeries({ ...base, domain: { min: 100, max: 40 } })).toBe(false);
    expect(isDrawableSeries({ ...base, ticks: [80, 60, 40] })).toBe(false);
    expect(isDrawableSeries({ ...base, ticks: [100, 120, 40] })).toBe(false);
  });

  it("accepts gaps in weeks without inventing points", () => {
    expect(
      isDrawableSeries(
        withPoints([
          { week: 1, score: 60 },
          { week: 4, score: 70 },
        ]),
      ),
    ).toBe(true);
  });
});

describe("monotonePath", () => {
  it("never overshoots between two points", () => {
    const pts = [
      { x: 0, y: 100 },
      { x: 10, y: 50 },
      { x: 20, y: 52 },
      { x: 30, y: 10 },
      { x: 40, y: 10 },
    ];
    const d = monotonePath(pts);
    const segments = d.split(" C").slice(1);
    expect(segments).toHaveLength(pts.length - 1);
    segments.forEach((seg, i) => {
      const nums = seg.split(/[ ,]/).map(Number);
      const lo = Math.min(pts[i]?.y ?? 0, pts[i + 1]?.y ?? 0);
      const hi = Math.max(pts[i]?.y ?? 0, pts[i + 1]?.y ?? 0);
      // Control points inside the segment's y range ⇒ the Bézier stays inside it.
      [nums[1], nums[3]].forEach((y) => {
        expect(y).toBeGreaterThanOrEqual(lo - 1e-9);
        expect(y).toBeLessThanOrEqual(hi + 1e-9);
      });
    });
  });

  it("handles one and zero points", () => {
    expect(monotonePath([])).toBe("");
    expect(monotonePath([{ x: 1, y: 2 }])).toBe("M1,2");
  });
});

describe("NeedsAttention", () => {
  it("ready: at most three topics in source order, count chip derived, fills follow data", async () => {
    const extra: AttentionTopic = {
      id: "t4",
      name: "Extra",
      course: "X",
      understanding: 10,
      level: "weak",
    };
    const { container } = render(
      <NeedsAttention
        state={{ status: "ready", items: [...NEEDS_ATTENTION_FIXTURE, extra] }}
        copy={ATTENTION_COPY}
      />,
    );
    const section = screen.getByRole("region", { name: ATTENTION_COPY.title });
    const items = within(section).getAllByRole("listitem");
    expect(items).toHaveLength(MAX_ATTENTION_TOPICS);
    expect(items.map((li) => li.textContent)).toEqual([
      expect.stringContaining("AVL Rotations"),
      expect.stringContaining("Worst Case Complexity"),
      expect.stringContaining("Recursion"),
    ]);
    expect(container.querySelector("[data-dashboard-attention-count]")?.textContent).toBe(
      "أهم 3 مواضيع",
    );
    const bars = within(section).getAllByRole("progressbar");
    expect(bars.map((b) => b.getAttribute("aria-valuenow"))).toEqual(["25", "50", "58"]);
    expect(bars[0]?.getAttribute("aria-labelledby")).toBe("dashboard-topic-t1");
    expect(await violations(container)).toEqual([]);
  });

  it("Smart Review is unavailable: aria-disabled, no link, no action", () => {
    render(
      <NeedsAttention
        state={{ status: "ready", items: NEEDS_ATTENTION_FIXTURE }}
        copy={ATTENTION_COPY}
      />,
    );
    const button = screen.getByRole("button", { name: ATTENTION_COPY.smartReview });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.closest("a")).toBeNull();
    expect(() => fireEvent.click(button)).not.toThrow();
  });

  it("loading and unavailable never show topics or zero", async () => {
    const { container, rerender } = render(
      <NeedsAttention state={{ status: "loading" }} copy={ATTENTION_COPY} />,
    );
    expect(screen.queryAllByRole("progressbar")).toHaveLength(0);
    expect(await violations(container)).toEqual([]);
    rerender(<NeedsAttention state={{ status: "unavailable" }} copy={ATTENTION_COPY} />);
    expect(container.textContent).toContain(ATTENTION_COPY.unavailable);
    expect(container.textContent).not.toContain("0%");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("PerformanceChart", () => {
  const renderChart = (initialWeek?: number) =>
    render(
      <PerformanceChart
        state={{ status: "ready", series: PERFORMANCE_FIXTURE }}
        copy={CHART_COPY}
        {...(initialWeek !== undefined ? { initialWeek } : {})}
      />,
    );

  it("ready: range chip from the points, hidden table with every week", async () => {
    const { container } = renderChart();
    expect(container.querySelector("[data-dashboard-performance-range]")?.textContent).toBe(
      "آخر 8 أسابيع",
    );
    const table = container.querySelector("table");
    expect(table?.querySelector("caption")?.textContent).toBe(CHART_COPY.title);
    expect([...(table?.querySelectorAll("th") ?? [])].map((th) => th.textContent)).toEqual([
      "الأسبوع",
      "الدرجة",
    ]);
    const rows = [...(table?.querySelectorAll("tbody tr") ?? [])].map((r) => r.textContent);
    expect(rows).toHaveLength(8);
    expect(rows[0]).toBe("أسبوع 158%");
    expect(rows[7]).toBe("أسبوع 876%");
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(await violations(container)).toEqual([]);
  });

  it("defaults to the most recent week; the dev reference selects week 7", () => {
    const { unmount } = renderChart();
    expect(screen.getByRole("slider").getAttribute("aria-valuenow")).toBe("8");
    unmount();
    renderChart(7);
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("aria-valuenow")).toBe("7");
    expect(slider.getAttribute("aria-valuetext")).toBe("أسبوع 7: 78%");
  });

  it("keyboard: arrows move chronologically left to right, Home/End, clamped", () => {
    renderChart(7);
    const slider = screen.getByRole("slider");
    expect(slider.getAttribute("dir")).toBe("ltr");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider.getAttribute("aria-valuenow")).toBe("6");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider.getAttribute("aria-valuenow")).toBe("8");
    fireEvent.keyDown(slider, { key: "Home" });
    expect(slider.getAttribute("aria-valuenow")).toBe("1");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider.getAttribute("aria-valuenow")).toBe("1");
    fireEvent.keyDown(slider, { key: "End" });
    expect(slider.getAttribute("aria-valuenow")).toBe("8");
  });

  it("a series outside its domain shows Unavailable, not a clamped plot", () => {
    const { container } = render(
      <PerformanceChart
        state={{
          status: "ready",
          series: { ...PERFORMANCE_FIXTURE, points: [{ week: 1, score: 20 }] },
        }}
        copy={CHART_COPY}
      />,
    );
    expect(
      container
        .querySelector("[data-dashboard-performance]")
        ?.getAttribute("data-dashboard-performance"),
    ).toBe("unavailable");
    expect(screen.queryByRole("slider")).toBeNull();
    expect(container.textContent).toContain(CHART_COPY.unavailable);
  });

  it("loading has no plot and no values", async () => {
    const { container } = render(
      <PerformanceChart state={{ status: "loading" }} copy={CHART_COPY} />,
    );
    expect(screen.queryByRole("slider")).toBeNull();
    expect(container.querySelector("table")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});
