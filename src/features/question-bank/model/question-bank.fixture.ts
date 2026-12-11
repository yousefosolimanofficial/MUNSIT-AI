import type { GeneratorSource, OptionId, QuestionSet, QuizAttempt, QuizQuestion } from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY (Phase 15, Batch 02). Sample question sets based on the Figma page 09
 * library cards (`2404:128`), with hand-written sample questions so the quiz flow can be tried.
 * Not user data and not AI output. Used only by the dev fixture routes and tests.
 */

function mcq(
  id: string,
  topic: string,
  prompt: string,
  options: readonly [string, string, string, string],
  correct: OptionId,
  explanation: string,
): QuizQuestion {
  const ids: readonly OptionId[] = ["a", "b", "c", "d"];
  return {
    id,
    kind: "mcq",
    topic,
    prompt,
    options: options.map((text, i) => ({ id: ids[i] ?? "a", text })),
    correct,
    explanation,
  };
}

function tf(
  id: string,
  topic: string,
  prompt: string,
  answer: boolean,
  explanation: string,
): QuizQuestion {
  return {
    id,
    kind: "trueFalse",
    topic,
    prompt,
    options: [
      { id: "a", text: "True" },
      { id: "b", text: "False" },
    ],
    correct: answer ? "a" : "b",
    explanation,
  };
}

const BST = "BST Fundamentals";
const TRAV = "Tree Traversal";
const SEARCH = "Search Operations";
const CPLX = "Tree Complexity";

const BST_QUESTIONS: readonly QuizQuestion[] = [
  mcq(
    "bst-1",
    BST,
    "In a Binary Search Tree, where are values smaller than the current node stored?",
    ["Left subtree", "Right subtree", "Only at the root", "In a separate list"],
    "a",
    "القيم الأصغر من العقدة بتتخزن في الجزء الأيسر، والأكبر في الجزء الأيمن.",
  ),
  tf(
    "bst-2",
    BST,
    "Every node in a BST can have at most two children.",
    true,
    "الـBST نوع من الـBinary Tree، فكل عقدة ليها طفلين بحد أقصى.",
  ),
  mcq(
    "bst-3",
    BST,
    "Which property must hold for every node in a BST?",
    [
      "Left keys < node key < right keys",
      "All leaves are on the same level",
      "The tree is always complete",
      "Keys are stored in insertion order",
    ],
    "a",
    "خاصية الترتيب هي أساس الـBST: كل اليسار أصغر وكل اليمين أكبر.",
  ),
  mcq(
    "bst-4",
    BST,
    "What is the node with no parent called?",
    ["Leaf", "Root", "Sibling", "Subtree"],
    "b",
    "الجذر (Root) هو العقدة الوحيدة اللي مالهاش أب.",
  ),
  mcq(
    "bst-5",
    TRAV,
    "Which traversal of a BST returns keys in sorted order?",
    ["Pre-order", "Post-order", "In-order", "Level-order"],
    "c",
    "الـIn-order بيزور اليسار ثم العقدة ثم اليمين، فبيطلع القيم مرتبة تصاعديًا.",
  ),
  mcq(
    "bst-6",
    TRAV,
    "Pre-order traversal visits nodes in which order?",
    ["Left, Root, Right", "Root, Left, Right", "Left, Right, Root", "Right, Root, Left"],
    "b",
    "الـPre-order بيبدأ بالعقدة نفسها قبل الأطفال.",
  ),
  tf(
    "bst-7",
    TRAV,
    "Level-order traversal is usually implemented with a queue.",
    true,
    "الطابور (Queue) بيضمن زيارة العقد مستوى بمستوى.",
  ),
  mcq(
    "bst-8",
    TRAV,
    "Which traversal is used to delete a tree safely (children before parent)?",
    ["Post-order", "In-order", "Pre-order", "Level-order"],
    "a",
    "الـPost-order بيزور الأطفال قبل الأب، فينفع للحذف الآمن.",
  ),
  mcq(
    "bst-9",
    SEARCH,
    "Searching for a key smaller than the current node continues in…",
    ["The right subtree", "The left subtree", "Both subtrees", "The parent node"],
    "b",
    "لو المفتاح أصغر، بنكمل البحث في الجزء الأيسر بس.",
  ),
  tf(
    "bst-10",
    SEARCH,
    "Inserting a new key in a BST always adds it as a leaf.",
    true,
    "الإدخال بيمشي بنفس مسار البحث لحد مكان فاضي، فالعقدة الجديدة بتكون ورقة.",
  ),
  mcq(
    "bst-11",
    SEARCH,
    "Where is the minimum key of a BST?",
    ["The rightmost node", "The root", "The leftmost node", "Any leaf"],
    "c",
    "أصغر قيمة دايمًا في آخر عقدة على اليسار.",
  ),
  mcq(
    "bst-12",
    SEARCH,
    "When deleting a node with two children, it is replaced by…",
    ["Its parent", "Its in-order successor", "Any leaf", "The root"],
    "b",
    "بنستبدلها بالـIn-order successor (أصغر قيمة في الجزء الأيمن) عشان نحافظ على الترتيب.",
  ),
  mcq(
    "bst-13",
    CPLX,
    "What is the average time complexity of search in a balanced BST?",
    ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
    "b",
    "في الشجرة المتوازنة كل خطوة بتقسم المساحة تقريبًا للنص.",
  ),
  mcq(
    "bst-14",
    CPLX,
    "What is the worst-case search complexity in an unbalanced BST?",
    ["O(log n)", "O(1)", "O(n)", "O(n²)"],
    "c",
    "لو الشجرة بقت زي القائمة (Skewed)، البحث بيعدي على كل العقد.",
  ),
  tf(
    "bst-15",
    CPLX,
    "Inserting already-sorted keys into a plain BST produces a balanced tree.",
    false,
    "الإدخال المرتب بيعمل شجرة مايلة لجهة واحدة، مش متوازنة.",
  ),
];

