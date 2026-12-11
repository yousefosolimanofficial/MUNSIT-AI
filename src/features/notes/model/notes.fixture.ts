import type { Note, NoteFolder, NotesStats } from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY — the six sample cards, folder counts, tags and overview numbers drawn
 * in Figma page 10 (My Notes Library Desktop `2426:162`). Not user data; dev fixture and tests only.
 */
export const NOTES_FIXTURE: readonly Note[] = [
  {
    id: "nx-1",
    title: "Binary Search Tree Properties",
    body: "القيم الأصغر من العقدة الحالية بتكون في الجزء الشمال، والقيم الأكبر في الجزء اليمين.",
    course: { code: "CS201", name: "Data Structures" },
    lecture: { title: "Lecture 4: Binary Search Trees", startSeconds: 272 },
    tags: ["BST", "Important"],
    updated: "2026-10-26",
    favorite: true,
  },
  {
    id: "nx-2",
    title: "AVL Tree Rotations",
    body: "محتاج أراجع حالات LL وRR وLR وRL مع أمثلة.",
    course: { code: "CS201", name: "Data Structures" },
    lecture: { title: "Lecture 5: AVL Trees" },
    tags: ["Revision", "Trees"],
    updated: "2026-10-25",
    favorite: false,
  },
  {
    id: "nx-3",
    title: "Inheritance vs Composition",
    body: "الفرق بين العلاقة Is-A والعلاقة Has-A واستخدام كل واحدة.",
    course: { code: "CS202", name: "Object-Oriented Programming" },
    lecture: null,
    tags: ["OOP", "Concepts"],
    updated: "2026-10-24",
    favorite: false,
  },
  {
    id: "nx-4",
    title: "Derivative Rules",
    body: "مراجعة Power Rule وProduct Rule وChain Rule.",
    course: { code: "MATH101", name: "Calculus" },
    lecture: null,
    tags: ["Calculus", "Exam"],
    updated: "2026-10-22",
    favorite: true,
  },
  {
    id: "nx-5",
    title: "AI Fundamentals",
    body: "الفرق بين Artificial Intelligence وMachine Learning وDeep Learning.",
    course: { code: "AI301", name: "Artificial Intelligence" },
    lecture: null,
    tags: ["AI", "Definitions"],
    updated: "2026-10-21",
    favorite: false,
  },
  {
    id: "nx-6",
    title: "Study Plan for Midterm",
    body: "راجع Data Structures يوم السبت وحل 15 سؤال على المحاضرات الأخيرة.",
    course: null,
    lecture: null,
    tags: ["Personal", "Study Plan"],
    updated: "2026-10-20",
    favorite: false,
  },
];

export const NOTES_STATS_FIXTURE: NotesStats = { total: 24, linked: 18, favorites: 6 };
export const NOTE_FOLDER_COUNTS_FIXTURE: Record<NoteFolder, number> = {
  all: 24,
  lectures: 18,
  personal: 6,
  exams: 4,
};
export const NOTE_TAGS_FIXTURE: readonly string[] = [
  "Important",
  "Revision",
  "Exam",
  "Definitions",
  "Concepts",
];
