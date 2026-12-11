// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { useState } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import arCopy from "@/i18n/messages/ar/questionBank.json";
import enCopy from "@/i18n/messages/en/questionBank.json";

import { QuestionBankPage } from "./components/QuestionBankPage";
import { AnswerReview, QuizResults, QuizSession } from "./components/QuizFlow";
import { QuizGeneratorForm } from "./components/QuizGenerator";
import {
  DEFAULT_SET_QUERY,
  deriveStats,
  isValidCount,
  newAttempt,
  querySets,
  resolveQuestionBank,
  scoreAttempt,
  topicScores,
  UNAVAILABLE_QUESTION_BANK_SOURCE,
  type QuestionSet,
  type QuizAttempt,
} from "./model/library";
import {
  GENERATOR_SOURCES_FIXTURE,
  QUESTION_SETS_FIXTURE,
  QUIZ_ATTEMPTS_FIXTURE,
} from "./model/question-bank.fixture";

/* Phase 15 (Batch 02): AI Question Bank. */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
afterEach(cleanup);
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

function keysDeep(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return [prefix];
  return Object.entries(value).flatMap(([k, v]) => keysDeep(v, prefix ? `${prefix}.${k}` : k));
}

function bst(): QuestionSet {
  const s = QUESTION_SETS_FIXTURE.find((x) => x.id === "qs-bst");
  if (!s) throw new Error("fixture missing");
  return s;
}

function bstAttempt(): QuizAttempt {
  const a = QUIZ_ATTEMPTS_FIXTURE["qs-bst"];
  if (!a) throw new Error("fixture missing");
  return a;
}

function Harness({ start }: { start: QuizAttempt }) {
  const [a, setA] = useState(start);
  return (
    <QuizSession
      set={bst()}
      attempt={a}
      copy={arCopy}
      onChange={setA}
      onExit={() => undefined}
      onSubmit={() => undefined}
    />
  );
}

describe("question bank model", () => {
  it("copy is verbatim and locales match", () => {
    expect(arCopy.title).toBe("بنك الأسئلة الذكي");
    expect(arCopy.empty.title).toBe("لسه مفيش اختبارات هنا!");
    expect(keysDeep(enCopy)).toEqual(keysDeep(arCopy));
  });

  it("production source is unavailable", async () => {
    expect(await resolveQuestionBank(UNAVAILABLE_QUESTION_BANK_SOURCE)).toEqual({
      kind: "unavailable",
    });
  });

  it("scores the seeded BST attempt as 13 / 15 with weak topics", () => {
    const sc = scoreAttempt(bst(), bstAttempt());
    expect(sc).toMatchObject({ total: 15, correct: 13, wrong: 2, unanswered: 0, percent: 86.7 });
    const topics = topicScores(bst(), bstAttempt());
    expect(topics.map((t) => [t.topic, t.correct, t.total])).toEqual([
      ["BST Fundamentals", 4, 4],
      ["Tree Traversal", 3, 4],
      ["Search Operations", 4, 4],
      ["Tree Complexity", 2, 3],
    ]);
  });

  it("derives stats only from submitted attempts", () => {
    const stats = deriveStats(QUESTION_SETS_FIXTURE, QUIZ_ATTEMPTS_FIXTURE);
    expect(stats).toEqual({ average: 83, reviewed: 20, completed: 2, sets: 6 });
    expect(deriveStats(QUESTION_SETS_FIXTURE, {}).average).toBeNull();
  });

  it("filters, searches and sorts sets", () => {
    const q = (patch: Partial<typeof DEFAULT_SET_QUERY>) =>
      querySets(
        QUESTION_SETS_FIXTURE,
        { ...DEFAULT_SET_QUERY, ...patch },
        QUIZ_ATTEMPTS_FIXTURE,
      ).map((s) => s.id);
    expect(q({ difficulty: "hard" })).toEqual(["qs-derivatives"]);
    expect(q({ search: "avl" })).toEqual(["qs-avl"]);
    expect(q({ course: "CS201" })).toEqual(["qs-bst", "qs-avl"]);
    expect(q({ sort: "score" }).slice(0, 2)).toEqual(["qs-bst", "qs-derivatives"]);
    expect(q({ kind: "trueFalse" })).not.toContain("qs-inheritance");
  });

  it("validates custom counts", () => {
    expect(isValidCount("12")).toBe(true);
    for (const bad of ["0", "51", "-3", "2.5", "abc", ""]) expect(isValidCount(bad)).toBe(false);
  });
});

