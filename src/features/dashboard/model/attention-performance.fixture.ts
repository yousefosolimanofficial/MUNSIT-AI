import type { AttentionTopic, PerformanceSeries } from "./attention-performance";

/*
 * DEVELOPMENT FIXTURE ONLY (Dashboard D6). The Figma examples of `Row / Chart + Attention`
 * (`2220:270`), shown only on the development fixture page with its "sample data" banner. They are
 * NOT user data and must never reach the production Dashboard. The topic order is the explicit
 * Figma order. Scores are read from the Figma plot (`2222:339`: points on the 40–100 grid).
 */
export const NEEDS_ATTENTION_FIXTURE: readonly AttentionTopic[] = [
  {
    id: "t1",
    name: "AVL Rotations",
    course: "CS201 — Data Structures",
    understanding: 25,
    level: "weak",
  },
  {
    id: "t2",
    name: "Worst Case Complexity",
    course: "CS201 — Data Structures",
    understanding: 50,
    level: "medium",
  },
  {
    id: "t3",
    name: "Recursion",
    course: "CS202 — Object-Oriented Programming",
    understanding: 58,
    level: "medium",
  },
];

export const PERFORMANCE_FIXTURE: PerformanceSeries = {
  domain: { min: 40, max: 100 },
  ticks: [100, 80, 60, 40],
  points: [
    { week: 1, score: 58 },
    { week: 2, score: 64 },
    { week: 3, score: 61 },
    { week: 4, score: 70 },
    { week: 5, score: 68 },
    { week: 6, score: 74 },
    { week: 7, score: 78 },
    { week: 8, score: 76 },
  ],
};
