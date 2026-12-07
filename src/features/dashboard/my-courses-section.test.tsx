// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { MyCoursesSection } from "./components/MyCoursesSection";
import { MY_COURSES_FIXTURE } from "./model/my-courses.fixture";

/* Dashboard D4 integration tests: the parent section of Mariam's CourseCard (M-03). */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const violations = async (el: Element) => (await axe(el, AXE_OPTIONS)).violations;

afterEach(cleanup);

const COPY = {
  title: arDashboard.myCourses.title,
  open: arDashboard.myCourses.open,
  unavailable: arDashboard.unavailableNotice,
};

describe("copy", () => {
  it("Arabic is verbatim from Figma (2219:220, 2210:207); English has the same keys", () => {
    expect(arDashboard.myCourses).toEqual({ title: "مقرراتي", open: "فتح المقرر" });
    expect(Object.keys(enDashboard.myCourses)).toEqual(Object.keys(arDashboard.myCourses));
  });
});

describe("MyCoursesSection", () => {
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
