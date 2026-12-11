import type { QuizQuestion, TutorLesson } from "./tutor";

/*
 * Dev-only sample lesson. Arabic copy is verbatim from Figma page 07 (Smart Whiteboard 2348:1566,
 * Interaction Panel 2349:3275, Quiz Card 2350:2064, Completion 2350:2065). English is a PROPOSED
 * translation. None of this text is AI-generated; the UI labels it as a demo.
 */

const AR: TutorLesson = {
  course: "CS201 — Data Structures",
  lecture: "Lecture 4: Binary Search Trees",
  topic: "Binary Search Trees",
  source: "Lecture 4 — Binary Search Trees",
  steps: [
    {
      title: "Binary Search Tree — الفكرة الأساسية",
      text: "الـBinary Search Tree هيكل بيانات بيرتّب القيم بحيث نقدر نوصل لأي قيمة بسرعة.",
      labels: [],
      nodes: {},
    },
    {
      title: "Root Node",
      text: "الـRoot هو أول Node في الشجرة، وكل عمليات البحث بتبدأ منه.",
      labels: ["Root Node"],
      nodes: { 50: "active" },
    },
    {
      title: "Left / Right",
      text: "القيم الأصغر من الـNode بتروح الشمال (Left)، والأكبر بتروح اليمين (Right).",
      labels: ["أصغر من 50", "أكبر من 50"],
      nodes: { 50: "visited", 30: "active", 70: "active" },
    },
    {
      title: "البحث عن 60",
      text: "للبحث عن 60: نقارنها بالـRoot (50). 60 أكبر، يبقى نتحرك يمين.",
      labels: ["ندوّر على 60", "أكبر → يمين"],
      nodes: { 50: "visited", 70: "active" },
    },
    {
      title: "تم العثور على 60",
      text: "المسار: 50 → 70 → 60. وصلنا للقيمة في 3 مقارنات بس.",
      labels: ["تم العثور على 60 ✓"],
      nodes: { 50: "visited", 70: "visited", 60: "found" },
    },
  ],
  simpler: {
    title: "شرح مبسّط — Binary Search Tree",
    text: "تخيّل دليل تليفونات: بتفتح من النص، لو الاسم قبل كده تروح شمال، ولو بعده تروح يمين.",
    labels: ["أصغر", "أكبر"],
    nodes: { 50: "active" },
  },
  example: {
    title: "مثال مختلف — البحث عن 20",
    text: "مثال تاني: ندوّر على 20. أصغر من 50 نروح شمال، وأصغر من 30 نروح شمال تاني ونلاقيها.",
    labels: ["تم العثور على 20 ✓"],
    nodes: { 50: "visited", 30: "visited", 20: "found" },
  },
  suggestions: [
    "مش فاهم ليه بنستخدم Binary Search Trees",
    "إيه الفرق بين Binary Tree و BST؟",
    "اشرحلي خطوة البحث",
  ],
  summary: [
    "Root Node — نقطة بداية البحث",
    "الـLeft والـRight Children — الأصغر شمال والأكبر يمين",
    "البحث عن قيمة — مثال: 50 → 70 → 60",
  ],
};

const EN: TutorLesson = {
  ...AR,
  steps: [
    {
      title: "Binary Search Tree — the core idea",
      text: "A Binary Search Tree is a data structure that orders values so we can reach any value quickly.",
      labels: [],
      nodes: {},
    },
    {
      title: "Root Node",
      text: "The root is the first node in the tree, and every search starts from it.",
      labels: ["Root Node"],
      nodes: { 50: "active" },
    },
    {
      title: "Left / Right",
      text: "Values smaller than a node go to the left, and larger values go to the right.",
      labels: ["Smaller than 50", "Larger than 50"],
      nodes: { 50: "visited", 30: "active", 70: "active" },
    },
    {
      title: "Searching for 60",
      text: "To find 60: compare it with the root (50). 60 is larger, so we move right.",
      labels: ["Looking for 60", "Larger → right"],
      nodes: { 50: "visited", 70: "active" },
    },
    {
      title: "Found 60",
      text: "Path: 50 → 70 → 60. We reached the value in just 3 comparisons.",
      labels: ["Found 60 ✓"],
      nodes: { 50: "visited", 70: "visited", 60: "found" },
    },
  ],
  simpler: {
    title: "Simpler explanation — Binary Search Tree",
    text: "Picture a phone book: you open it in the middle; if the name comes earlier you go left, if later you go right.",
    labels: ["Smaller", "Larger"],
    nodes: { 50: "active" },
  },
  example: {
    title: "Another example — searching for 20",
    text: "Another example: we look for 20. It is smaller than 50, so we go left; smaller than 30, so left again, and we find it.",
    labels: ["Found 20 ✓"],
    nodes: { 50: "visited", 30: "visited", 20: "found" },
  },
  suggestions: [
    "I don't get why we use Binary Search Trees",
    "What's the difference between a Binary Tree and a BST?",
    "Explain the search step to me",
  ],
  summary: [
    "Root Node — where the search starts",
    "Left and Right children — smaller left, larger right",
    "Searching for a value — example: 50 → 70 → 60",
  ],
};

export const TUTOR_LESSON_FIXTURE: Record<"ar" | "en", TutorLesson> = { ar: AR, en: EN };

/** The only quiz question in Figma; the counter reports the real total (1). */
export const TUTOR_QUIZ_FIXTURE: Record<"ar" | "en", QuizQuestion[]> = {
  ar: [
    {
      prompt:
        "In a Binary Search Tree, where are values smaller than the current node generally stored?",
      options: [
        { id: "A", label: "Right Subtree" },
        { id: "B", label: "Left Subtree" },
        { id: "C", label: "Root Only" },
        { id: "D", label: "Random Position" },
      ],
      correct: "B",
      explanation:
        "القيم الأصغر من الـNode الحالية بتتخزّن في الـLeft Subtree، وعلشان كده البحث بيتحرك شمال لما القيمة المطلوبة أصغر.",
    },
  ],
  en: [
    {
      prompt:
        "In a Binary Search Tree, where are values smaller than the current node generally stored?",
      options: [
        { id: "A", label: "Right Subtree" },
        { id: "B", label: "Left Subtree" },
        { id: "C", label: "Root Only" },
        { id: "D", label: "Random Position" },
      ],
      correct: "B",
      explanation:
        "Values smaller than the current node are stored in the left subtree, which is why the search moves left when the target is smaller.",
    },
  ],
};

/** Sample exchange shown in Figma's conversation state. Rendered only behind `?state=sample`. */
export const TUTOR_SAMPLE_CONVERSATION: Record<"ar" | "en", { question: string; answer: string }> =
  {
    ar: {
      question: "مش فاهم ليه بنستخدم Binary Search Trees.",
      answer:
        "الـBinary Search Tree بيخلّي البحث أسرع لأنه بيرتّب القيم: الأصغر شمال والأكبر يمين. فبدل ما تدوّر على كل القيم، بتستبعد نص الشجرة تقريبًا مع كل مقارنة.",
    },
    en: {
      question: "I don't get why we use Binary Search Trees.",
      answer:
        "A Binary Search Tree makes searching faster because it orders values: smaller on the left, larger on the right. Instead of checking every value, each comparison rules out roughly half of the tree.",
    },
  };
