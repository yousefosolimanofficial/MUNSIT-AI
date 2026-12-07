// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { createTranslator } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { MyCoursesSection } from "./components/MyCoursesSection";
import type { MyCourse } from "./model/my-courses";
import { MY_COURSES_FIXTURE } from "./model/my-courses.fixture";

/* Dashboard D4 integration tests: the parent section of Mariam's CourseCard (M-03). */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const violations = async (el: Element) => (await axe(el, AXE_OPTIONS)).violations;

afterEach(cleanup);

const tAr = createTranslator({
  locale: "ar",
  messages: { dashboard: arDashboard },
  namespace: "dashboard",
});
const tEn = createTranslator({
  locale: "en",
  messages: { dashboard: enDashboard },
  namespace: "dashboard",
});

const COPY = {
  title: arDashboard.myCourses.title,
  open: arDashboard.myCourses.open,
  unavailable: arDashboard.unavailableNotice,
  lectures: (count: number) => tAr("myCourses.lectures", { count }),
};

describe("copy", () => {
  it("Arabic is verbatim from Figma (2219:220, 2210:207); English has the same keys", () => {
    expect(arDashboard.myCourses.title).toBe("مقرراتي");
    expect(arDashboard.myCourses.open).toBe("فتح المقرر");
    expect(Object.keys(enDashboard.myCourses)).toEqual(Object.keys(arDashboard.myCourses));
  });
});

describe("lecture count plural (myCourses.lectures)", () => {
  it.each([
    [0, "0 محاضرة"],
    [1, "محاضرة واحدة"],
    [2, "محاضرتان"],
    [3, "3 محاضرات"],
    [10, "10 محاضرات"],
    [11, "11 محاضرة"],
    [24, "24 محاضرة"],
    [100, "100 محاضرة"],
  ])("Arabic %i → %s (Latin numerals)", (count, label) => {
    expect(tAr("myCourses.lectures", { count })).toBe(label);
  });

  it.each([
    [1, "1 lecture"],
    [2, "2 lectures"],
    [24, "24 lectures"],
  ])("English %i → %s", (count, label) => {
    expect(tEn("myCourses.lectures", { count })).toBe(label);
  });
});

const course = (n: number, extra: Partial<MyCourse> = {}): MyCourse => ({
  id: `c${n}`,
  code: `C${n}`,
  name: `Course ${n}`,
  icon: "box",
  ...extra,
});

describe("MyCoursesSection", () => {
  it("shows at most four courses: the first four in source order, unsorted", () => {
    const items = [5, 3, 9, 1, 7, 2].map((n) => course(n));
    render(<MyCoursesSection state={{ status: "ready", items }} copy={COPY} />);
    const codes = [...document.querySelectorAll("[data-cc-code]")].map((c) => c.textContent);
    expect(codes).toEqual(["C5", "C3", "C9", "C1"]);
  });

  it("formats lecture counts in the section; absent or invalid counts hide the label", () => {
    const items = [
      course(1, { lectureCount: 1 }),
      course(2, { lectureCount: 3 }),
      course(3),
      course(4, { lectureCount: 2.5 }),
    ];
    render(<MyCoursesSection state={{ status: "ready", items }} copy={COPY} />);
    const cards = [...document.querySelectorAll("[data-dashboard-course-card]")];
    expect(cards.map((c) => c.querySelector("[data-cc-lectures]")?.textContent ?? null)).toEqual([
      "محاضرة واحدة",
      "3 محاضرات",
      null,
      null,
    ]);
  });

  it("passes the caller's accent tone; no tone keeps the default sky", () => {
    render(
      <MyCoursesSection state={{ status: "ready", items: MY_COURSES_FIXTURE.ar }} copy={COPY} />,
    );
    const tones = [...document.querySelectorAll("[data-dashboard-course-card]")].map((c) =>
      c.getAttribute("data-tone"),
    );
    expect(tones).toEqual(["sky", "info", "success", "cobalt"]);
  });

  it("ready: a labelled section, cards in source order, non-interactive, unavailable action", async () => {
    const { container } = render(
      <MyCoursesSection state={{ status: "ready", items: MY_COURSES_FIXTURE.ar }} copy={COPY} />,
    );
    const section = screen.getByRole("region", { name: COPY.title });
    const cards = section.querySelectorAll("[data-dashboard-course-card]");
    expect([...cards].map((c) => c.querySelector("[data-cc-code]")?.textContent)).toEqual([
      "CS201",
      "CS202",
      "MATH101",
      "AI301",
    ]);
    cards.forEach((c) => expect(c.getAttribute("data-interactive")).toBe("false"));
    const buttons = within(section).getAllByRole("button", { name: COPY.open });
    expect(buttons).toHaveLength(4);
    buttons.forEach((b) => {
      expect(b.getAttribute("aria-disabled")).toBe("true");
      expect(b.closest("a")).toBeNull();
    });
    expect(await violations(container)).toEqual([]);
  });

  it("ready with no courses renders nothing (no empty design; never fabricated)", () => {
    const { container } = render(
      <MyCoursesSection state={{ status: "ready", items: [] }} copy={COPY} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("loading: heading and busy skeleton, no cards or actions", async () => {
    const { container } = render(<MyCoursesSection state={{ status: "loading" }} copy={COPY} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(COPY.title);
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(container.querySelector("[data-dashboard-course-card]")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("unavailable: heading and the unavailable message, never 0%", async () => {
    const { container } = render(
      <MyCoursesSection state={{ status: "unavailable" }} copy={COPY} />,
    );
    expect(container.textContent).toContain(COPY.unavailable);
    expect(container.textContent).not.toContain("0%");
    expect(container.querySelector("[data-dashboard-course-card]")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});
