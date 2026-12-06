import type { ActivityEvent, Goal } from "./activity-goals";

/*
 * DEVELOPMENT FIXTURE ONLY (Dashboard D5). The Figma examples of `Row / Activity + Goals`
 * (`2220:338`), shown only on the development fixture page with its "sample data" banner. They are
 * NOT user data and must never reach the production Dashboard. English values are PROPOSED
 * translations of the Figma samples (fixture only).
 */
export const RECENT_ACTIVITY_FIXTURE: Readonly<Record<"ar" | "en", readonly ActivityEvent[]>> = {
  ar: [
    {
      id: "a1",
      kind: "lectureStudied",
      title: "درست المحاضرة 4",
      subtitle: "CS201 — Data Structures",
      time: "منذ ساعتين",
    },
    {
      id: "a2",
      kind: "quizCompleted",
      title: "أكملت اختبارًا",
      subtitle: "CS201 — اختبار المحاضرة 3",
      time: "أمس",
    },
    {
      id: "a3",
      kind: "aiQuestion",
      title: "سألت عن BST Deletion",
      subtitle: "CS201 — Data Structures",
      time: "أمس",
    },
    {
      id: "a4",
      kind: "summaryDownloaded",
      title: "حمّلت ملخص المحاضرة",
      subtitle: "MATH101 — Calculus",
      time: "منذ 3 أيام",
    },
  ],
  en: [
    {
      id: "a1",
      kind: "lectureStudied",
      title: "Studied Lecture 4",
      subtitle: "CS201 — Data Structures",
      time: "2 hours ago",
    },
    {
      id: "a2",
      kind: "quizCompleted",
      title: "Completed a quiz",
      subtitle: "CS201 — Lecture 3 quiz",
      time: "Yesterday",
    },
    {
      id: "a3",
      kind: "aiQuestion",
      title: "Asked about BST Deletion",
      subtitle: "CS201 — Data Structures",
      time: "Yesterday",
    },
    {
      id: "a4",
      kind: "summaryDownloaded",
      title: "Downloaded the lecture summary",
      subtitle: "MATH101 — Calculus",
      time: "3 days ago",
    },
  ],
};

export const UPCOMING_GOALS_FIXTURE: Readonly<Record<"ar" | "en", readonly Goal[]>> = {
  ar: [
    { id: "g1", label: "إنهاء المحاضرة 5: AVL Trees", done: false },
    { id: "g2", label: "حل اختبار للمحاضرة 4", done: true },
    { id: "g3", label: "مراجعة نقاط الضعف", done: false },
    { id: "g4", label: "رفع المحاضرة 6", done: false },
  ],
  en: [
    { id: "g1", label: "Finish Lecture 5: AVL Trees", done: false },
    { id: "g2", label: "Take the Lecture 4 quiz", done: true },
    { id: "g3", label: "Review weak points", done: false },
    { id: "g4", label: "Upload Lecture 6", done: false },
  ],
};
