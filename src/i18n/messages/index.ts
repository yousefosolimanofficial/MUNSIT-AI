/**
 * Message catalogs: one JSON file per namespace per locale (`messages/<locale>/<namespace>.json`,
 * Roadmap §3). Add a namespace by creating the file in BOTH locales and registering it below;
 * messages.test.ts fails if the two locales do not have exactly the same keys.
 *
 * Copy rules: Arabic text verbatim from Figma / Handoff only. Do not invent final copy for
 * unfinished modules. The `dev` namespace holds development-only fixtures for the temporary
 * /dev/tokens route and tests — never use it in product screens. The `landing` namespace's English
 * values are PROPOSED (Phase 07 P07-D1) and gated out of production until approved
 * (src/features/landing/model/gates.ts). The `authentication` namespace's English values are DRAFT
 * (Phase 08 D-08-3, not approved); English Authentication is never enabled in production. (The file
 * is not named `auth.json`: that name is reserved for credential files by the repository guard.)
 * The `dashboard` namespace's English values are PROPOSED (Dashboard D1, not approved); Arabic is
 * verbatim from Figma page 03. The `lectures` namespace (Phase 10 P10-1): Arabic verbatim from
 * Figma page 04 except the strings listed as PROPOSED in docs/design-values.md §19; English is
 * PROPOSED. The `lectureDetail` namespace (Phase 11, Batch 01): Arabic verbatim from Figma page 05
 * except the strings listed as PROPOSED in docs/design-values.md §22; English is PROPOSED. The
 * `summaries` (Phase 14) and `notes` (Phase 16) namespaces follow the same rule (Figma pages 08, 10), as do `questionBank` (Phase 15,
 * page 09) and `flashcards` (Phase 17, page 11), `liveRecording` (Phase 12, page 06) and `aiTutor`
 * (Phase 13, page 07), `settings` (Phase 20, page 14), and `collections` / `favorites` / `folders` (Phases 18-19,
 * pages 12-13; `collections` holds the copy both modules share), and `presentationCoach` (Batch 06,
 * page 15): Arabic verbatim from Figma where the design has it, the rest PROPOSED; English PROPOSED.
 */
import arAuthentication from "./ar/authentication.json";
import arCommon from "./ar/common.json";
import arDashboard from "./ar/dashboard.json";
import arDev from "./ar/dev.json";
import arErrors from "./ar/errors.json";
import arLanding from "./ar/landing.json";
import arLectureDetail from "./ar/lectureDetail.json";
import arLectures from "./ar/lectures.json";
import arLiveRecording from "./ar/liveRecording.json";
import arAiTutor from "./ar/aiTutor.json";
import arSettings from "./ar/settings.json";
import arCollections from "./ar/collections.json";
import arFavorites from "./ar/favorites.json";
import arFolders from "./ar/folders.json";
import arPresentationCoach from "./ar/presentationCoach.json";
import arNav from "./ar/nav.json";
import arNotes from "./ar/notes.json";
import arPages from "./ar/pages.json";
import arPatterns from "./ar/patterns.json";
import arFlashcards from "./ar/flashcards.json";
import arQuestionBank from "./ar/questionBank.json";
import arShell from "./ar/shell.json";
import arSummaries from "./ar/summaries.json";
import enAuthentication from "./en/authentication.json";
import enCommon from "./en/common.json";
import enDashboard from "./en/dashboard.json";
import enDev from "./en/dev.json";
import enErrors from "./en/errors.json";
import enLanding from "./en/landing.json";
import enLectureDetail from "./en/lectureDetail.json";
import enLectures from "./en/lectures.json";
import enLiveRecording from "./en/liveRecording.json";
import enAiTutor from "./en/aiTutor.json";
import enSettings from "./en/settings.json";
import enCollections from "./en/collections.json";
import enFavorites from "./en/favorites.json";
import enFolders from "./en/folders.json";
import enPresentationCoach from "./en/presentationCoach.json";
import enNav from "./en/nav.json";
import enNotes from "./en/notes.json";
import enPages from "./en/pages.json";
import enPatterns from "./en/patterns.json";
import enFlashcards from "./en/flashcards.json";
import enQuestionBank from "./en/questionBank.json";
import enShell from "./en/shell.json";
import enSummaries from "./en/summaries.json";

import type { AppLocale } from "../routing";

export const MESSAGES = {
  ar: {
    authentication: arAuthentication,
    common: arCommon,
    dashboard: arDashboard,
    dev: arDev,
    nav: arNav,
    presentationCoach: arPresentationCoach,
    pages: arPages,
    patterns: arPatterns,
    flashcards: arFlashcards,
    questionBank: arQuestionBank,
    errors: arErrors,
    landing: arLanding,
    lectureDetail: arLectureDetail,
    lectures: arLectures,
    liveRecording: arLiveRecording,
    aiTutor: arAiTutor,
    settings: arSettings,
    collections: arCollections,
    favorites: arFavorites,
    folders: arFolders,
    notes: arNotes,
    shell: arShell,
    summaries: arSummaries,
  },
  en: {
    authentication: enAuthentication,
    common: enCommon,
    dashboard: enDashboard,
    dev: enDev,
    nav: enNav,
    presentationCoach: enPresentationCoach,
    pages: enPages,
    patterns: enPatterns,
    flashcards: enFlashcards,
    questionBank: enQuestionBank,
    errors: enErrors,
    landing: enLanding,
    lectureDetail: enLectureDetail,
    lectures: enLectures,
    liveRecording: enLiveRecording,
    aiTutor: enAiTutor,
    settings: enSettings,
    collections: enCollections,
    favorites: enFavorites,
    folders: enFolders,
    notes: enNotes,
    shell: enShell,
    summaries: enSummaries,
  },
} as const satisfies Record<AppLocale, Record<string, unknown>>;

/** Arabic (default locale) is the source of truth for message keys and types. */
export type AppMessages = (typeof MESSAGES)["ar"];