const OOP_QUESTIONS: readonly QuizQuestion[] = [
  mcq(
    "oop-1",
    "Classes & Objects",
    "An object is best described as…",
    ["A blueprint", "An instance of a class", "A primitive type", "A package"],
    "b",
    "الكائن (Object) نسخة فعلية من الكلاس.",
  ),
  tf(
    "oop-2",
    "Classes & Objects",
    "A class can have more than one constructor.",
    true,
    "ده اسمه Constructor Overloading.",
  ),
  mcq(
    "oop-3",
    "Encapsulation",
    "Which keyword hides a field from other classes in Java?",
    ["public", "static", "private", "final"],
    "c",
    "الـprivate بيخلي الحقل متاح جوه الكلاس بس.",
  ),
  mcq(
    "oop-4",
    "Encapsulation",
    "Getters and setters mainly support…",
    ["Inheritance", "Encapsulation", "Recursion", "Overloading"],
    "b",
    "بيتحكموا في الوصول للبيانات المخفية.",
  ),
  mcq(
    "oop-5",
    "Inheritance",
    "Which keyword makes a class inherit from another in Java?",
    ["implements", "extends", "inherits", "super"],
    "b",
    "الـextends بيستخدم لوراثة كلاس.",
  ),
  tf(
    "oop-6",
    "Inheritance",
    "Java supports multiple inheritance of classes.",
    false,
    "Java بتسمح بوراثة كلاس واحد بس، لكن ممكن أكتر من Interface.",
  ),
  mcq(
    "oop-7",
    "Polymorphism",
    "Method overriding is an example of…",
    ["Compile-time polymorphism", "Run-time polymorphism", "Encapsulation", "Abstraction only"],
    "b",
    "الـOverriding بيتحدد وقت التشغيل حسب نوع الكائن الفعلي.",
  ),
  mcq(
    "oop-8",
    "Polymorphism",
    "Two methods with the same name but different parameters are…",
    ["Overridden", "Overloaded", "Abstract", "Static"],
    "b",
    "ده الـOverloading.",
  ),
];

const AI_QUESTIONS: readonly QuizQuestion[] = [
  mcq(
    "ai-1",
    "AI Foundations",
    "The Turing Test evaluates whether a machine can…",
    [
      "Sort data quickly",
      "Exhibit human-like conversation",
      "Learn without data",
      "Prove theorems",
    ],
    "b",
    "اختبار تورنج بيقيس قدرة الآلة على محادثة تشبه الإنسان.",
  ),
  tf(
    "ai-2",
    "AI Foundations",
    "Machine learning is a subfield of artificial intelligence.",
    true,
    "تعلم الآلة فرع من الذكاء الاصطناعي.",
  ),
  mcq(
    "ai-3",
    "Agents",
    "An agent that acts only on the current percept is called…",
    ["Goal-based", "Utility-based", "Simple reflex", "Learning"],
    "c",
    "الـSimple reflex agent بيتصرف حسب الإدراك الحالي بس.",
  ),
  tf(
    "ai-4",
    "Agents",
    "A rational agent always knows the full state of its environment.",
    false,
    "العقلانية مش معناها معرفة كاملة؛ البيئة ممكن تكون جزئية الملاحظة.",
  ),
];

