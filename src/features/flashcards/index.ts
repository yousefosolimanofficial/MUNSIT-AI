/*
 * AI Flashcards feature (Roadmap Phase 17, Batch 02): library, create, deck details and study.
 * "UI-complete, not functional": no Flashcards or AI backend contract exists. Production routes
 * resolve `UNAVAILABLE_FLASHCARDS_SOURCE`; sample decks are dev-fixture only.
 */
export { FlashcardsPage, type FlashcardsDemo } from "./components/FlashcardsPage";
export {
  CreateDeckDemo,
  CreateDeckForm,
  DeckDetailsContent,
  DeckDetailsDemo,
  StudyDemo,
  type FlashcardLinks,
} from "./components/FlashcardScreens";
export { StudySession, withRating } from "./components/StudySession";
export type { FlashcardsCopy } from "./components/ui";
export {
  deckStatus,
  deriveLibraryStats,
  isoDay,
  queryDecks,
  resolveFlashcards,
  summarizeDeck,
  DEFAULT_DECK_QUERY,
  UNAVAILABLE_FLASHCARDS_SOURCE,
  type Deck,
  type DeckProgress,
  type FlashcardsState,
} from "./model/library";
/** DEVELOPMENT FIXTURE ONLY: sample decks, seed ratings and create sources. */
export {
  CREATE_SOURCES_FIXTURE,
  DECKS_FIXTURE,
  deckProgressFixture,
} from "./model/flashcards.fixture";
