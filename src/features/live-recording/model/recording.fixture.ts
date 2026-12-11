import type { RecordingContext } from "./recording";

/*
 * FIXTURE — development demo only (Phase 12, Batch 03). Course names follow the Lecture Library
 * fixture; the default lecture name is the Figma sample (`Lecture 5: AVL Trees`). Never imported
 * by production routes.
 */

export const RECORDING_CONTEXT_FIXTURE: RecordingContext = {
  courses: [
    { id: "cs201", name: "CS201 — Data Structures" },
    { id: "cs202", name: "CS202 — Object-Oriented Programming" },
    { id: "ai301", name: "AI301 — Artificial Intelligence" },
    { id: "math101", name: "MATH101 — Calculus" },
  ],
  courseId: "cs201",
  lectureName: "Lecture 5: AVL Trees",
};
