/**
 * MUNSIT AI route constants — the single source of every application path (Phase 04,
 * docs/phases/phase-04-plan.md §7.2, decisions D-R1/D-R2/D-R11/D-R12, ADR-003).
 *
 * - Keys are stable route keys (dot = nesting, used for breadcrumbs later); values are the
 *   internal path templates (`[param]` = dynamic segment).
 * - The same paths serve both locales: Arabic unprefixed, English under `/en` (routing.ts).
 * - Only routes approved in the plan are listed. Deferred/unresolved routes (AI Tutor, Quiz
 *   Results, Answer Review) are intentionally absent until their decisions are made (D-08, D-09).
 * - Static segments (`new`, `record`) win over dynamic ones, so they can never be used as ids.
 *
 * This module imports nothing, so both `src/i18n` and `src/shared` can depend on it.
 */
export const ROUTES = {
  landing: "/",
  "auth.login": "/login",
  "auth.register": "/register",
  "auth.forgotPassword": "/forgot-password",
  "auth.resetPassword": "/reset-password",
  /** Email verification (Phase 21, EV-1). UI only until Increment A1. */
  "auth.verifyEmail": "/verify-email",
  dashboard: "/dashboard",
  lectures: "/lectures",
  "lectures.detail": "/lectures/[lectureId]",
  "lectures.record": "/lectures/record",
  summaries: "/summaries",
  "summaries.reader": "/summaries/[summaryId]",
  questions: "/questions",
  "questions.new": "/questions/new",
  "questions.quiz": "/questions/[setId]/quiz",
  flashcards: "/flashcards",
  "flashcards.new": "/flashcards/new",
  "flashcards.deck": "/flashcards/[deckId]",
  "flashcards.study": "/flashcards/[deckId]/study",
  notes: "/notes",
  "notes.new": "/notes/new",
  "notes.editor": "/notes/[noteId]",
  favorites: "/favorites",
  folders: "/folders",
  /** AI Presentation Coach (Batch 06, Figma page 15). */
  presentationCoach: "/presentation-coach",
  "folders.detail": "/folders/[folderId]",
  settings: "/settings",
  "settings.profile": "/settings/profile",
  "settings.preferences": "/settings/preferences",
  "settings.notifications": "/settings/notifications",
  "settings.security": "/settings/security",
  "settings.subscription": "/settings/subscription",
  "dev.components": "/dev/components",
  "dev.tokens": "/dev/tokens",
  "dev.errorTest": "/dev/error-test",
  /** Development-only E2E fixture (`page.fixture.tsx`): not a route in production builds. */
  "dev.navigationGuardFixture": "/dev/fixtures/navigation-guard",
  /** Development-only demo fixtures (Batch 01): not routes in production builds. */
  "dev.lecturesFixture": "/dev/fixtures/lectures",
  "dev.lectureDetailsFixture": "/dev/fixtures/lecture-details",
  "dev.summariesFixture": "/dev/fixtures/summaries",
  "dev.summaryReaderFixture": "/dev/fixtures/summary-reader",
  "dev.notesFixture": "/dev/fixtures/notes",
  "dev.noteEditorFixture": "/dev/fixtures/note-editor",
  /** Development-only demo fixtures (Batch 02): not routes in production builds. */
  "dev.questionsFixture": "/dev/fixtures/questions",
  "dev.questionGeneratorFixture": "/dev/fixtures/question-generator",
  "dev.quizFixture": "/dev/fixtures/quiz",
  "dev.flashcardsFixture": "/dev/fixtures/flashcards",
  "dev.flashcardCreateFixture": "/dev/fixtures/flashcard-create",
  "dev.flashcardDeckFixture": "/dev/fixtures/flashcard-deck",
  "dev.flashcardStudyFixture": "/dev/fixtures/flashcard-study",
  /** Development-only demo fixtures (Batch 03): not routes in production builds. */
  "dev.recordingFixture": "/dev/fixtures/recording",
  "dev.tutorFixture": "/dev/fixtures/tutor",
  // Batch 04 (Phase 20): Settings demo.
  "dev.settingsFixture": "/dev/fixtures/settings",
  // Batch 05 (Phases 18-19): Favorites and My Folders demo (shared collections store).
  "dev.favoritesFixture": "/dev/fixtures/favorites",
  "dev.foldersFixture": "/dev/fixtures/folders",
  "dev.folderFixture": "/dev/fixtures/folder",
  // Batch 06: Presentation Coach demo (sample data, labelled).
  "dev.presentationCoachFixture": "/dev/fixtures/presentation-coach",
} as const;

export type RouteKey = keyof typeof ROUTES;
export type RoutePath = (typeof ROUTES)[RouteKey];

/** Route keys in declaration order (typed `Object.keys`). */
export const ROUTE_KEYS = Object.keys(ROUTES) as RouteKey[];

/** next-intl `pathnames`: identical path for every locale (D-R2, shared segments). */
export const PATHNAMES = Object.fromEntries(Object.values(ROUTES).map((path) => [path, path])) as {
  readonly [P in RoutePath]: P;
};
