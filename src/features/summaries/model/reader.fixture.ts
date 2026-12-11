/*
 * DEVELOPMENT FIXTURE ONLY: the Summary Reader sample from Figma page 08 (Reader Desktop
 * `2388:3947`, `Reader Content / Desktop` Short `2388:1940` and Detailed `2388:2095`). This is
 * Figma sample text, not user data. Never imported by production routes.
 *
 * "Key Points" has no frame that was read; its variant reuses the Figma Short/Detailed sample text
 * (documented in docs/design-values.md §22).
 */
import type { SummaryDocument, TreeDiagramData } from "./reader";

const VALUES = [50, 30, 70, 20, 40, 60, 80] as const;

const TREE_EXAMPLE: TreeDiagramData = {
  values: VALUES,
  path: [],
  caption: "Binary Search Tree — مثال بقيم فريدة",
};
const TREE_SEARCH: TreeDiagramData = {
  values: VALUES,
  path: [50, 70, 60],
  caption: "مسار البحث عن القيمة 60",
};
const TREE_PLAIN: TreeDiagramData = { values: VALUES, path: [], caption: "Binary Search Tree" };

const REMEMBER = [
  "القيم الأصغر في الجزء الأيسر، والأكبر في الجزء الأيمن (مع القيم الفريدة).",
  "كفاءة البحث بتعتمد على توازن الشجرة.",
  "في الشجرة المتوازنة عدد المقارنات بيكون صغير نسبيًا.",
  "لو الشجرة مائلة، البحث ممكن يقرّب من البحث الخطي.",
] as const;

const CHIPS = ["Root", "Parent", "Child", "Left Subtree", "Right Subtree"] as const;

export const SUMMARY_DOCUMENT_FIXTURE: SummaryDocument = {
  id: "sx-1",
  title: "Binary Search Trees — Summary",
  course: { code: "CS201", name: "Data Structures" },
  lectureTitle: "Lecture 4: Binary Search Trees",
  lectureId: "fx-03",
  variants: {
    short: {
      main: [
        {
          kind: "section",
          title: "نظرة عامة",
          body: "شجرة ثنائية بتنظّم القيم: الأصغر يسار والأكبر يمين، علشان البحث يبقى أسرع.",
        },
        {
          kind: "highlight",
          label: "فكرة رئيسية",
          term: "الفكرة الأساسية",
          text: "كل مقارنة في البحث بتحدد هنروح يمين ولا يسار، فبنتجنب معظم الشجرة لو كانت متوازنة.",
        },
        { kind: "section", title: "المفاهيم الأساسية" },
        { kind: "chips", items: CHIPS },
      ],
      side: [
        { kind: "section", title: "أهم ما تفتكره" },
        {
          kind: "list",
          ordered: false,
          items: [
            "الأصغر يسار، والأكبر يمين.",
            "البحث بيبدأ من الجذر وبيتحرك حسب المقارنة.",
            "التوازن بيحدد سرعة البحث.",
          ],
        },
        { kind: "tree", size: "small", tree: TREE_PLAIN },
      ],
    },
    detailed: {
      main: [
        {
          kind: "section",
          title: "نظرة عامة",
          body: "الـBinary Search Tree هي شجرة ثنائية تُستخدم لتنظيم البيانات، بحيث تكون القيم الأصغر من العقدة في الجزء الأيسر، والقيم الأكبر في الجزء الأيمن، عند استخدام قيم فريدة وترتيب تصاعدي.",
        },
        {
          kind: "section",
          title: "المفاهيم الأساسية",
          body: "الشجرة بتتكون من العقد (Nodes) المتصلة ببعض، وأهم المصطلحات:",
        },
        {
          kind: "concepts",
          items: [
            { term: "Root Node", text: "العقدة الأولى في الشجرة، ومنها يبدأ أي بحث." },
            { term: "Parent Node", text: "عقدة لها عقدة فرعية واحدة أو أكتر تحتها." },
            { term: "Child Node", text: "عقدة فرعية متصلة بعقدة أب فوقها." },
            { term: "Left Subtree", text: "الجزء الأيسر، وفيه القيم الأصغر من العقدة." },
            { term: "Right Subtree", text: "الجزء الأيمن، وفيه القيم الأكبر من العقدة." },
          ],
        },
        {
          kind: "section",
          title: "الخاصية الأساسية",
          body: "لأي عقدة في الشجرة: كل القيم في الجزء الأيسر أصغر منها، وكل القيم في الجزء الأيمن أكبر منها. وده بيخلينا نحدد اتجاه البحث من أول مقارنة.",
        },
        {
          kind: "highlight",
          label: "تعريف مهم",
          term: "BST Property",
          text: "قيم الجزء الأيسر < العقدة < قيم الجزء الأيمن",
        },
        {
          kind: "section",
          title: "مثال توضيحي",
          body: "الشجرة التالية توضح الترتيب: القيم الأصغر على اليسار، والأكبر على اليمين.",
        },
        { kind: "tree", size: "large", tree: TREE_EXAMPLE },
      ],
      side: [
        {
          kind: "section",
          title: "البحث داخل الشجرة",
          body: "نبدأ من الجذر ونقارن القيمة المطلوبة بقيمة العقدة الحالية. لو بندور على 60: هي أكبر من 50 فنتحرك لليمين، وأصغر من 70 فنتحرك لليسار، فنوصل لـ 60.",
        },
        { kind: "tree", size: "small", tree: TREE_SEARCH },
        { kind: "path", nodes: [50, 70, 60] },
        { kind: "section", title: "نقاط لازم تفتكرها" },
        { kind: "list", ordered: true, items: REMEMBER },
      ],
    },
    keyPoints: {
      main: [
        { kind: "section", title: "نقاط لازم تفتكرها" },
        { kind: "list", ordered: true, items: REMEMBER },
        {
          kind: "highlight",
          label: "تعريف مهم",
          term: "BST Property",
          text: "قيم الجزء الأيسر < العقدة < قيم الجزء الأيمن",
        },
      ],
      side: [
        { kind: "section", title: "المفاهيم الأساسية" },
        { kind: "chips", items: CHIPS },
        { kind: "tree", size: "small", tree: TREE_PLAIN },
      ],
    },
  },
};

/** The fixture reader has Figma content for one summary only; other ids resolve `notFound`. */
export function summaryDocumentFixture(id: string): SummaryDocument | null {
  return id === SUMMARY_DOCUMENT_FIXTURE.id ? SUMMARY_DOCUMENT_FIXTURE : null;
}
