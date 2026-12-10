import type { Lecture, LectureCourse, LectureLibrarySource } from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY (owner decision D-P10-3). Used by the labelled dev fixture page and
 * tests, never by the production route. None of it is user data, and nothing here calls or
 * simulates a backend.
 *
 * - The first six are Figma's own sample cards (Desktop `2256:1463`, "Sample content only").
 * - The other six are SAMPLE rows added so "عرض المزيد" can show "6 من 12" as Figma draws it.
 *   Titles follow the Figma pattern; they are not Figma copy.
 */

const DS: LectureCourse = { id: "cs201", code: "CS201", name: "Data Structures" };
const OOP: LectureCourse = { id: "cs202", code: "CS202", name: "Object-Oriented Programming" };
const CALC: LectureCourse = { id: "math101", code: "MATH101", name: "Calculus" };
const AI: LectureCourse = { id: "ai301", code: "AI301", name: "Artificial Intelligence" };

export const LECTURES_FIXTURE: readonly Lecture[] = [
  /* Figma samples. */
  {
    id: "fx-01",
    title: "Lecture 2: Derivatives",
    course: CALC,
    date: "2026-10-28",
    durationSeconds: 51 * 60 + 42,
    status: "processing",
    art: "derivatives",
  },
  {
    id: "fx-02",
    title: "Lecture 3: Inheritance",
    course: OOP,
    date: "2026-10-24",
    durationSeconds: 38 * 60 + 5,
    status: "ready",
    art: "inheritance",
  },
  {
    id: "fx-03",
    title: "Lecture 4: Binary Search Trees",
    course: DS,
    date: "2026-10-26",
    durationSeconds: 42 * 60 + 18,
    status: "ready",
    art: "bst",
  },
  {
    id: "fx-04",
    title: "Lecture 3: Integration",
    course: CALC,
    date: "2026-10-27",
    durationSeconds: null,
    status: "failed",
    art: "integration",
  },
  {
    id: "fx-05",
    title: "Lecture 5: AVL Trees",
    course: DS,
    date: "2026-10-28",
    durationSeconds: null,
    status: "pending",
    art: "avl",
  },
  {
    id: "fx-06",
    title: "Lecture 1: Intro to AI",
    course: AI,
    date: "2026-10-22",
    durationSeconds: 47 * 60 + 30,
    status: "ready",
    art: "ai",
  },
  /* SAMPLE rows (not Figma copy). */
  {
    id: "fx-07",
    title: "Lecture 1: Limits",
    course: CALC,
    date: "2026-10-14",
    durationSeconds: 44 * 60 + 10,
    status: "ready",
    art: null,
  },
  {
    id: "fx-08",
    title: "Lecture 2: Classes and Objects",
    course: OOP,
    date: "2026-10-17",
    durationSeconds: 40 * 60 + 2,
    status: "ready",
    art: null,
  },
  {
    id: "fx-09",
    title: "Lecture 3: Linked Lists",
    course: DS,
    date: "2026-10-19",
    durationSeconds: 36 * 60 + 47,
    status: "ready",
    art: null,
  },
  {
    id: "fx-10",
    title: "Lecture 2: Search Algorithms",
    course: AI,
    date: "2026-10-20",
    durationSeconds: 49 * 60 + 15,
    status: "processing",
    art: null,
  },
  {
    id: "fx-11",
    title: "Lecture 4: Polymorphism",
    course: OOP,
    date: "2026-10-12",
    durationSeconds: null,
    status: "pending",
    art: null,
  },
  {
    id: "fx-12",
    title: "Lecture 1: Arrays and Complexity",
    course: DS,
    date: "2026-10-10",
    durationSeconds: 33 * 60 + 58,
    status: "ready",
    art: null,
  },
];

/** DEVELOPMENT FIXTURE ONLY: a source that reports the twelve samples. */
export const FIXTURE_LECTURE_SOURCE: LectureLibrarySource = {
  listLectures: () =>
    Promise.resolve({ kind: "ready", lectures: LECTURES_FIXTURE, partial: false }),
};