describe("question bank screens", () => {
  it("production page shows the unavailable notice and no cards", async () => {
    const { container } = render(
      <QuestionBankPage state={{ kind: "unavailable" }} copy={arCopy} locale="ar" />,
    );
    expect(screen.getByText(arCopy.states.unavailable)).toBeTruthy();
    expect(container.querySelector("[data-qb-card]")).toBeNull();
    expect((await axe(container, AXE_OPTIONS)).violations).toEqual([]);
  });

  it("ready page without demo keeps actions unavailable", () => {
    const { container } = render(
      <QuestionBankPage
        state={{ kind: "ready", sets: QUESTION_SETS_FIXTURE }}
        copy={arCopy}
        locale="ar"
      />,
    );
    expect(container.querySelectorAll("[data-qb-card]")).toHaveLength(6);
    expect(
      screen.getAllByRole("button", { name: arCopy.card.start })[0]?.getAttribute("aria-disabled"),
    ).toBe("true");
  });

  it("practice mode confirms an answer and shows feedback", () => {
    const { container } = render(<Harness start={newAttempt(bst(), "practice")} />);
    fireEvent.click(container.querySelector('[data-qb-option="a"] input') as HTMLInputElement);
    fireEvent.click(screen.getByRole("button", { name: arCopy.quiz.confirm }));
    expect(container.querySelector('[data-qb-feedback="correct"]')).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: arCopy.quiz.next }));
    expect(container.querySelector('[data-qb-question="bst-2"]')).toBeTruthy();
  });

  it("marks questions and jumps with the navigator", () => {
    const { container } = render(<Harness start={newAttempt(bst(), "exam", undefined, false)} />);
    fireEvent.click(container.querySelector("[data-qb-mark]") as HTMLElement);
    expect(container.querySelector("[data-qb-mark]")?.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(container.querySelector('[data-qb-nav-item="15"]') as HTMLElement);
    expect(container.querySelector('[data-qb-question="bst-15"]')).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: arCopy.quiz.finish })[0] as HTMLElement);
    expect(
      screen.getByText(arCopy.quiz.submitDialog.warningGeneric.replace("{count}", "15")),
    ).toBeTruthy();
  });

  it("exam timer counts down and expires", () => {
    vi.useFakeTimers();
    try {
      const start = { ...newAttempt(bst(), "exam"), remainingSeconds: 2 };
      const { container } = render(<Harness start={start} />);
      expect(container.querySelector("[data-qb-timer]")?.textContent).toContain("00:02");
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByText(arCopy.quiz.timeDialog.title)).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("results and review show the computed score and filters", () => {
    const actions = {
      onReview: vi.fn(),
      onPracticeMistakes: vi.fn(),
      onRetake: vi.fn(),
      onBank: vi.fn(),
      onLecture: null,
    };
    const { container, unmount } = render(
      <QuizResults set={bst()} attempt={bstAttempt()} copy={arCopy} actions={actions} />,
    );
    expect(container.querySelector("[data-qb-result-score]")?.textContent).toContain("13 / 15");
    unmount();
    const review = render(
      <AnswerReview
        set={bst()}
        attempt={bstAttempt()}
        copy={arCopy}
        onBack={vi.fn()}
        onLecture={null}
      />,
    );
    fireEvent.click(
      review.container.querySelector('[data-qb-review-filter="wrong"]') as HTMLElement,
    );
    expect(review.container.querySelectorAll("[data-qb-review-item]")).toHaveLength(2);
  });

  it("generator validates and never generates questions", () => {
    const { container } = render(
      <QuizGeneratorForm
        sources={GENERATOR_SOURCES_FIXTURE}
        copy={arCopy}
        enabled
        onBack={vi.fn()}
        onOpenSample={vi.fn()}
      />,
    );
    const generate = () =>
      fireEvent.click(container.querySelector("[data-qg-generate]") as HTMLElement);
    generate();
    expect(container.querySelector('[data-qg-error="source"]')).toBeTruthy();
    fireEvent.click(container.querySelector('[data-qg-source="fx-05"] input') as HTMLInputElement);
    fireEvent.click(container.querySelector('[data-qg-count="custom"]') as HTMLInputElement);
    const custom = container.querySelector("[data-qg-custom]") as HTMLInputElement;
    fireEvent.change(custom, { target: { value: "0" } });
    fireEvent.blur(custom);
    expect(container.querySelector('[data-qg-error="count"]')).toBeTruthy();
    fireEvent.change(custom, { target: { value: "12" } });
    generate();
    expect(container.querySelector('[data-qg-outcome="insufficient"]')).toBeTruthy();
    fireEvent.change(custom, { target: { value: "8" } });
    generate();
    expect(container.querySelector('[data-qg-outcome="unavailable"]')).toBeTruthy();
    expect(
      container.querySelector('[data-qg-source="fx-06"] input')?.hasAttribute("disabled"),
    ).toBe(true);
  });
});
