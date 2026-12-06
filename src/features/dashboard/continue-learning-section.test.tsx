// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import arDashboard from "@/i18n/messages/ar/dashboard.json";
import enDashboard from "@/i18n/messages/en/dashboard.json";

import { ContinueLearningSection } from "./components/ContinueLearningSection";
import { CONTINUE_LEARNING_FIXTURE } from "./model/continue-learning.fixture";

/* Dashboard D2 integration tests: the parent section of Mariam's ContinueLearningCard (M-01). */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const violations = async (el: Element) => (await axe(el, AXE_OPTIONS)).violations;

afterEach(cleanup);

const COPY = {
  heading: arDashboard.continueLearning.heading,
  actionLabel: arDashboard.continueLearning.action,
  unavailable: arDashboard.unavailableNotice,
};

describe("copy", () => {
  it("Arabic is verbatim from Figma (2217:183, 2217:180); English has the same keys", () => {
    expect(arDashboard.continueLearning).toEqual({
      heading: "تابع من حيث توقفت",
      action: "متابعة المحاضرة",
    });
    expect(Object.keys(enDashboard.continueLearning)).toEqual(
      Object.keys(arDashboard.continueLearning),
    );
  });
});

describe("ContinueLearningSection", () => {
  it("ready: renders the delivered card with the lecture and an unavailable action", async () => {
    const { container } = render(
      <ContinueLearningSection
        state={{ status: "ready", lecture: CONTINUE_LEARNING_FIXTURE }}
        copy={COPY}
      />,
    );
    expect(container.querySelector("[data-dashboard-continue-learning]")).not.toBeNull();
    expect(screen.getByRole("region", { name: COPY.heading })).toBeTruthy();
    expect(container.textContent).toContain("Lecture 4: Binary Search Trees");
    const button = screen.getByRole("button", { name: COPY.actionLabel });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.closest("a")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("loading: heading and busy skeleton, no lecture or action", async () => {
    const { container } = render(
      <ContinueLearningSection state={{ status: "loading" }} copy={COPY} />,
    );
    expect(screen.getByRole("region", { name: COPY.heading })).toBeTruthy();
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
    expect(container.querySelector("[data-dashboard-continue-learning]")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });

  it("unavailable: heading and the unavailable message, never 0%", async () => {
    const { container } = render(
      <ContinueLearningSection state={{ status: "unavailable" }} copy={COPY} />,
    );
    expect(container.textContent).toContain(COPY.unavailable);
    expect(container.textContent).not.toContain("0%");
    expect(screen.queryByRole("button")).toBeNull();
    expect(await violations(container)).toEqual([]);
  });
});