const INHERITANCE_QUESTIONS: readonly QuizQuestion[] = [
  mcq(
    "inh-1",
    "Inheritance",
    "Which call invokes the parent constructor in Java?",
    ["this()", "super()", "parent()", "base()"],
    "b",
    "الـsuper() بتنادي Constructor الكلاس الأب.",
  ),
  mcq(
    "inh-2",
    "Polymorphism",
    "A reference of the parent type can point to…",
    ["Only parent objects", "Any subclass object", "Only interfaces", "Primitive values"],
    "b",
    "ده أساس الـPolymorphism.",
  ),
  mcq(
    "inh-3",
    "Abstract Classes",
    "An abstract class…",
    [
      "Can be instantiated directly",
      "Cannot be instantiated directly",
      "Cannot have methods",
      "Must be final",
    ],
    "b",
    "الكلاس الـabstract مينفعش نعمل منه Object مباشرة.",
  ),
  mcq(
    "inh-4",
    "Polymorphism",
    "Which annotation marks an overriding method in Java?",
    ["@Overload", "@Override", "@Super", "@Inherit"],
    "b",
    "الـ@Override بيأكد إن الدالة بتعمل Override.",
  ),
];

const AVL_QUESTIONS: readonly QuizQuestion[] = [
  mcq(
    "avl-1",
    "Balance Factor",
    "The balance factor of an AVL node must be in…",
    ["{-2, 0, 2}", "{-1, 0, 1}", "{0, 1}", "Any integer"],
    "b",
    "شجرة AVL بتسمح بفرق ارتفاع 1 بحد أقصى.",
  ),
  mcq(
    "avl-2",
    "Rotations",
    "A Left-Left imbalance is fixed with…",
    ["A left rotation", "A right rotation", "Two left rotations", "No rotation"],
    "b",
    "حالة LL بتتصلح بدوران يمين واحد.",
  ),
  tf(
    "avl-3",
    "Rotations",
    "A Left-Right imbalance needs two rotations.",
    true,
    "حالة LR: دوران شمال على الطفل ثم دوران يمين على العقدة.",
  ),
  mcq(
    "avl-4",
    "Complexity",
    "Search in an AVL tree is…",
    ["O(n)", "O(log n) in the worst case", "O(1)", "O(n log n)"],
    "b",
    "التوازن بيضمن ارتفاع لوغاريتمي حتى في أسوأ حالة.",
  ),
];

const DERIVATIVE_QUESTIONS: readonly QuizQuestion[] = [
  mcq(
    "der-1",
    "Rules",
    "d/dx (x³) =",
    ["3x²", "x²", "3x", "x³/3"],
    "a",
    "قاعدة القوة: نضرب في الأس ونطرح منه واحد.",
  ),
  mcq(
    "der-2",
    "Rules",
    "d/dx (sin x) =",
    ["-cos x", "cos x", "sin x", "-sin x"],
    "b",
    "مشتقة sin x هي cos x.",
  ),
  mcq(
    "der-3",
    "Chain Rule",
    "d/dx (e^(2x)) =",
    ["e^(2x)", "2e^(2x)", "2x·e^(2x)", "e^(x)"],
    "b",
    "قاعدة السلسلة: مشتقة الأس الداخلي 2 بتتضرب.",
  ),
  tf(
    "der-4",
    "Applications",
    "A derivative of zero at a point always means a maximum.",
    false,
    "ممكن تكون نهاية صغرى أو نقطة انقلاب.",
  ),
  mcq(
    "der-5",
    "Chain Rule",
    "d/dx (ln(3x)) =",
    ["1/(3x)", "3/x", "1/x", "ln 3"],
    "c",
    "مشتقة ln(3x) = 3/(3x) = 1/x.",
  ),
];

