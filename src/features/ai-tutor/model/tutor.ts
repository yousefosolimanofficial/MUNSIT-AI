/*
 * AI Tutor model (Phase 13, Batch 03). No AI service is connected: the production source is
 * always unavailable, and the dev demo plays a fixed sample lesson taken from Figma. The tutor
 * never produces an answer to a typed question — asking returns the designed error state.
 */

export type TutorAvatarId = "adam" | "nour" | "munsit";
export type TutorLevel = "simple" | "medium" | "advanced";
export type TutorMethod = "steps" | "examples" | "quick";
export type TutorLanguage = "ar" | "en";

export type TutorSettings = {
  avatar: TutorAvatarId;
  level: TutorLevel;
  method: TutorMethod;
  language: TutorLanguage;
};

export const TUTOR_AVATARS: readonly { id: TutorAvatarId; image: string }[] = [
  { id: "adam", image: "/images/tutor/adam.png" },
  { id: "nour", image: "/images/tutor/nour.png" },
  { id: "munsit", image: "/images/tutor/munsit.png" },
];
export const TUTOR_LEVELS: readonly TutorLevel[] = ["simple", "medium", "advanced"];
export const TUTOR_METHODS: readonly TutorMethod[] = ["steps", "examples", "quick"];
export const TUTOR_LANGUAGES: readonly TutorLanguage[] = ["ar", "en"];

export const DEFAULT_TUTOR_SETTINGS: TutorSettings = {
  avatar: "adam",
  level: "medium",
  method: "steps",
  language: "ar",
};

/** Tree node visual state on the whiteboard (Figma Smart Whiteboard 2348:1566). */
export type NodeState = "default" | "active" | "visited" | "found";

export type BoardNodeValue = 50 | 30 | 70 | 20 | 40 | 60 | 80;
export const TREE_NODES: readonly BoardNodeValue[] = [50, 30, 70, 20, 40, 60, 80];

export type BoardFrame = {
  title: string;
  text: string;
  /** Short labels drawn on the board (root tag, comparison hints, result). */
  labels: string[];
  nodes: Partial<Record<BoardNodeValue, NodeState>>;
};

export type TutorLesson = {
  course: string;
  lecture: string;
  /** Lecture topic as used inside sentences ("Binary Search Trees"). */
  topic: string;
  source: string;
  steps: BoardFrame[];
  simpler: BoardFrame;
  example: BoardFrame;
  suggestions: string[];
  summary: string[];
};

export type QuizQuestion = {
  prompt: string;
  options: { id: string; label: string }[];
  correct: string;
  explanation: string;
};

/** A frame shown on the board: a lesson step, or one of the two extra variants. */
export type BoardView = { kind: "step"; index: number } | { kind: "simpler" } | { kind: "example" };

export function frameOf(lesson: TutorLesson, view: BoardView): BoardFrame | undefined {
  if (view.kind === "simpler") return lesson.simpler;
  if (view.kind === "example") return lesson.example;
  return lesson.steps[view.index];
}

/** Explanation playback speed; each step lasts `STEP_MS / speed`. */
export const TUTOR_SPEEDS = [1, 1.5, 2] as const;
export type TutorSpeed = (typeof TUTOR_SPEEDS)[number];
export const STEP_MS = 6000;

export function nextSpeed(speed: TutorSpeed): TutorSpeed {
  const i = TUTOR_SPEEDS.indexOf(speed);
  return TUTOR_SPEEDS[(i + 1) % TUTOR_SPEEDS.length] ?? 1;
}

export type TutorSource =
  { kind: "unavailable" } | { kind: "ready"; lesson: TutorLesson; quiz: QuizQuestion[] };

export const UNAVAILABLE_TUTOR_SOURCE: TutorSource = { kind: "unavailable" };

/** Conversation entries. Only user questions and the honest error are ever appended. */
export type ChatEntry =
  | { id: string; kind: "user"; text: string }
  | { id: string; kind: "error"; question: string }
  | { id: string; kind: "sample"; text: string };
