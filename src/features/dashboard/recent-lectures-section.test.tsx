// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { MAX_RECENT_LECTURES, RecentLecturesSection } from "./components/RecentLecturesSection";
import { RECENT_LECTURES_FIXTURE } from "./model/recent-lectures.fixture";

/* Dashboard D2 integration tests: the parent section of Mariam's RecentLectureRow (M-02). */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const violations = async (el: Element) => (await axe(el, AXE_OPTIONS)).violations;

afterEach(cleanup);

const COPY = {
  title: arDashboard.recentLectures.title,
  open: arDashboard.recentLectures.open,
  status: arDashboard.recentLectures.status,
  unavailable: arDashboard.unavailableNotice,
};

describe("copy", () => {
  it("Arabic section title is verbatim from Figma (2482:1487); English has the same keys", () => {
    expect(arDashboard.recentLectures.title).toBe("آخر المحاضرات");
    expect(Object.keys(enDashboard.recentLectures)).toEqual(
      Object.keys(arDashboard.recentLectures),
    );
    expect(Object.keys(enDashboard.recentLectures.status)).toEqual(
      Object.keys(arDashboard.recentLectures.status),
    );
  });
});

describe("RecentLecturesSection", () => {
  it("ready: a labelled section, rows in source order, localized status, unavailable Open", async () => {
    const { container } = render(
      <RecentLecturesSection
        state={{ status: "ready", items: RECENT_LECTURES_FIXTURE.ar }}
        copy={COPY}
      />,
    );
    const section = screen.getByRole("region", { name: COPY.title });
    const rows = within(section).getAllByRole("listitem");
    expect(rows.map((r) => r.querySelector("[data-rl-title]")?.textContent)).toEqual([
      "Lecture 2: Derivatives",
      "Lecture 3: Inheritance",
      "Lecture 5: AVL Trees",
    ]);
    expect(rows[0]?.querySelector("[data-rl-status]")?.textContent).toBe("قيد المعالجة");
    const buttons = within(section).getAllByRole("button", { name: COPY.open });
    expect(buttons).toHaveLength(3);
    buttons.forEach((b) => {
      expect(b.getAttribute("aria-disabled")).toBe("true");
      expect(b.closest("a")).toBeNull();
    });
    expect(await violations(container)).toEqual([]);
  });

  it("shows at most three lectures: the first three in the order supplied", () => {
    const five = [
      ...RECENT_LECTURES_FIXTURE.ar,
      { id: "x4", title: "Fourth", status: "failed" as const },
      { id: "x5", title: "Fifth", status: "ready" as const },
    ];
    render(<RecentLecturesSection state={{ status: "ready", items: five }} copy={COPY} />);
    const titles = screen
      .getAllByRole("listitem")
      .map((r) => r.querySelector("[data-rl-title]")?.textContent);
    expect(MAX_RECENT_LECTURES).toBe(3);
    expect(titles).toEqual([
      "Lecture 2: Derivatives",
      "Lecture 3: Inheritance",
      "Lecture 5: AVL Trees",
    ]);
    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("ready with no lectures renders nothing (no empty design; never fabricated)", () => {
    const { container } = render(
      <RecentLecturesSection state={{ status: "ready", items: [] }} copy={COPY} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("loading: heading and busy skeleton, no rows or actions", async () => {
    const { container } = render(
      <RecentLecturesSection state={{ status: "loading" }} copy={COPY} />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(COPY.title);
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(container.querySelector("[data-dashboard-recent-lecture]")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("unavailable: heading and the unavailable message, no rows", async () => {
    const { container } = render(
      <RecentLecturesSection state={{ status: "unavailable" }} copy={COPY} />,
    );
    expect(container.textContent).toContain(COPY.unavailable);
    expect(container.querySelector("[data-dashboard-recent-lecture]")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});
