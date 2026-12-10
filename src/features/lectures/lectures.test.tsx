// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arLectures from "@/i18n/messages/ar/lectures.json";
import enLectures from "@/i18n/messages/en/lectures.json";

import { LectureCard } from "./components/LectureCard";
import { LectureLibrary } from "./components/LectureLibrary";
import { courseLabel, formatDuration, formatLectureDate } from "./model/format";
import {
  resolveLectureLibrary,
  UNAVAILABLE_LECTURE_SOURCE,
  type Lecture,
  type LectureLibraryState,
} from "./model/library";
import { FIXTURE_LECTURE_SOURCE, LECTURES_FIXTURE } from "./model/lectures.fixture";
import {
  applyLectureQuery,
  courseOptions,
  DEFAULT_QUERY,
  normalizeSearch,
  PAGE_SIZE,
} from "./model/query";

/* Phase 10 P10-1: Lecture Library model, card and library behaviour. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const violations = async (el: Element) => (await axe(el, AXE_OPTIONS)).violations;

afterEach(cleanup);

const READY: LectureLibraryState = { kind: "ready", lectures: LECTURES_FIXTURE, partial: false };

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

describe("copy", () => {
  it("Arabic is verbatim from Figma page 04 and English has the same keys", () => {
    expect(arLectures.title).toBe("محاضراتي");
    expect(arLectures.toolbar.searchPlaceholder).toBe("ابحث عن محاضرة...");
    expect(arLectures.loadMore.shown).toBe("تم عرض {shown} من {total} محاضرة");
    expect(arLectures.empty.title).toBe("لسه مفيش محاضرات هنا!");
    expect(keysDeep(enLectures)).toEqual(keysDeep(arLectures));
  });
});

describe("source", () => {
  it("production source is unavailable, never an empty library", async () => {
    expect(await resolveLectureLibrary(UNAVAILABLE_LECTURE_SOURCE)).toEqual({
      kind: "unavailable",
    });
  });
  it("a throwing source becomes error", async () => {
    const failing = { listLectures: () => Promise.reject(new Error("boom")) };
    expect(await resolveLectureLibrary(failing)).toEqual({ kind: "error" });
  });
  it("fixture source reports twelve labelled samples", async () => {
    const result = await resolveLectureLibrary(FIXTURE_LECTURE_SOURCE);
    expect(result.kind === "ready" && result.lectures.length).toBe(12);
  });
});

describe("format", () => {
  it("durations as m:ss or h:mm:ss; invalid input is null", () => {
    expect(formatDuration(42 * 60 + 18)).toBe("42:18");
    expect(formatDuration(3600 + 5)).toBe("1:00:05");
    expect(formatDuration(null)).toBeNull();
    expect(formatDuration(-1)).toBeNull();
  });
  it("Arabic date with Latin digits as in Figma; English short date", () => {
    expect(formatLectureDate("2026-10-26", "ar")).toBe("26 أكتوبر 2026");
    expect(formatLectureDate("2026-10-26", "en")).toBe("Oct 26, 2026");
    expect(formatLectureDate("26/10/2026", "ar")).toBeNull();
  });
  it("course label joins code and name", () => {
    expect(courseLabel({ code: "CS201", name: "Data Structures" })).toBe("CS201 — Data Structures");
    expect(courseLabel({ name: "Calculus" })).toBe("Calculus");
  });
});

describe("query", () => {
  const ids = (list: readonly Lecture[]) => list.map((l) => l.id);

  it("newest first by default, ties broken by id (deterministic)", () => {
    const sorted = applyLectureQuery(LECTURES_FIXTURE, DEFAULT_QUERY, "ar");
    expect(ids(sorted).slice(0, 3)).toEqual(["fx-01", "fx-05", "fx-04"]);
    expect(ids(applyLectureQuery(LECTURES_FIXTURE, DEFAULT_QUERY, "ar"))).toEqual(ids(sorted));
  });
  it("oldest first and by name (numeric collation)", () => {
    const oldest = applyLectureQuery(LECTURES_FIXTURE, { ...DEFAULT_QUERY, sort: "oldest" }, "ar");
    expect(oldest[0]?.id).toBe("fx-12");
    const byName = applyLectureQuery(LECTURES_FIXTURE, { ...DEFAULT_QUERY, sort: "name" }, "en");
    expect(byName.map((l) => l.title).slice(0, 2)).toEqual([
      "Lecture 1: Arrays and Complexity",
      "Lecture 1: Intro to AI",
    ]);
  });
  it("course and status filters combine", () => {
    const result = applyLectureQuery(
      LECTURES_FIXTURE,
      { ...DEFAULT_QUERY, course: "cs201", status: "ready" },
      "ar",
    );
    expect(ids(result).sort()).toEqual(["fx-03", "fx-09", "fx-12"]);
  });
  it("search matches title, code and course name, case- and mark-insensitive", () => {
    const search = (s: string) =>
      ids(applyLectureQuery(LECTURES_FIXTURE, { ...DEFAULT_QUERY, search: s }, "ar"));
    expect(search("  avl  ")).toEqual(["fx-05"]);
    expect(search("math101")).toHaveLength(3);
    expect(search("object-oriented")).toHaveLength(3);
    expect(search("zzz")).toEqual([]);
    expect(normalizeSearch("مُحاضَرة")).toBe(normalizeSearch("محاضره"));
  });
  it("course options are unique, in first-appearance order", () => {
    expect(courseOptions(LECTURES_FIXTURE).map((c) => c.id)).toEqual([
      "math101",
      "cs202",
      "cs201",
      "ai301",
    ]);
  });
});

describe("LectureCard", () => {
  const byStatus = (status: Lecture["status"]) =>
    LECTURES_FIXTURE.find((l) => l.status === status) as Lecture;

  it.each(["grid", "list"] as const)(
    "%s: each status keeps its own badge, features and unavailable action",
    async (layout) => {
      const { container } = render(
        <ul>
          {(["ready", "processing", "pending", "failed"] as const).map((s) => (
            <li key={s}>
              <LectureCard lecture={byStatus(s)} layout={layout} copy={arLectures} locale="ar" />
            </li>
          ))}
        </ul>,
      );
      const cards = screen.getAllByRole("article");
      expect(cards).toHaveLength(4);
      const [ready, processing, pending, failed] = cards as [
        HTMLElement,
        HTMLElement,
        HTMLElement,
        HTMLElement,
      ];
      expect(within(ready).getByText("جاهزة")).toBeTruthy();
      expect(within(ready).getByRole("list", { name: "الأدوات المتاحة" })).toBeTruthy();
      expect(within(processing).getByText("جارٍ تحليل المحاضرة…")).toBeTruthy();
      expect(within(processing).queryByRole("progressbar")).toBeNull();
      expect(within(pending).getByText("في الانتظار")).toBeTruthy();
      expect(within(failed).getByText("فشلت المعالجة")).toBeTruthy();

      const open = within(ready).getByRole("button", { name: "فتح المحاضرة" });
      expect(open.getAttribute("aria-disabled")).toBe("true");
      expect(within(failed).getByRole("button", { name: "إعادة المحاولة" })).toBeTruthy();
      expect(within(pending).getByRole("button", { name: "عرض الحالة" })).toBeTruthy();
      expect(await violations(container)).toEqual([]);
    },
  );

  it("drops the duration when unknown and isolates the Latin title", () => {
    render(
      <LectureCard lecture={byStatus("pending")} layout="grid" copy={arLectures} locale="ar" />,
    );
    const card = screen.getByRole("article");
    expect(card.querySelector("time")?.getAttribute("dateTime")).toBe("2026-10-28");
    expect(within(card).queryByText("المدة")).toBeNull();
    expect(within(card).getByRole("heading").querySelector("bdi[dir=auto]")).toBeTruthy();
  });

  it("art falls back to the neutral thumbnail without invented artwork", () => {
    const noArt = LECTURES_FIXTURE.find((l) => l.art === null) as Lecture;
    const { container } = render(
      <LectureCard lecture={noArt} layout="grid" copy={arLectures} locale="ar" />,
    );
    const thumb = container.querySelector("[data-lecture-thumbnail]");
    expect(thumb?.getAttribute("data-lecture-thumbnail")).toBe("fallback");
    expect(thumb?.querySelectorAll("img")).toHaveLength(1);
  });
});

describe("LectureLibrary", () => {
  it("unavailable: notice only, no toolbar, no lectures, no empty state", () => {
    render(<LectureLibrary state={{ kind: "unavailable" }} copy={arLectures} locale="ar" />);
    expect(screen.getByText(arLectures.states.unavailable)).toBeTruthy();
    expect(screen.queryByRole("search")).toBeNull();
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.queryByText(arLectures.empty.title)).toBeNull();
  });

  it("loading, error and empty states", () => {
    const { unmount } = render(
      <LectureLibrary state={{ kind: "loading" }} copy={arLectures} locale="ar" />,
    );
    expect(document.querySelector("[data-lectures-state=loading]")).toBeTruthy();
    unmount();
    render(<LectureLibrary state={{ kind: "error" }} copy={arLectures} locale="ar" />);
    expect(screen.getByText(arLectures.states.errorTitle)).toBeTruthy();
    cleanup();
    render(
      <LectureLibrary
        state={{ kind: "ready", lectures: [], partial: false }}
        copy={arLectures}
        locale="ar"
      />,
    );
    expect(screen.getByRole("heading", { name: arLectures.empty.title })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: arLectures.empty.cta }).getAttribute("aria-disabled"),
    ).toBe("true");
  });

  it("partial: shows the notice and the loaded lectures", () => {
    render(
      <LectureLibrary
        state={{ kind: "ready", lectures: LECTURES_FIXTURE.slice(0, 3), partial: true }}
        copy={arLectures}
        locale="ar"
      />,
    );
    expect(screen.getByText(arLectures.states.partial)).toBeTruthy();
    expect(screen.getAllByRole("article")).toHaveLength(3);
  });

  it("Load More pages the loaded set: 6 of 12, then 12 of 12", async () => {
    const { container } = render(<LectureLibrary state={READY} copy={arLectures} locale="ar" />);
    expect(screen.getAllByRole("article")).toHaveLength(PAGE_SIZE);
    expect(screen.getByText("تم عرض 6 من 12 محاضرة")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "عرض المزيد" }));
    expect(screen.getAllByRole("article")).toHaveLength(12);
    expect(screen.getByText("تم عرض 12 من 12 محاضرة")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "عرض المزيد" })).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("search: results caption, no-results state, clear search", () => {
    render(<LectureLibrary state={READY} copy={arLectures} locale="ar" />);
    const input = screen.getByRole("searchbox", { name: "ابحث عن محاضرة" });
    fireEvent.change(input, { target: { value: "Lecture 3" } });
    expect(screen.getByRole("status").textContent).toContain("— 3 محاضرة");
    expect(screen.getAllByRole("article")).toHaveLength(3);

    fireEvent.change(input, { target: { value: "xyz" } });
    expect(screen.getByRole("heading", { name: arLectures.noResults.title })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "مسح البحث" }));
    expect((input as HTMLInputElement).value).toBe("");
    expect(screen.getAllByRole("article")).toHaveLength(PAGE_SIZE);
  });

  it("view switcher: radio group switches grid and list", () => {
    render(<LectureLibrary state={READY} copy={arLectures} locale="ar" />);
    const group = screen.getByRole("radiogroup", { name: "طريقة العرض" });
    const list = within(group).getByRole("radio", { name: "عرض قائمة" });
    fireEvent.click(list);
    expect(list.getAttribute("aria-checked")).toBe("true");
    expect(document.querySelector("[data-lectures-results=list]")).toBeTruthy();
    expect(document.querySelectorAll("[data-lecture-card=list]")).toHaveLength(PAGE_SIZE);
    fireEvent.keyDown(list, { key: "ArrowLeft" });
    expect(document.querySelector("[data-lectures-results=grid]")).toBeTruthy();
  });

  it("English renders the same structure, LTR copy", () => {
    render(<LectureLibrary state={READY} copy={enLectures} locale="en" />);
    expect(screen.getByText("Showing 6 of 12 lectures")).toBeTruthy();
    expect(screen.getAllByText("Oct 28, 2026").length).toBeGreaterThan(0);
  });
});
