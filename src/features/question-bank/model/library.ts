/*
 * AI Question Bank model (Roadmap Phase 15, Batch 02; Figma page 09 `2309:12690`).
 * No Question Bank backend contract exists: production resolves `UNAVAILABLE_QUESTION_BANK_SOURCE`
 * and shows an honest unavailable notice. These shapes are UI view-models, not an API contract.
 */

export const DIFFICULTIES = ["easy", "medium", "hard", "mixed"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** Kinds a quiz question can have in this UI. Short answers have no designed quiz screen. */
export const QUESTION_KINDS = ["mcq", "trueFalse"] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

export type OptionId = "a" | "b" | "c" | "d";

export interface QuizOption {
  readonly id: OptionId;
  readonly text: string;
}

export interface QuizQuestion {
  readonly id: string;
  readonly kind: QuestionKind;
  readonly prompt: string;
  readonly options: readonly QuizOption[];
  readonly correct: OptionId;
  readonly explanation: string;
  readonly topic: string;
}

export interface QuestionSet {
  readonly id: string;
  readonly title: string;
  readonly course: { readonly code: string; readonly name: string };
  readonly lecture: { readonly number: number; readonly title: string };
  /** Lecture Details id when the source lecture can be opened, else null. */
  readonly lectureId: string | null;
  readonly difficulty: Difficulty;
  /** ISO date. */
  readonly createdAt: string;
  readonly questions: readonly QuizQuestion[];
}

export type QuizMode = "practice" | "exam";

/** One run through a set (or a subset of it, for "practise your mistakes"). */
export interface QuizAttempt {
  readonly setId: string;
  readonly mode: QuizMode;
  /** Question ids in order for this attempt. */
  readonly questionIds: readonly string[];
  readonly answers: Readonly<Record<string, OptionId>>;
  /** Practice mode: questions whose answer was confirmed (feedback shown). */
  readonly confirmed: readonly string[];
  readonly marked: readonly string[];
  readonly current: number;
  readonly submitted: boolean;
  /** Exam mode with a timer: seconds left when last saved. */
  readonly remainingSeconds: number | null;
}

export type SetStatus = "ready" | "completed" | "inProgress";

export type QuestionBankState =
  | { readonly kind: "unavailable" }
  | { readonly kind: "loading" }
  | { readonly kind: "error" }
  | { readonly kind: "ready"; readonly sets: readonly QuestionSet[] };

export interface QuestionBankSource {
  load(): Promise<QuestionBankState>;
}

export const UNAVAILABLE_QUESTION_BANK_SOURCE: QuestionBankSource = {
  load: () => Promise.resolve({ kind: "unavailable" }),
};

export function resolveQuestionBank(source: QuestionBankSource): Promise<QuestionBankState> {
  return source.load();
}

export function setKinds(set: QuestionSet): readonly QuestionKind[] {
  return QUESTION_KINDS.filter((k) => set.questions.some((q) => q.kind === k));
}

export interface AttemptScore {
  readonly total: number;
  readonly correct: number;
  readonly wrong: number;
  readonly unanswered: number;
  /** 0–100, one decimal. */
  readonly percent: number;
}

export function questionsOf(set: QuestionSet, attempt: QuizAttempt): readonly QuizQuestion[] {
  const byId = new Map(set.questions.map((q) => [q.id, q]));
  return attempt.questionIds
    .map((id) => byId.get(id))
    .filter((q): q is QuizQuestion => q !== undefined);
}

export function scoreAttempt(set: QuestionSet, attempt: QuizAttempt): AttemptScore {
  const qs = questionsOf(set, attempt);
  let correct = 0;
  let unanswered = 0;
  for (const q of qs) {
    const a = attempt.answers[q.id];
    if (a === undefined) unanswered += 1;
    else if (a === q.correct) correct += 1;
  }
  const total = qs.length;
  return {
    total,
    correct,
    unanswered,
    wrong: total - correct - unanswered,
    percent: total === 0 ? 0 : Math.round((correct / total) * 1000) / 10,
  };
}

export interface TopicScore {
  readonly topic: string;
  readonly correct: number;
  readonly total: number;
}

/** Per-topic score in first-appearance order. */
export function topicScores(set: QuestionSet, attempt: QuizAttempt): readonly TopicScore[] {
  const map = new Map<string, { correct: number; total: number }>();
  for (const q of questionsOf(set, attempt)) {
    const t = map.get(q.topic) ?? { correct: 0, total: 0 };
    t.total += 1;
    if (attempt.answers[q.id] === q.correct) t.correct += 1;
    map.set(q.topic, t);
  }
  return [...map.entries()].map(([topic, v]) => ({ topic, ...v }));
}

/** A topic "needs review" when under 75% correct. */
export function needsReview(t: TopicScore): boolean {
  return t.total > 0 && t.correct / t.total < 0.75;
}

export function statusOf(attempt: QuizAttempt | undefined): SetStatus {
  if (!attempt) return "ready";
  return attempt.submitted ? "completed" : "inProgress";
}

export function newAttempt(
  set: QuestionSet,
  mode: QuizMode,
  questionIds: readonly string[] = set.questions.map((q) => q.id),
  timed = mode === "exam",
): QuizAttempt {
  return {
    setId: set.id,
    mode,
    questionIds,
    answers: {},
    confirmed: [],
    marked: [],
    current: 0,
    submitted: false,
    remainingSeconds: timed ? questionIds.length * 60 : null,
  };
}

export interface QuestionBankStats {
  /** Average percent of completed attempts, rounded, or null when none. */
  readonly average: number | null;
  readonly reviewed: number;
  readonly completed: number;
  readonly sets: number;
}

export function deriveStats(
  sets: readonly QuestionSet[],
  attempts: Readonly<Record<string, QuizAttempt>>,
): QuestionBankStats {
  const done = sets.flatMap((s) => {
    const a = attempts[s.id];
    return a?.submitted ? [scoreAttempt(s, a)] : [];
  });
  return {
    average: done.length
      ? Math.round(done.reduce((sum, d) => sum + d.percent, 0) / done.length)
      : null,
    reviewed: done.reduce((sum, d) => sum + d.total - d.unanswered, 0),
    completed: done.length,
    sets: sets.length,
  };
}

export const SET_SORTS = ["newest", "oldest", "name", "score"] as const;
export type SetSort = (typeof SET_SORTS)[number];
export const ALL = "all";

export interface SetQuery {
  readonly search: string;
  readonly course: string;
  readonly kind: QuestionKind | typeof ALL;
  readonly difficulty: Difficulty | typeof ALL;
  readonly sort: SetSort;
}

export const DEFAULT_SET_QUERY: SetQuery = {
  search: "",
  course: ALL,
  kind: ALL,
  difficulty: ALL,
  sort: "newest",
};

export function setCourses(
  sets: readonly QuestionSet[],
): readonly { code: string; name: string }[] {
  const seen = new Map<string, string>();
  for (const s of sets) if (!seen.has(s.course.code)) seen.set(s.course.code, s.course.name);
  return [...seen.entries()].map(([code, name]) => ({ code, name }));
}

export function querySets(
  sets: readonly QuestionSet[],
  query: SetQuery,
  attempts: Readonly<Record<string, QuizAttempt>>,
): readonly QuestionSet[] {
  const q = query.search.trim().toLowerCase();
  const list = sets.filter(
    (s) =>
      (!q ||
        [s.title, s.course.code, s.course.name, s.lecture.title].some((v) =>
          v.toLowerCase().includes(q),
        )) &&
      (query.course === ALL || s.course.code === query.course) &&
      (query.kind === ALL || setKinds(s).includes(query.kind)) &&
      (query.difficulty === ALL || s.difficulty === query.difficulty),
  );
  const score = (s: QuestionSet) => {
    const a = attempts[s.id];
    return a?.submitted ? scoreAttempt(s, a).percent : -1;
  };
  const sorted = [...list];
  switch (query.sort) {
    case "newest":
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      break;
    case "oldest":
      sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      break;
    case "name":
      sorted.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case "score":
      sorted.sort((a, b) => score(b) - score(a));
      break;
  }
  return sorted;
}

/** Generator source (Figma Source Content `2408:3783`). */
export interface GeneratorSource {
  readonly id: string;
  readonly kind: "lecture" | "summary";
  readonly title: string;
  readonly course: string;
  readonly processing: boolean;
  /** Upper bound of questions the content can support (drives the "insufficient" state). */
  readonly maxQuestions: number;
}

export const COUNT_PRESETS = [5, 10, 15, 20] as const;

/** Custom count rule (Figma Invalid Count `2494:9656`): whole number 1–50. */
export function isValidCount(raw: string): boolean {
  if (!/^\d+$/.test(raw.trim())) return false;
  const n = Number(raw);
  return n >= 1 && n <= 50;
}
