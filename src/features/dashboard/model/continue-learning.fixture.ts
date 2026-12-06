import type { ContinueLearningLecture } from "./continue-learning";

/*
 * DEVELOPMENT FIXTURE ONLY (Dashboard D2). Figma's example lecture (`2217:178`), shown only on the
 * development fixture page with its "sample data" banner. NOT user data; it must never reach the
 * production Dashboard. No sample thumbnail: the Figma "BST Diagram" art is not recreated (U-03).
 */
export const CONTINUE_LEARNING_FIXTURE: ContinueLearningLecture = {
  courseLabel: "CS201 — Data Structures",
  lectureTitle: "Lecture 4: Binary Search Trees",
  progress: 65,
  durationLabel: "42:18",
};
