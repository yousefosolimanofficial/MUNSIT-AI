import type { LectureDetail } from "./detail";

/*
 * DEVELOPMENT FIXTURE ONLY — sample content copied from Figma page 05 (Lecture Details,
 * `2277:2` and the workspace views `2297:*`). Not user data. Used only by the dev fixture route
 * and tests; production never imports it.
 */
export const LECTURE_DETAIL_FIXTURE: LectureDetail = {
  id: "fx-03",
  title: "Binary Search Trees",
  course: { code: "CS201", name: "Data Structures" },
  date: "2026-10-26",
  durationSeconds: 42 * 60 + 18,
  transcript: {
    kind: "ready",
    entries: [
      {
        id: "t1",
        startSeconds: 45,
        segments: [
          { text: "النهارده هنتكلم عن " },
          { text: "Binary Search Trees", category: "concept" },
          { text: "، وهنفهم إزاي بنستخدمها لتنظيم البيانات والبحث عنها بكفاءة." },
        ],
      },
      {
        id: "t2",
        startSeconds: 138,
        segments: [
          { text: "الفكرة الأساسية إن كل Node ممكن يكون ليها " },
          { text: "Child على اليمين وChild على الشمال", category: "definition" },
          { text: "." },
        ],
      },
      {
        id: "t3",
        startSeconds: 272,
        segments: [
          { text: "في الـBinary Search Tree، " },
          { text: "القيم الأصغر من الـNode بتكون في الجزء الشمال", category: "definition" },
          { text: "، والقيم الأكبر بتكون في الجزء اليمين." },
        ],
      },
      {
        id: "t4",
        startSeconds: 435,
        segments: [
          { text: "كفاءة عمليات البحث بتعتمد بشكل كبير على شكل الشجرة و" },
          { text: "مدى توازنها", category: "review" },
          { text: "." },
        ],
      },
    ],
  },
  summary: [
    {
      id: "s1",
      title: "نظرة عامة",
      body: "المحاضرة بتشرح الـBinary Search Tree كبنية بيانات هرمية بتنظّم القيم بحيث البحث والإضافة والحذف يكونوا أسرع من القوائم العادية.",
    },
    {
      id: "s2",
      title: "المفاهيم الأساسية",
      bullets: [
        "كل Node ليها Child شمال وChild يمين على الأكتر.",
        "القيم الأصغر في الشمال والأكبر في اليمين.",
        "شكل الشجرة بيحدد كفاءة البحث.",
      ],
    },
    {
      id: "s3",
      title: "أهم التعريفات",
      bullets: [
        "Binary Tree: شجرة لكل Node فيها Child لا يزيد عن اتنين.",
        "Binary Search Tree: Binary Tree بتحقق خاصية الترتيب بين القيم.",
        "Balanced Tree: شجرة توزيع فروعها متقارب.",
      ],
    },
    {
      id: "s4",
      title: "أمثلة المحاضرة",
      bullets: [
        "إدخال القيم 50، 30، 70، 20، 40 وملاحظة موضع كل قيمة.",
        "البحث عن القيمة 40 بالمرور من الجذر لليسار ثم لليمين.",
      ],
    },
    {
      id: "s5",
      title: "نقاط لازم تفتكرها",
      bullets: [
        "أسوأ حالة للبحث O(n) لو الشجرة شبه خط مستقيم.",
        "في الشجرة المتوازنة البحث O(log n).",
      ],
    },
  ],
  highlights: [
    {
      id: "h1",
      category: "definition",
      startSeconds: 272,
      text: "الـBinary Search Tree هو Binary Tree بتحقق خاصية الترتيب بين القيم.",
    },
    {
      id: "h2",
      category: "concept",
      startSeconds: 138,
      text: "كل Node ممكن يكون ليها Child على اليمين وChild على الشمال.",
    },
    {
      id: "h3",
      category: "example",
      startSeconds: 350,
      text: "إدخال القيم 50، 30، 70، 20، 40 بالترتيب بيحدد مكان كل Node.",
    },
    {
      id: "h4",
      category: "review",
      startSeconds: 435,
      text: "كفاءة البحث بتعتمد على مدى توازن الشجرة.",
    },
    {
      id: "h5",
      category: "concept",
      startSeconds: 190,
      text: "القيم الأصغر في الشمال والأكبر في اليمين.",
    },
    {
      id: "h6",
      category: "review",
      startSeconds: 545,
      text: "أسوأ حالة للبحث O(n) لو الشجرة شبه خط مستقيم.",
    },
  ],
  quiz: {
    id: "q1",
    prompt: "في الـBinary Search Tree، فين بتتخزن القيم الأصغر من قيمة الـNode؟",
    options: [
      { id: "A", text: "في الـChild اليمين" },
      { id: "B", text: "في الـChild الشمال" },
      { id: "C", text: "في الـRoot فقط" },
      { id: "D", text: "في أي مكان داخل الشجرة" },
    ],
    correctOptionId: "B",
    explanation:
      "في الـBinary Search Tree بتتخزن القيم الأصغر من الـNode في الجزء الشمال، والأكبر في اليمين. ده اللي بيخلّي البحث أسرع.",
    sourceSeconds: 272,
    total: 5,
  },
  notes: [
    {
      id: "n1",
      title: "Binary Search Tree Property",
      body: "القيم الأصغر بتكون في الشمال، والقيم الأكبر في اليمين، وده بيساعدنا ننظم عملية البحث.",
      startSeconds: 272,
    },
    {
      id: "n2",
      title: "Node و Child",
      body: "كل Node ممكن يكون ليها Child على اليمين وChild على الشمال.",
      startSeconds: 138,
    },
    {
      id: "n3",
      title: "توازن الشجرة",
      body: "كفاءة البحث بتعتمد على مدى توازن الشجرة.",
      startSeconds: 435,
    },
  ],
  slides: [
    {
      id: "sl1",
      title: "Binary Search Trees",
      caption: "CS201 — Data Structures · Lecture 4",
      diagram: "overview",
    },
    {
      id: "sl2",
      title: "Binary Search Tree Property",
      caption: "القيم الأصغر في الشمال، والقيم الأكبر في اليمين",
      diagram: "property",
    },
    {
      id: "sl3",
      title: "Searching in a BST",
      caption: "مثال: البحث عن القيمة 40",
      diagram: "search",
    },
    {
      id: "sl4",
      title: "Unbalanced Tree",
      caption: "الشجرة غير المتوازنة بتبطّأ البحث وتقرّب من O(n)",
      diagram: "unbalanced",
    },
  ],
};
