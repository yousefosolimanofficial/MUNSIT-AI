// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import arCopy from "@/i18n/messages/ar/lectureDetail.json";
import enCopy from "@/i18n/messages/en/lectureDetail.json";

import { LectureWorkspace } from "./components/LectureWorkspace";
import {
  formatTimestamp,
  resolveLectureDetail,
  UNAVAILABLE_LECTURE_DETAIL_SOURCE,
} from "./model/detail";
import { LECTURE_DETAIL_FIXTURE } from "./model/lecture-detail.fixture";

/* Phase 11 (Batch 01): Lecture Details model and workspace behaviour. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

beforeAll(() => {
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: false,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  );
});
afterEach(cleanup);

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

describe("copy and model", () => {
  it("Arabic is verbatim from Figma page 05 and English has the same keys", () => {
    expect(arCopy.back).toBe("العودة إلى محاضراتي");
    expect(arCopy.tabs.transcript).toBe("التفريغ النصي");
    expect(arCopy.transcript.errorTitle).toBe("تعذر تحميل التفريغ النصي");
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
  });
  it("production source is unavailable", async () => {
    expect(await resolveLectureDetail(UNAVAILABLE_LECTURE_DETAIL_SOURCE, "x")).toEqual({
      kind: "unavailable",
    });
  });
  it("formats timestamps as mm:ss", () => {
    expect(formatTimestamp(272)).toBe("04:32");
    expect(formatTimestamp(-3)).toBe("00:00");
  });
});

describe("workspace", () => {
  it("timestamps and ±10 move the local player position", () => {
    render(<LectureWorkspace lecture={LECTURE_DETAIL_FIXTURE} copy={arCopy} />);
    const seek = screen.getByLabelText(arCopy.player.seek);
    fireEvent.click(screen.getByRole("button", { name: `${arCopy.transcript.seekTo} 04:32` }));
    expect(seek).toHaveProperty("value", "272");
    fireEvent.click(screen.getByRole("button", { name: arCopy.player.forward10 }));
    expect(seek).toHaveProperty("value", "282");
    fireEvent.click(screen.getByRole("button", { name: arCopy.player.back10 }));
    expect(seek).toHaveProperty("value", "272");
  });

  it("play is unavailable (no audio source)", () => {
    render(<LectureWorkspace lecture={LECTURE_DETAIL_FIXTURE} copy={arCopy} />);
    expect(
      screen.getByRole("button", { name: arCopy.player.play }).getAttribute("aria-disabled"),
    ).toBe("true");
  });

  it("the quiz reveals correct / incorrect feedback after confirming", () => {
    render(<LectureWorkspace lecture={LECTURE_DETAIL_FIXTURE} copy={arCopy} />);
    fireEvent.click(screen.getByRole("tab", { name: arCopy.tabs.questions }));
    const confirm = screen.getByRole("button", { name: arCopy.questions.confirm });
    expect(confirm).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("radio", { name: /في الـChild اليمين/ }));
    fireEvent.click(confirm);
    expect(screen.getByRole("status").textContent).toContain(arCopy.questions.incorrect);
  });

  it("transcript search filters entries; slides navigate", () => {
    render(<LectureWorkspace lecture={LECTURE_DETAIL_FIXTURE} copy={arCopy} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "توازن" } });
    expect(screen.getAllByRole("listitem").filter((li) => li.closest("ol"))).toHaveLength(1);
    fireEvent.click(screen.getByRole("tab", { name: arCopy.tabs.slides }));
    fireEvent.click(screen.getByRole("button", { name: arCopy.slides.next }));
    const active = document.querySelector("[data-slide-index] [data-slide-art]");
    expect(active?.getAttribute("aria-label")).toContain("Binary Search Tree Property");
    expect(active?.getAttribute("data-slide-art")).toBe("property");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <LectureWorkspace lecture={LECTURE_DETAIL_FIXTURE} copy={arCopy} />,
    );
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });
});
