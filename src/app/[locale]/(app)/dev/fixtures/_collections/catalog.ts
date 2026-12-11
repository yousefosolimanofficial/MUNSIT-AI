import { LECTURES_FIXTURE } from "@/features/lectures";
import { NOTES_FIXTURE } from "@/features/notes";
import { QUESTION_SETS_FIXTURE } from "@/features/question-bank";
import { SUMMARIES_FIXTURE } from "@/features/summaries";
import { ROUTES } from "@/i18n/routes";
import { collectionKey, type CollectionItem } from "@/shared/collections/collections";

/*
 * DEVELOPMENT FIXTURE ONLY (Batch 05): the item catalog for the Favorites and My Folders demo,
 * built from the EXISTING module fixtures (lectures, summaries, question sets, notes) so every
 * module shows the same items. "Open original" goes to each module's dev fixture route. Only the
 * dev fixture pages import this file (the `_collections` folder is private: not a route).
 * Descriptions for lectures and question sets (which have none in their own modules) are the
 * Figma page 12 / 13 card texts; others are left empty.
 */

const LECTURE_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "fx-03": "شرح خصائص الـBinary Search Tree وطرق البحث داخل الشجرة.",
  "fx-05": "شرح اتزان الشجرة وحالات الدوران في AVL Trees.",
  "fx-02": "أهم مفاهيم الوراثة وتعدد الأشكال في البرمجة الكائنية.",
  "fx-06": "نظرة سريعة على مفهوم الذكاء الاصطناعي ومجالاته.",
};

const QUESTION_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "qs-bst": "أسئلة اختيار من متعدد وصح/غلط عن الـBinary Search Tree.",
};

/** The one lecture with a Lecture Details fixture (Figma page 05 sample). */
const DETAILED_LECTURE = "fx-03";

export function buildCollectionsCatalog(): CollectionItem[] {
  const lectures: CollectionItem[] = LECTURES_FIXTURE.map((l) => ({
    key: collectionKey("lecture", l.id),
    type: "lecture",
    title: l.title,
    course: { code: l.course.code ?? l.course.id.toUpperCase(), name: l.course.name },
    lectureTitle: null,
    description: LECTURE_DESCRIPTIONS[l.id] ?? "",
    meta: { kind: "lecture", durationSeconds: l.durationSeconds, ready: l.status === "ready" },
    href:
      l.id === DETAILED_LECTURE
        ? ROUTES["dev.lectureDetailsFixture"]
        : ROUTES["dev.lecturesFixture"],
  }));
  const summaries: CollectionItem[] = SUMMARIES_FIXTURE.map((s) => ({
    key: collectionKey("summary", s.id),
    type: "summary",
    title: s.title,
    course: s.course,
    lectureTitle: s.lectureTitle,
    description: s.preview,
    meta: { kind: "summary", summaryType: s.type },
    href: { pathname: ROUTES["dev.summaryReaderFixture"], query: { id: s.id } },
  }));
  const questions: CollectionItem[] = QUESTION_SETS_FIXTURE.map((q) => ({
    key: collectionKey("questions", q.id),
    type: "questions",
    title: q.title,
    course: q.course,
    lectureTitle: `Lecture ${q.lecture.number}: ${q.lecture.title}`,
    description: QUESTION_DESCRIPTIONS[q.id] ?? "",
    meta: { kind: "questions", count: q.questions.length, difficulty: q.difficulty },
    href: { pathname: ROUTES["dev.quizFixture"], query: { id: q.id } },
  }));
  const notes: CollectionItem[] = NOTES_FIXTURE.map((n) => ({
    key: collectionKey("note", n.id),
    type: "note",
    title: n.title,
    course: n.course,
    lectureTitle: n.lecture?.title ?? null,
    description: n.body,
    meta: {
      kind: "note",
      startSeconds: n.lecture?.startSeconds ?? null,
      linked: n.lecture !== null,
    },
    href: { pathname: ROUTES["dev.noteEditorFixture"], query: { id: n.id } },
  }));
  return [...lectures, ...summaries, ...questions, ...notes];
}
