import type { MyCourse } from "./my-courses";

/*
 * DEVELOPMENT FIXTURE ONLY (Dashboard D4). The four Figma courses of `Section / My Courses`
 * (`2219:218`), shown only on the development fixture page with its "sample data" banner. NOT user
 * data; it must never reach the production Dashboard. Counts, progress and accent tones are the
 * Figma sample values; labels are formatted by the section (`myCourses.lectures`).
 *
 * Written as plain literals (no code runs at import), so the production bundle drops this module
 * even though the feature barrel re-exports it.
 */
export const MY_COURSES_FIXTURE: Record<"ar" | "en", readonly MyCourse[]> = {
  ar: [
    {
      id: "cs201",
      code: "CS201",
      name: "Data Structures",
      icon: "network",
      lectureCount: 24,
      progress: 65,
    },
    {
      id: "cs202",
      code: "CS202",
      tone: "info",
      name: "Object-Oriented Programming",
      icon: "box",
      lectureCount: 18,
      progress: 48,
    },
    {
      id: "math101",
      code: "MATH101",
      tone: "success",
      name: "Calculus",
      icon: "sigma",
      lectureCount: 20,
      progress: 82,
    },
    {
      id: "ai301",
      code: "AI301",
      tone: "cobalt",
      name: "Artificial Intelligence",
      icon: "cpu",
      lectureCount: 16,
      progress: 30,
    },
  ],
  en: [
    {
      id: "cs201",
      code: "CS201",
      name: "Data Structures",
      icon: "network",
      lectureCount: 24,
      progress: 65,
    },
    {
      id: "cs202",
      code: "CS202",
      tone: "info",
      name: "Object-Oriented Programming",
      icon: "box",
      lectureCount: 18,
      progress: 48,
    },
    {
      id: "math101",
      code: "MATH101",
      tone: "success",
      name: "Calculus",
      icon: "sigma",
      lectureCount: 20,
      progress: 82,
    },
    {
      id: "ai301",
      code: "AI301",
      tone: "cobalt",
      name: "Artificial Intelligence",
      icon: "cpu",
      lectureCount: 16,
      progress: 30,
    },
  ],
};
