// @vitest-environment jsdom
import { createRef } from "react";

import { cleanup, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it } from "vitest";

import { normalizeProgress, ProgressBar, type ProgressBarTone } from "./ProgressBar";

/*
 * Progress Bar tests (Phase 09 P0-2, Figma `2210:303`). jsdom does not apply Tailwind CSS, so
 * styles are checked as class names; the rendered geometry and direction are checked in Chromium
 * (tests/e2e/dev-components-progress-bar.spec.ts).
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

afterEach(cleanup);

function classesOf(element: Element | null | undefined): string[] {
  return (element?.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
}

function fillOf(bar: Element): HTMLElement | null {
  return bar.querySelector<HTMLElement>("[data-progress-fill]");
}

describe("normalizeProgress", () => {
  it.each([
    [0, 0],
    [65, 65],
    [100, 100],
    [64.6, 65],
    [0.4, 0],
  ])("%s → %s", (input, expected) => {
    expect(normalizeProgress(input)).toBe(expected);
  });

  it.each([undefined, null, Number.NaN, Infinity, -Infinity, -1, -0.1, 100.1, 101])(
    "%s → null (nothing invented)",
    (input) => {
      expect(normalizeProgress(input)).toBeNull();
    },
  );
});

describe("ProgressBar", () => {
  it("exposes progressbar semantics with min 0, max 100 and the value", () => {
    render(<ProgressBar value={65} aria-label="Progress" />);
    const bar = screen.getByRole("progressbar", { name: "Progress" });
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(bar.getAttribute("aria-valuenow")).toBe("65");
  });

  it("can be named by another element", () => {
    render(
      <>
        <h3 id="course">Data Structures</h3>
        <ProgressBar value={40} aria-labelledby="course" />
      </>,
    );
    expect(screen.getByRole("progressbar", { name: "Data Structures" })).toBeTruthy();
  });

  it("fill width equals the normalized value, so a label from normalizeProgress matches it", () => {
    const value = 64.6;
    render(<ProgressBar value={value} aria-label="Progress" />);
    const bar = screen.getByRole("progressbar");
    const fill = fillOf(bar);
    expect(fill?.style.width).toBe(`${normalizeProgress(value)}%`);
    expect(bar.getAttribute("aria-valuenow")).toBe(String(normalizeProgress(value)));
    expect(fill?.getAttribute("aria-hidden")).toBe("true");
  });

  it("0 renders an empty track; 100 a full fill", () => {
    const { rerender } = render(<ProgressBar value={0} aria-label="Progress" />);
    expect(fillOf(screen.getByRole("progressbar"))?.style.width).toBe("0%");
    rerender(<ProgressBar value={100} aria-label="Progress" />);
    expect(fillOf(screen.getByRole("progressbar"))?.style.width).toBe("100%");
  });

  it.each([undefined, null, Number.NaN, -1, 101])("value %s renders nothing", (value) => {
    const { container } = render(<ProgressBar value={value} aria-label="Progress" />);
    expect(container.innerHTML).toBe("");
  });

  it("track is 6 high, radius 3, white 8%, and always left-to-right", () => {
    render(<ProgressBar value={50} aria-label="Progress" />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("dir")).toBe("ltr");
    expect(classesOf(bar)).toEqual(
      expect.arrayContaining([
        "h-[6px]",
        "rounded-[3px]",
        "bg-text-primary/8",
        "overflow-hidden",
        "w-full",
      ]),
    );
    expect(classesOf(fillOf(bar))).toEqual(expect.arrayContaining(["rounded-[3px]", "h-full"]));
  });

  it.each<[ProgressBarTone | undefined, string]>([
    [undefined, "bg-accent-electric-sky"],
    ["sky", "bg-accent-electric-sky"],
    ["coral", "bg-accent-coral-pulse"],
    ["warning", "bg-semantic-warning"],
  ])("tone %s fills with %s", (tone, cls) => {
    render(<ProgressBar value={30} tone={tone} aria-label="Progress" />);
    expect(classesOf(fillOf(screen.getByRole("progressbar")))).toContain(cls);
  });

  it("merges className for layout and forwards the ref and data attributes", () => {
    const ref = createRef<HTMLDivElement>();
    render(<ProgressBar ref={ref} value={10} aria-label="Progress" className="mt-sm" data-x="1" />);
    const bar = screen.getByRole("progressbar");
    expect(ref.current).toBe(bar);
    expect(classesOf(bar)).toEqual(expect.arrayContaining(["mt-sm", "h-[6px]"]));
    expect(bar.getAttribute("data-x")).toBe("1");
  });

  it("turns the width transition off under reduced motion", () => {
    render(<ProgressBar value={10} aria-label="Progress" />);
    expect(classesOf(fillOf(screen.getByRole("progressbar")))).toContain(
      "motion-reduce:transition-none",
    );
  });

  it.each([
    ["ar", "rtl", "التقدّم"],
    ["en", "ltr", "Progress"],
  ])("has no axe violations (%s)", async (lang, dir, name) => {
    const { container } = render(
      <div lang={lang} dir={dir}>
        <ProgressBar value={65} aria-label={name} />
      </div>,
    );
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});
