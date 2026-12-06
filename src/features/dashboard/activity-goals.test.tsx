// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { RecentActivity } from "./components/RecentActivity";
import { UpcomingGoals } from "./components/UpcomingGoals";
import { goalProgress } from "./model/activity-goals";
import { RECENT_ACTIVITY_FIXTURE, UPCOMING_GOALS_FIXTURE } from "./model/activity-goals.fixture";

/*
 * Dashboard D5 tests (Recent Activity, Upcoming Goals). jsdom applies no Tailwind CSS: geometry is
 * checked in Chromium E2E. The sample items are the labelled development fixture.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const violations = async (el: Element) => (await axe(el, AXE_OPTIONS)).violations;

afterEach(cleanup);

const ACTIVITY_COPY = {
  title: arDashboard.activity.title,
  unavailable: arDashboard.unavailableNotice,
};
const GOALS_COPY = {
  title: arDashboard.goals.title,
  unavailable: arDashboard.unavailableNotice,
  status: arDashboard.goals.status,
};

describe("copy", () => {
  it("Arabic titles are verbatim from Figma (2220:369, 2220:343)", () => {
    expect(arDashboard.activity.title).toBe("النشاط الأخير");
    expect(arDashboard.goals.title).toBe("أهدافك القادمة");
  });

  it("goal status descriptions (owner decision 2026-12-06)", () => {
    expect(arDashboard.goals.status).toEqual({ done: "مكتمل", open: "غير مكتمل" });
    expect(enDashboard.goals.status).toEqual({ done: "Completed", open: "Not completed" });
  });

  it("English has the same keys", () => {
    expect(Object.keys(enDashboard.activity)).toEqual(Object.keys(arDashboard.activity));
    expect(Object.keys(enDashboard.goals)).toEqual(Object.keys(arDashboard.goals));
  });
});

describe("goalProgress", () => {
  it("counts only the goals given", () => {
    expect(goalProgress(UPCOMING_GOALS_FIXTURE.ar)).toEqual({ done: 1, total: 4 });
    expect(goalProgress([])).toEqual({ done: 0, total: 0 });
  });
});

describe("RecentActivity", () => {
  it("ready: a labelled section, an ordered list in Figma order, connectors between items", async () => {
    const { container } = render(
      <RecentActivity
        state={{ status: "ready", items: RECENT_ACTIVITY_FIXTURE.ar }}
        copy={ACTIVITY_COPY}
      />,
    );
    const section = screen.getByRole("region", { name: "النشاط الأخير" });
    const items = within(section).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(section.querySelector("ol")).not.toBeNull();
    expect(items.map((li) => li.getAttribute("data-dashboard-activity-item"))).toEqual([
      "lectureStudied",
      "quizCompleted",
      "aiQuestion",
      "summaryDownloaded",
    ]);
    expect(items[0]?.textContent).toBe("درست المحاضرة 4CS201 — Data Structuresمنذ ساعتين");
    // Indicator column is decorative; connectors on every item except the last.
    for (const [i, li] of items.entries()) {
      const column = li.firstElementChild;
      expect(column?.getAttribute("aria-hidden")).toBe("true");
      expect(column?.children).toHaveLength(i === items.length - 1 ? 1 : 2);
    }
    expect(container.querySelectorAll("a, button, [tabindex]")).toHaveLength(0);
    expect(await violations(container)).toEqual([]);
  });

  it("no hover classes, no hex, no physical left/right, no truncation", () => {
    const { container } = render(
      <RecentActivity
        state={{ status: "ready", items: RECENT_ACTIVITY_FIXTURE.ar }}
        copy={ACTIVITY_COPY}
      />,
    );
    const classes = [...container.querySelectorAll("[class]")].map((e) => e.className).join(" ");
    expect(classes).not.toMatch(/hover:|cursor-pointer/);
    expect(classes).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(classes).not.toMatch(/\b(ml|mr|pl|pr|left|right)-/);
    expect(classes).not.toMatch(/\b(truncate|line-clamp-)/);
  });

  it("loading: busy, four skeleton rows, no text content but the hidden label", async () => {
    const { container } = render(
      <RecentActivity state={{ status: "loading" }} copy={ACTIVITY_COPY} />,
    );
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.querySelectorAll("[data-dashboard-activity-item]")).toHaveLength(0);
    expect(container.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(4);
    expect(await violations(container)).toEqual([]);
  });

  it("unavailable: the approved message, no items, no numbers", async () => {
    const { container } = render(
      <RecentActivity state={{ status: "unavailable" }} copy={ACTIVITY_COPY} />,
    );
    expect(screen.getByRole("status").textContent).toBe(arDashboard.unavailableNotice);
    expect(container.querySelectorAll("li")).toHaveLength(0);
    expect(await violations(container)).toEqual([]);
  });
});

describe("UpcomingGoals", () => {
  it("ready: chip 1 / 4 (derived), each goal announced with its status, nothing operable", async () => {
    const { container } = render(
      <UpcomingGoals
        state={{ status: "ready", items: UPCOMING_GOALS_FIXTURE.ar }}
        copy={GOALS_COPY}
      />,
    );
    const section = screen.getByRole("region", { name: "أهدافك القادمة" });
    expect(section.querySelector("[data-dashboard-goals-progress]")?.textContent).toBe("1 / 4");
    // Each goal is read with its own status (visually hidden text in the same list item).
    const items = within(section).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "إنهاء المحاضرة 5: AVL Treesغير مكتمل",
      "حل اختبار للمحاضرة 4مكتمل",
      "مراجعة نقاط الضعفغير مكتمل",
      "رفع المحاضرة 6غير مكتمل",
    ]);
    for (const li of items) {
      const status = li.querySelector("[data-dashboard-goal-status]");
      expect(status?.className).toContain("sr-only");
      // The 24 indicator stays decorative.
      expect(li.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    }
    // Read-only: no control, no interactive role.
    expect(container.querySelectorAll("input, label, button, a, [role], [tabindex]")).toHaveLength(
      0,
    );
    expect(container.querySelectorAll("a, button, [tabindex]")).toHaveLength(0);
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
    expect(await violations(container)).toEqual([]);
  });

  it("loading: busy, no chip value, no goals", async () => {
    const { container } = render(<UpcomingGoals state={{ status: "loading" }} copy={GOALS_COPY} />);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(container.querySelector("[data-dashboard-goals-progress]")).toBeNull();
    expect(container.querySelectorAll("[data-dashboard-goal-status]")).toHaveLength(0);
    expect(await violations(container)).toEqual([]);
  });

  it("unavailable: the approved message; no chip, no illustration, no count", async () => {
    const { container } = render(
      <UpcomingGoals state={{ status: "unavailable" }} copy={GOALS_COPY} />,
    );
    expect(screen.getByRole("status").textContent).toBe(arDashboard.unavailableNotice);
    expect(container.querySelector("[data-dashboard-goals-progress]")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).not.toMatch(/\d/);
    expect(await violations(container)).toEqual([]);
  });
});
