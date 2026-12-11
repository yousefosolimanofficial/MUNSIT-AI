import {
  isoDay,
  type CreateSource,
  type Deck,
  type DeckProgress,
  type Flashcard,
  type Rating,
} from "./library";

/*
 * DEVELOPMENT FIXTURE ONLY (Phase 17, Batch 02). Sample decks based on the Figma page 11 library
 * (`2712:1528`) with hand-written sample cards (fewer cards than the Figma counts). Not user data
 * and not AI output. Used only by the dev fixture routes and tests.
 */

function card(
  id: string,
  front: string,
  back: string,
  explanation: string | null = null,
  detail: string | null = null,
): Flashcard {
  return { id, front, back, explanation, detail };
}

export const DECKS_FIXTURE: readonly Deck[] = [
  {
    id: "dk-bst",
    title: "Binary Search Trees",
    subject: "هياكل البيانات",
    lecture: { number: 4, title: "Binary Search Trees" },
    lectureId: "fx-03",
    cards: [
      card(
        "bst-1",
        "What is Binary Search?",
        "Binary Search repeatedly divides a sorted search interval in half.",
        "في كل خطوة يتم تجاهل نصف العناصر، لذلك يكفي عدد قليل من المقارنات للوصول للنتيجة في قائمة مرتبة.",
        "O(log n)",
      ),
      card(
        "bst-2",
        "What is the time complexity of binary search?",
        "O(log n) — each step halves the search space.",
        "عدد الخطوات بيزيد ببطء شديد مع زيادة حجم البيانات.",
        "O(log n)",
      ),
      card(
        "bst-3",
        "How is a BST different from a sorted array?",
        "A BST keeps order through its structure, so inserts and deletes avoid shifting elements.",
        "في المصفوفة المرتبة الإدخال بيحتاج إزاحة العناصر، في الـBST لا.",
        "O(h)",
      ),
      card(
        "bst-4",
        "Where is the minimum key in a BST?",
        "In the leftmost node.",
        "بنفضل نمشي شمال لحد ما نوصل لعقدة مالهاش طفل شمال.",
        null,
      ),
      card(
        "bst-5",
        "Which traversal returns BST keys in sorted order?",
        "In-order traversal (left, node, right).",
        null,
        null,
      ),
      card(
        "bst-6",
        "What replaces a deleted node with two children?",
        "Its in-order successor (smallest key in the right subtree).",
        "ده بيحافظ على خاصية الترتيب في الشجرة.",
        null,
      ),
      card(
        "bst-7",
        "What is the worst-case height of a BST?",
        "n − 1, when keys are inserted in sorted order.",
        "الشجرة بتبقى زي القائمة المتصلة.",
        "O(n)",
      ),
      card(
        "bst-8",
        "Where is a new key inserted in a BST?",
        "As a new leaf, at the end of the search path.",
        null,
        null,
      ),
    ],
  },
  {
    id: "dk-bigo",
    title: "Big-O Notation",
    subject: "الخوارزميات",
    lecture: { number: 2, title: "تحليل الخوارزميات" },
    lectureId: null,
    cards: [
      card(
        "bo-1",
        "What does Big-O describe?",
        "An upper bound on how running time grows with input size.",
        null,
        null,
      ),
      card("bo-2", "Complexity of accessing an array element by index?", "O(1).", null, "O(1)"),
      card(
        "bo-3",
        "Complexity of a nested loop over n items?",
        "O(n²).",
        "كل عنصر بيتقارن مع كل العناصر.",
        "O(n²)",
      ),
      card(
        "bo-4",
        "Is O(2n) different from O(n)?",
        "No — constant factors are dropped.",
        null,
        null,
      ),
      card(
        "bo-5",
        "Which grows faster: n log n or n²?",
        "n² grows faster for large n.",
        null,
        null,
      ),
      card("bo-6", "Complexity of linear search?", "O(n) in the worst case.", null, "O(n)"),
    ],
  },
  {
    id: "dk-sorting",
    title: "Sorting Algorithms",
    subject: "الخوارزميات",
    lecture: { number: 6, title: "الخوارزميات" },
    lectureId: null,
    cards: [
      card("so-1", "Average complexity of Merge Sort?", "O(n log n).", null, "O(n log n)"),
      card("so-2", "Is Quick Sort stable?", "Not in its usual in-place form.", null, null),
      card(
        "so-3",
        "Worst case of Quick Sort?",
        "O(n²), with consistently bad pivots.",
        null,
        "O(n²)",
      ),
      card(
        "so-4",
        "Which sort is best for nearly sorted data?",
        "Insertion Sort — close to O(n).",
        null,
        null,
      ),
      card("so-5", "Extra space used by Merge Sort?", "O(n).", null, "O(n)"),
      card(
        "so-6",
        "What does a stable sort preserve?",
        "The relative order of equal keys.",
        null,
        null,
      ),
    ],
  },
  {
    id: "dk-inheritance",
    title: "Inheritance & Polymorphism",
    subject: "البرمجة الكائنية",
    lecture: { number: 3, title: "البرمجة الكائنية" },
    lectureId: null,
    cards: [
      card("ip-1", "Keyword for class inheritance in Java?", "extends.", null, null),
      card(
        "ip-2",
        "What is method overriding?",
        "A subclass redefines a method of its parent with the same signature.",
        null,
        null,
      ),
      card("ip-3", "Can an abstract class be instantiated?", "No.", null, null),
      card("ip-4", "What does super() call?", "The parent class constructor.", null, null),
      card(
        "ip-5",
        "Run-time polymorphism relies on…",
        "Dynamic dispatch of overridden methods.",
        null,
        null,
      ),
    ],
  },
];

function rate(entries: readonly [string, Rating][], on: string): DeckProgress {
  return Object.fromEntries(entries.map(([id, rating]) => [id, { rating, on }]));
}

/** Seed progress relative to `today` (ISO), so "last reviewed" reads like the Figma cards. */
export function deckProgressFixture(today: string): Readonly<Record<string, DeckProgress>> {
  const ago = (n: number) => isoDay(new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000));
  return {
    "dk-bst": rate(
      [
        ["bst-1", "know"],
        ["bst-2", "hard"],
        ["bst-3", "forgot"],
        ["bst-4", "know"],
        ["bst-5", "know"],
      ],
      today,
    ),
    "dk-bigo": rate(
      [
        ["bo-1", "know"],
        ["bo-2", "hard"],
        ["bo-3", "forgot"],
      ],
      ago(6),
    ),
    "dk-inheritance": rate(
      [
        ["ip-1", "know"],
        ["ip-2", "know"],
        ["ip-3", "know"],
        ["ip-4", "know"],
        ["ip-5", "know"],
      ],
      ago(3),
    ),
  };
}

export const CREATE_SOURCES_FIXTURE: readonly CreateSource[] = [
  {
    id: "fx-03",
    kind: "lecture",
    title: "Lecture 4: Binary Search Trees",
    suggestedTitle: "Binary Search Trees",
  },
  { id: "fx-05", kind: "lecture", title: "Lecture 5: AVL Trees", suggestedTitle: "AVL Trees" },
  {
    id: "sx-1",
    kind: "summary",
    title: "Binary Search Trees — Detailed summary",
    suggestedTitle: "BST Summary",
  },
  { id: "nt-1", kind: "notes", title: "Tree traversal notes", suggestedTitle: "Tree Traversal" },
];
