// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import arCopy from "@/i18n/messages/ar/aiTutor.json";
import enCopy from "@/i18n/messages/en/aiTutor.json";
import { ROUTES } from "@/i18n/routes";

import {
  TutorExperience,
  TutorUnavailable,
  type TutorDemoState,
} from "./components/TutorExperience";
import { STEP_MS, nextSpeed } from "./model/tutor";
import {
  TUTOR_LESSON_FIXTURE,
  TUTOR_QUIZ_FIXTURE,
  TUTOR_SAMPLE_CONVERSATION,
} from "./model/tutor.fixture";

/* Phase 13 (Batch 03): AI Tutor — fixed sample lesson, no AI answers. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function tutor(initial: TutorDemoState = "setup") {
  return render(
    <NextIntlClientProvider locale="ar" messages={null}>
      <TutorExperience
        copy={arCopy}
        lesson={TUTOR_LESSON_FIXTURE.ar}
        quiz={TUTOR_QUIZ_FIXTURE.ar}
        sample={TUTOR_SAMPLE_CONVERSATION.ar}
        initial={initial}
        backPath={ROUTES["dev.lectureDetailsFixture"]}
        libraryPath={ROUTES["dev.lecturesFixture"]}
      />
    </NextIntlClientProvider>,
  );
}

const q = (c: ParentNode, attr: string) => {
  const el = c.querySelector<HTMLElement>(`[${attr}]`);
  if (!el) throw new Error(`missing ${attr}`);
  return el;
};

describe("ai tutor model", () => {
  it("locales match and Figma copy is verbatim", () => {
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
    expect(arCopy.header.title).toBe("مدرّسك الذكي مع مُنصت");
    expect(arCopy.setup.start).toBe("ابدأ الشرح");
    expect(TUTOR_LESSON_FIXTURE.ar.steps).toHaveLength(5);
    expect(TUTOR_LESSON_FIXTURE.en.steps).toHaveLength(5);
  });

  it("cycles speeds", () => {
    expect(nextSpeed(1)).toBe(1.5);
    expect(nextSpeed(2)).toBe(1);
  });
});

describe("TutorExperience", () => {
  it("setup → workspace with the chosen avatar", () => {
    const { container } = tutor();
    fireEvent.click(q(q(container, 'data-tutor-avatar="nour"'), "type"));
    fireEvent.click(q(container, "data-tutor-start"));
    expect(q(container, "data-tutor-page").getAttribute("data-tutor-page")).toBe("workspace");
    expect(q(container, "data-tutor-avatar-panel").textContent).toContain(arCopy.avatars.nour.name);
  });

  it("plays the sample lesson to completion and offers the summary", () => {
    vi.useFakeTimers();
    const { container } = tutor("workspace");
    fireEvent.click(q(container, 'data-tutor-play="play"'));
    expect(q(container, "data-tutor-status").getAttribute("data-tutor-status")).toBe("active");
    for (let i = 0; i < 5; i += 1) act(() => vi.advanceTimersByTime(STEP_MS));
    expect(q(container, "data-tutor-status").getAttribute("data-tutor-status")).toBe("done");
    const completion = q(document.body, "data-tutor-completion");
    expect(completion.textContent).toContain("5");
  });

  it("navigates steps and variants without auto-play", () => {
    const { container } = tutor("workspace");
    fireEvent.click(q(container, "data-tutor-next"));
    expect(q(container, "data-tutor-board").getAttribute("data-tutor-board")).toBe("2");
    fireEvent.click(q(container, 'data-tutor-quick="simpler"'));
    expect(q(container, "data-tutor-board").getAttribute("data-tutor-board")).toBe("simpler");
    expect(container.textContent).toContain(arCopy.board.simplerChip);
  });

  it("never fabricates an answer: a typed question returns the designed error", () => {
    const { container } = tutor("workspace");
    const input = q(container, "data-tutor-input") as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: "ليه الشجرة متوازنة؟" } });
    fireEvent.submit(q(container, "data-tutor-form"));
    const entries = [...container.querySelectorAll("[data-tutor-entry]")].map((e) =>
      e.getAttribute("data-tutor-entry"),
    );
    expect(entries).toEqual(["user", "error"]);
    expect(container.textContent).toContain(arCopy.panel.errorTitle);
    fireEvent.click(q(container, "data-tutor-retry"));
    expect(container.querySelectorAll('[data-tutor-entry="sample"]')).toHaveLength(0);
  });

  it("sample conversation is labelled as a fixture", () => {
    const { container } = tutor("sample");
    expect(q(container, 'data-tutor-entry="sample"').textContent).toContain(
      arCopy.panel.sampleLabel,
    );
  });

  it("quick quiz confirms an answer and reports the real total", () => {
    const { container } = tutor("workspace");
    fireEvent.click(q(container, 'data-tutor-quick="quiz"'));
    expect(screen.getByText("سؤال 1 من 1 · نموذج توضيحي")).toBeTruthy();
    fireEvent.click(screen.getByText("Left Subtree"));
    fireEvent.click(q(document.body, "data-tutor-quiz-confirm"));
    expect(
      q(document.body, "data-tutor-quiz-feedback").getAttribute("data-tutor-quiz-feedback"),
    ).toBe("correct");
  });

  it.each<TutorDemoState>(["setup", "workspace", "error"])(
    "%s has no axe violations",
    async (s) => {
      const { container } = tutor(s);
      expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
    },
  );

  it("unavailable state", () => {
    const { container } = render(<TutorUnavailable copy={enCopy} />);
    expect(container.textContent).toContain(enCopy.unavailable);
  });
});
