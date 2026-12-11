// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arCopy from "@/i18n/messages/ar/summaries.json";
import enCopy from "@/i18n/messages/en/summaries.json";

import { SummariesPage } from "./components/SummariesPage";
import {
  DEFAULT_SUMMARY_QUERY,
  deriveSummaryStats,
  filterSummaries,
  querySummaries,
  resolveSummaryLibrary,
  UNAVAILABLE_SUMMARY_SOURCE,
} from "./model/library";
import { SUMMARIES_FIXTURE, SUMMARY_STATS_FIXTURE } from "./model/summaries.fixture";

/* Phase 14 (Batch 01): My Summaries library. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
afterEach(cleanup);

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

const READY = {
  kind: "ready",
  summaries: SUMMARIES_FIXTURE,
  stats: SUMMARY_STATS_FIXTURE,
} as const;

describe("summaries", () => {
  it("copy is verbatim and locales match", () => {
    expect(arCopy.title).toBe("ملخصاتي الذكية");
    expect(arCopy.empty.title).toBe("لسه مفيش ملخصات هنا!");
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
  });
  it("production source is unavailable and renders no cards", async () => {
    const state = await resolveSummaryLibrary(UNAVAILABLE_SUMMARY_SOURCE);
    expect(state).toEqual({ kind: "unavailable" });
    const { container } = render(<SummariesPage state={state} copy={arCopy} locale="ar" />);
    expect(screen.getByText(arCopy.states.unavailable)).toBeTruthy();
    expect(container.querySelectorAll("[data-summary-card]")).toHaveLength(0);
  });
  it("filters locally and shows the no-results state with a working clear", () => {
    expect(filterSummaries(SUMMARIES_FIXTURE, "calculus")).toHaveLength(1);
    const { container } = render(<SummariesPage state={READY} copy={arCopy} locale="ar" />);
    expect(container.querySelectorAll("[data-summary-card]")).toHaveLength(6);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
    expect(screen.getByText(arCopy.noResults.title)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: arCopy.noResults.action }));
    expect(container.querySelectorAll("[data-summary-card]")).toHaveLength(6);
  });
  it("an empty library shows the Figma empty state", () => {
    render(
      <SummariesPage
        state={{ kind: "ready", summaries: [], stats: { total: 0, courses: 0, saved: 0 } }}
        copy={arCopy}
        locale="ar"
      />,
    );
    expect(screen.getByText(arCopy.empty.title)).toBeTruthy();
  });
  it("has no axe violations", async () => {
    const { container } = render(<SummariesPage state={READY} copy={arCopy} locale="ar" />);
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
  it("course / type filters and sorts work on the loaded list", () => {
    const q = DEFAULT_SUMMARY_QUERY;
    expect(querySummaries(SUMMARIES_FIXTURE, { ...q, course: "CS201" }).map((s) => s.id)).toEqual([
      "sx-1",
      "sx-5",
    ]);
    expect(querySummaries(SUMMARIES_FIXTURE, { ...q, type: "keyPoints" })).toHaveLength(2);
    expect(querySummaries(SUMMARIES_FIXTURE, { ...q, sort: "oldest" })[0]?.id).toBe("sx-6");
    expect(querySummaries(SUMMARIES_FIXTURE, { ...q, sort: "name" })[0]?.id).toBe("sx-1");
    expect(deriveSummaryStats(SUMMARIES_FIXTURE)).toEqual({ total: 6, courses: 4, saved: 1 });
  });
  it("production keeps favourite, menu and create unavailable; no list view leak", () => {
    render(<SummariesPage state={READY} copy={arCopy} locale="ar" />);
    expect(screen.getByRole("button", { name: arCopy.create }).getAttribute("aria-disabled")).toBe(
      "true",
    );
    for (const b of screen.getAllByRole("button", { name: arCopy.card.more }))
      expect(b.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("radio", { name: arCopy.toolbar.viewList }));
    expect(document.querySelector('[data-summary-list="list"]')).toBeTruthy();
  });
});
