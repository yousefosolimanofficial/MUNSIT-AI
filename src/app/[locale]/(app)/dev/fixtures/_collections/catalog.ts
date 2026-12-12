import { LECTURES_FIXTURE } from "@/features/lectures";
import { NOTES_FIXTURE, type Note } from "@/features/notes";
import { QUESTION_SETS_FIXTURE, type QuestionSet } from "@/features/question-bank";
import { SUMMARIES_FIXTURE, type Summary } from "@/features/summaries";
import { ROUTES } from "@/i18n/routes";
import { collectionKey, type CollectionItem } from "@/shared/collections/collections";

/*
 * DEVELOPMENT FIXTURE ONLY (Batch 05): the item catalog for the Favorites and My Folders demo,
 * built from the EXISTING module fixtures (lectures, summaries, question sets, notes) so every
 * module shows the same items. "Open original" goes to each module's dev fixture route. Only the
 * dev fixture pages import this file (the `_collections` folder is private: not a route).
 * Descriptions for lectures and question sets (which have none in their own modules) are the
 * Figma page 12 / 13 card texts; others are left empty.
 *
 * FC-01: the catalog is built from the CURRENT demo data (`LiveCatalog.tsx` passes the live Notes,
 * Question Bank and Summaries stores), so created, renamed, duplicated and deleted items match
 * their own modules. Without sources it falls back to the seed fixtures (server render, tests).
 * Only `fx-03` has a Lecture Details page; other lectures have no "open" target (`href: null`),
 * which the cards show as an honest "details unavailable" state. Course codes are never invented.
 */

export interface CatalogSources {
  readonly notes: readonly Note[];
  readonly questionSets: readonly QuestionSet[];
  readonly summaries: readonly Summary[];
}

export const SEED_SOURCES: CatalogSources = {
  notes: NOTES_FIXTURE,
  questionSets: QUESTION_SETS_FIXTURE,
  summaries: SUMMARIES_FIXTURE,
};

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

export function buildCollectionsCatalog(sources: CatalogSources = SEED_SOURCES): CollectionItem[] {
  const lectures: CollectionItem[] = LECTURES_FIXTURE.map((l) => ({
    key: collectionKey("lecture", l.id),
    type: "lecture",
    title: l.title,
    course: { code: l.course.code ?? null, name: l.course.name },
    lectureTitle: null,
    description: LECTURE_DESCRIPTIONS[l.id] ?? "",
    meta: { kind: "lecture", durationSeconds: l.durationSeconds, ready: l.status === "ready" },
    href: l.id === DETAILED_LECTURE ? ROUTES["dev.lectureDetailsFixture"] : null,
  }));
  const summaries: CollectionItem[] = sources.summaries.map((s) => ({
    key: collectionKey("summary", s.id),
    type: "summary",
    title: s.title,
    course: s.course,
    lectureTitle: s.lectureTitle,
    description: s.preview,
    meta: { kind: "summary", summaryType: s.type },
    href: { pathname: ROUTES["dev.summaryReaderFixture"], query: { id: s.id } },
  }));
  const questions: CollectionItem[] = sources.questionSets.map((q) => ({
    key: collectionKey("questions", q.id),
    type: "questions",
    title: q.title,
    course: q.course,
    lectureTitle: `Lecture ${q.lecture.number}: ${q.lecture.title}`,
    description: QUESTION_DESCRIPTIONS[q.id] ?? "",
    meta: { kind: "questions", count: q.questions.length, difficulty: q.difficulty },
    href: { pathname: ROUTES["dev.quizFixture"], query: { id: q.id } },
  }));
  const notes: CollectionItem[] = sources.notes.map((n) => ({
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
