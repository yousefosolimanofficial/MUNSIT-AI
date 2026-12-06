import type { RecentLecture } from "./recent-lectures";

/*
 * DEVELOPMENT FIXTURE ONLY (Dashboard D2). The three Figma rows of `Section / Recent Lectures`
 * (`2482:1485`), shown only on the development fixture page with its "sample data" banner. NOT
 * user data; it must never reach the production Dashboard. English dates are PROPOSED.
 *
 * Written as plain literals (no code runs at import), so the production bundle drops this module
 * even though the feature barrel re-exports it.
 */
export const RECENT_LECTURES_FIXTURE: Record<"ar" | "en", readonly RecentLecture[]> = {
  ar: [
    {
      id: "l2",
      title: "Lecture 2: Derivatives",
      courseLabel: "MATH101 — Calculus",
      dateLabel: "28 أكتوبر 2026",
      dateTime: "2026-10-28",
      status: "processing",
    },
    {
      id: "l3",
      title: "Lecture 3: Inheritance",
      courseLabel: "CS202 — Object-Oriented Programming",
      dateLabel: "24 أكتوبر 2026",
      dateTime: "2026-10-24",
      status: "ready",
    },
    {
      id: "l5",
      title: "Lecture 5: AVL Trees",
      courseLabel: "CS201 — Data Structures",
      dateLabel: "22 أكتوبر 2026",
      dateTime: "2026-10-22",
      status: "pending",
    },
  ],
  en: [
    {
      id: "l2",
      title: "Lecture 2: Derivatives",
      courseLabel: "MATH101 — Calculus",
      dateLabel: "Oct 28, 2026",
      dateTime: "2026-10-28",
      status: "processing",
    },
    {
      id: "l3",
      title: "Lecture 3: Inheritance",
      courseLabel: "CS202 — Object-Oriented Programming",
      dateLabel: "Oct 24, 2026",
      dateTime: "2026-10-24",
      status: "ready",
    },
    {
      id: "l5",
      title: "Lecture 5: AVL Trees",
      courseLabel: "CS201 — Data Structures",
      dateLabel: "Oct 22, 2026",
      dateTime: "2026-10-22",
      status: "pending",
    },
  ],
};
