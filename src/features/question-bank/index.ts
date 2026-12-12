/*
 * AI Question Bank feature (Roadmap Phase 15, Batch 02): library, generator, quiz, results and
 * answer review. "UI-complete, not functional": no Question Bank or AI backend contract exists.
 * Production routes resolve `UNAVAILABLE_QUESTION_BANK_SOURCE`; sample data is dev-fixture only.
 */
export { QuestionBankPage, type QuestionBankDemo } from "./components/QuestionBankPage";
export {
  QuizGeneratorForm,
  QuizGeneratorPage,
  type GeneratorLinks,
} from "./components/QuizGenerator";
export { AnswerReview, QuizResults, QuizSession } from "./components/QuizFlow";
export { QuizRunner, type QuizRunnerLinks } from "./components/QuizRunner";
export type { QuestionBankCopy } from "./components/ui";
export {
  deriveStats,
  isValidCount,
  newAttempt,
  querySets,
  resolveQuestionBank,
  scoreAttempt,
  topicScores,
  UNAVAILABLE_QUESTION_BANK_SOURCE,
  DEFAULT_SET_QUERY,
  type QuestionBankState,
  type QuestionSet,
  type QuizAttempt,
  type QuizMode,
} from "./model/library";
/** DEVELOPMENT FIXTURE ONLY: Figma-based sample sets, seed attempts and generator sources. */
export {
  GENERATOR_SOURCES_FIXTURE,
  QUESTION_SETS_FIXTURE,
  QUIZ_ATTEMPTS_FIXTURE,
} from "./model/question-bank.fixture";
export { useQuestionBankDemo } from "./model/question-bank-demo-store.fixture";
