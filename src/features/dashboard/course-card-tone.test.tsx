// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CourseCard, type CourseCardTone } from "./components/CourseCard";

/* Integration fix (PR #117 review): CourseCard accent tone. Mariam's delivered tests stay as received. */

afterEach(cleanup);

const renderCard = (tone?: CourseCardTone) =>
  render(
    <CourseCard
      copy={{ actionLabel: "فتح المقرر" }}
      code="CS202"
      name="Object-Oriented Programming"
      icon="box"
      progress={48}
      {...(tone ? { tone } : {})}
    />,
  ).container;

const parts = (root: HTMLElement) => ({
  card: root.querySelector("[data-dashboard-course-card]"),
  tile: root.querySelector("[data-cc-icon]")?.className ?? "",
  chip: root.querySelector("[data-cc-code]")?.className ?? "",
  bar: root.querySelector("[role='progressbar']"),
  fill: root.querySelector("[data-progress-fill]")?.className ?? "",
});

describe("CourseCard tone", () => {
  it("defaults to the delivered Electric Sky look", () => {
    const p = parts(renderCard());
    expect(p.card?.getAttribute("data-tone")).toBe("sky");
    expect(p.tile).toContain("bg-accent-electric-sky/14");
    expect(p.chip).toContain("text-accent-electric-sky");
    expect(p.bar?.getAttribute("data-tone")).toBe("sky");
  });

  it.each([
    ["info", "accent-info-blue", "info"],
    ["success", "accent-success-green", "success"],
  ] as const)("%s colours the tile, chip and fill from tokens", (tone, token, bar) => {
    const p = parts(renderCard(tone));
    expect(p.tile).toContain(`bg-${token}/14`);
    expect(p.tile).toContain(`text-${token}`);
    expect(p.chip).toContain(`bg-${token}/12`);
    expect(p.chip).toContain(`text-${token}`);
    expect(p.bar?.getAttribute("data-tone")).toBe(bar);
    expect(p.tile).not.toContain("electric-sky");
  });

  it("cobalt: Cobalt Edge tile and chip with Electric Sky content, gradient fill", () => {
    const p = parts(renderCard("cobalt"));
    expect(p.tile).toContain("bg-accent-cobalt-edge/40");
    expect(p.tile).toContain("text-accent-electric-sky");
    expect(p.chip).toContain("bg-accent-cobalt-edge/30");
    expect(p.fill).toContain("from-accent-cobalt-edge");
    expect(p.fill).toContain("to-accent-electric-sky");
  });

  it("a tone never enables the hover look", () => {
    const p = parts(renderCard("success"));
    expect(p.card?.getAttribute("data-interactive")).toBe("false");
    expect(p.card?.className).not.toContain("hover:");
  });
});
