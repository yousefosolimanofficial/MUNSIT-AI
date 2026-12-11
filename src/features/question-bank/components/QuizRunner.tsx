"use client";

import { useState } from "react";

import type { ROUTES } from "@/i18n/routes";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { EmptyState } from "@/shared/patterns/EmptyState";
import { Button } from "@/shared/ui/Button";

import {
  questionBankDemoStore,
  useQuestionBankDemo,
} from "../model/question-bank-demo-store.fixture";
import {
  newAttempt,
  questionsOf,
  type QuestionSet,
  type QuizAttempt,
  type QuizMode,
} from "../model/library";
import { AnswerReview, QuizResults, QuizSession } from "./QuizFlow";
import type { QuestionBankCopy } from "./ui";

/*
 * DEV DEMO ONLY: drives Quiz → Results → Answer Review for one sample set and persists the attempt
 * in the session demo store. There are no Results / Review routes yet (Handoff D-08 / D-09), so
 * those views are local to this page.
 */

export interface QuizRunnerLinks {
  readonly library: (typeof ROUTES)["dev.questionsFixture"];
  readonly lecture: (typeof ROUTES)["dev.lectureDetailsFixture"];
}

type View = "quiz" | "results" | "review";

export function QuizRunner({
  setId,
  seedSets,
  seedAttempts,
  copy,
  links,
  mode,
  initialView,
  timerSeconds,
}: {
  setId: string;
  seedSets: readonly QuestionSet[];
  seedAttempts: Readonly<Record<string, QuizAttempt>>;
  copy: QuestionBankCopy;
  links: QuizRunnerLinks;
  /** Start a fresh attempt in this mode (from the Mode dialog). */
  mode: QuizMode | null;
  initialView: "review" | null;
  /** Dev / test override of the exam timer length. */
  timerSeconds: number | null;
}) {
  const { sets, attempts } = useQuestionBankDemo(seedSets, seedAttempts, true);
  const router = useGuardedRouter();
  const set = sets.find((s) => s.id === setId);
  const stored = set ? attempts[set.id] : undefined;
  const [fresh] = useState(() => {
    const seed = seedSets.find((s) => s.id === setId);
    if (!seed || !mode) return null;
    const a = newAttempt(seed, mode);
    return timerSeconds !== null && mode === "exam" ? { ...a, remainingSeconds: timerSeconds } : a;
  });
  const [local, setLocal] = useState<QuizAttempt | null>(fresh);
  const attempt = local ?? stored ?? null;
  const [view, setView] = useState<View>(
    initialView === "review" && attempt?.submitted
      ? "review"
      : attempt?.submitted
        ? "results"
        : "quiz",
  );

  if (!set) {
    return (
      <EmptyState
        icon="help"
        title={copy.errors.loadFailed}
        description={copy.errors.notFound}
        actions={
          <Button onClick={() => router.push(links.library)}>{copy.results.backToBank}</Button>
        }
      />
    );
  }

  const save = (a: QuizAttempt) => {
    setLocal(a);
    questionBankDemoStore.saveAttempt(a);
  };
  const start = (a: QuizAttempt) => {
    save(a);
    setView("quiz");
  };
  const lecture = set.lectureId
    ? () => router.push({ pathname: links.lecture, query: { id: set.lectureId ?? "" } })
    : null;

  if (!attempt) {
    return (
      <EmptyState
        icon="help"
        title={copy.mode.title}
        actions={
          <>
            <Button onClick={() => start(newAttempt(set, "practice"))} data-qb-mode="practice">
              {copy.mode.practiceStart}
            </Button>
            <Button
              variant="secondary"
              onClick={() => start(newAttempt(set, "exam"))}
              data-qb-mode="exam"
            >
              {copy.mode.examStart}
            </Button>
          </>
        }
      />
    );
  }

  if (view === "quiz" && !attempt.submitted) {
    return (
      <QuizSession
        set={set}
        attempt={attempt}
        copy={copy}
        onChange={save}
        onExit={() => {
          questionBankDemoStore.saveAttempt(attempt);
          router.push(links.library);
        }}
        onSubmit={(final) => {
          save(final);
          setView("results");
        }}
      />
    );
  }

  if (view === "review") {
    return (
      <AnswerReview
        set={set}
        attempt={attempt}
        copy={copy}
        onBack={() => setView("results")}
        onLecture={lecture}
      />
    );
  }

  const wrong = questionsOf(set, attempt)
    .filter((q) => attempt.answers[q.id] !== q.correct)
    .map((q) => q.id);
  return (
    <QuizResults
      set={set}
      attempt={attempt}
      copy={copy}
      actions={{
        onReview: () => setView("review"),
        onPracticeMistakes: wrong.length ? () => start(newAttempt(set, "practice", wrong)) : null,
        onRetake: () => start(newAttempt(set, attempt.mode)),
        onBank: () => router.push(links.library),
        onLecture: lecture,
      }}
    />
  );
}