export const QUESTION_SETS_FIXTURE: readonly QuestionSet[] = [
  {
    id: "qs-ai",
    title: "Introduction to AI",
    course: { code: "AI301", name: "Artificial Intelligence" },
    lecture: { number: 1, title: "What is AI?" },
    lectureId: null,
    difficulty: "easy",
    createdAt: "2026-10-22",
    questions: AI_QUESTIONS,
  },
  {
    id: "qs-inheritance",
    title: "Inheritance & Polymorphism",
    course: { code: "CS202", name: "Object-Oriented Programming" },
    lecture: { number: 3, title: "Inheritance & Polymorphism" },
    lectureId: null,
    difficulty: "mixed",
    createdAt: "2026-10-24",
    questions: INHERITANCE_QUESTIONS,
  },
  {
    id: "qs-bst",
    title: "Binary Search Trees — Practice Quiz",
    course: { code: "CS201", name: "Data Structures" },
    lecture: { number: 4, title: "Binary Search Trees" },
    lectureId: "fx-03",
    difficulty: "medium",
    createdAt: "2026-10-26",
    questions: BST_QUESTIONS,
  },
  {
    id: "qs-oop",
    title: "OOP Fundamentals",
    course: { code: "CS202", name: "Object-Oriented Programming" },
    lecture: { number: 1, title: "Classes & Objects" },
    lectureId: null,
    difficulty: "easy",
    createdAt: "2026-10-15",
    questions: OOP_QUESTIONS,
  },
  {
    id: "qs-avl",
    title: "AVL Trees — Practice",
    course: { code: "CS201", name: "Data Structures" },
    lecture: { number: 5, title: "AVL Trees" },
    lectureId: null,
    difficulty: "medium",
    createdAt: "2026-10-18",
    questions: AVL_QUESTIONS,
  },
  {
    id: "qs-derivatives",
    title: "Derivatives — Final Review",
    course: { code: "MATH101", name: "Calculus I" },
    lecture: { number: 2, title: "Derivatives" },
    lectureId: null,
    difficulty: "hard",
    createdAt: "2026-10-20",
    questions: DERIVATIVE_QUESTIONS,
  },
];

function correctAnswers(qs: readonly QuizQuestion[]): Record<string, OptionId> {
  return Object.fromEntries(qs.map((q) => [q.id, q.correct]));
}

/** Seed attempts: BST completed 13/15 (as in Figma Results `2414:5374`), OOP stopped, Derivatives 4/5. */
export const QUIZ_ATTEMPTS_FIXTURE: Readonly<Record<string, QuizAttempt>> = {
  "qs-bst": {
    setId: "qs-bst",
    mode: "practice",
    questionIds: BST_QUESTIONS.map((q) => q.id),
    answers: { ...correctAnswers(BST_QUESTIONS), "bst-6": "a", "bst-15": "a" },
    confirmed: BST_QUESTIONS.map((q) => q.id),
    marked: ["bst-14"],
    current: 14,
    submitted: true,
    remainingSeconds: null,
  },
  "qs-oop": {
    setId: "qs-oop",
    mode: "practice",
    questionIds: OOP_QUESTIONS.map((q) => q.id),
    answers: correctAnswers(OOP_QUESTIONS.slice(0, 3)),
    confirmed: OOP_QUESTIONS.slice(0, 3).map((q) => q.id),
    marked: [],
    current: 3,
    submitted: false,
    remainingSeconds: null,
  },
  "qs-derivatives": {
    setId: "qs-derivatives",
    mode: "exam",
    questionIds: DERIVATIVE_QUESTIONS.map((q) => q.id),
    answers: { ...correctAnswers(DERIVATIVE_QUESTIONS), "der-4": "a" },
    confirmed: [],
    marked: [],
    current: 4,
    submitted: true,
    remainingSeconds: null,
  },
};

/** Generator sources (Figma Source Content `2408:3783`): one is still processing. */
export const GENERATOR_SOURCES_FIXTURE: readonly GeneratorSource[] = [
  {
    id: "fx-03",
    kind: "lecture",
    title: "Lecture 4: Binary Search Trees",
    course: "CS201 — Data Structures",
    processing: false,
    maxQuestions: 20,
  },
  {
    id: "fx-05",
    kind: "lecture",
    title: "Lecture 5: AVL Trees",
    course: "CS201 — Data Structures",
    processing: false,
    maxQuestions: 10,
  },
  {
    id: "fx-06",
    kind: "lecture",
    title: "Lecture 6: Graph Algorithms",
    course: "CS201 — Data Structures",
    processing: true,
    maxQuestions: 0,
  },
  {
    id: "sx-1",
    kind: "summary",
    title: "Binary Search Trees — Detailed summary",
    course: "CS201 — Data Structures",
    processing: false,
    maxQuestions: 15,
  },
  {
    id: "sx-2",
    kind: "summary",
    title: "OOP Fundamentals — Key points",
    course: "CS202 — Object-Oriented Programming",
    processing: false,
    maxQuestions: 5,
  },
];
