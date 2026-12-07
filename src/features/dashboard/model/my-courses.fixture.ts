import type { MyCourse } from "./my-courses";

/*
 * DEVELOPMENT FIXTURE ONLY (Dashboard D4). The four Figma courses of `Section / My Courses`
 * (`2219:218`), shown only on the development fixture page with its "sample data" banner. NOT user
 * data; it must never reach the production Dashboard. English lecture labels are PROPOSED.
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
      lecturesLabel: "24 محاضرة",
      progress: 65,
    },
    {
      id: "cs202",
      code: "CS202",
      name: "Object-Oriented Programming",
      icon: "box",
      lecturesLabel: "18 محاضرة",
      progress: 48,
    },
    {
      id: "math101",
      code: "MATH101",
      name: "Calculus",
      icon: "sigma",
      lecturesLabel: "20 محاضرة",
      progress: 82,
    },
    {
      id: "ai301",
      code: "AI301",
      name: "Artificial Intelligence",
      icon: "cpu",
      lecturesLabel: "16 محاضرة",
      progress: 30,
    },
  ],
  en: [
    {
      id: "cs201",
      code: "CS201",
      name: "Data Structures",
      icon: "network",
      lecturesLabel: "24 lectures",
      progress: 65,
    },
    {
      id: "cs202",
      code: "CS202",
      name: "Object-Oriented Programming",
      icon: "box",
      lecturesLabel: "18 lectures",
      progress: 48,
    },
    {
      id: "math101",
      code: "MATH101",
      name: "Calculus",
      icon: "sigma",
      lecturesLabel: "20 lectures",
      progress: 82,
    },
    {
      id: "ai301",
      code: "AI301",
      name: "Artificial Intelligence",
      icon: "cpu",
      lecturesLabel: "16 lectures",
      progress: 30,
    },
  ],
};
