import type { Summary, SummaryStats } from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY — the six sample cards and overview numbers drawn in Figma page 08
 * (My Summaries Desktop `2383:248`). Not user data; used only by the dev fixture route and tests.
 */
export const SUMMARIES_FIXTURE: readonly Summary[] = [
  {
    id: "sx-1",
    title: "Binary Search Trees — Summary",
    course: { code: "CS201", name: "Data Structures" },
    lectureTitle: "Lecture 4: Binary Search Trees",
    preview: "شرح مفهوم Binary Search Trees وخصائص العقد وطرق البحث داخل الشجرة.",
    date: "2026-10-26",
    type: "detailed",
    favorite: false,
  },
  {
    id: "sx-2",
    title: "Inheritance — Key Concepts",
    course: { code: "CS202", name: "Object-Oriented Programming" },
    lectureTitle: "Lecture 3: Inheritance",
    preview: "أهم مفاهيم الوراثة في البرمجة الكائنية مع أمثلة مبسطة.",
    date: "2026-10-24",
    type: "keyPoints",
    favorite: true,
  },
  {
    id: "sx-3",
    title: "Introduction to Artificial Intelligence",
    course: { code: "AI301", name: "Artificial Intelligence" },
    lectureTitle: "Lecture 1: Introduction to AI",
    preview: "نظرة سريعة على مفهوم الذكاء الاصطناعي وأهم مجالات استخدامه.",
    date: "2026-10-22",
    type: "short",
    favorite: false,
  },
  {
    id: "sx-4",
    title: "Derivatives — Core Rules",
    course: { code: "MATH101", name: "Calculus" },
    lectureTitle: "Lecture 2: Derivatives",
    preview: "القواعد الأساسية للاشتقاق مع أمثلة توضيحية وتطبيقات.",
    date: "2026-10-20",
    type: "detailed",
    favorite: false,
  },
  {
    id: "sx-5",
    title: "Data Structures — Introduction",
    course: { code: "CS201", name: "Data Structures" },
    lectureTitle: "Lecture 1: Introduction",
    preview: "مقدمة عن هياكل البيانات وأنواعها واستخداماتها الأساسية.",
    date: "2026-10-18",
    type: "short",
    favorite: false,
  },
  {
    id: "sx-6",
    title: "OOP Fundamentals",
    course: { code: "CS202", name: "Object-Oriented Programming" },
    lectureTitle: "Lecture 1: OOP Fundamentals",
    preview: "مراجعة سريعة لمفاهيم Classes و Objects و Encapsulation.",
    date: "2026-10-15",
    type: "keyPoints",
    favorite: false,
  },
];

export const SUMMARY_STATS_FIXTURE: SummaryStats = { total: 12, courses: 4, saved: 5 };
