# MUNSIT AI — Master Backlog (proposed)

Consolidated 2026-12-12 from the Functional Consistency audit and every backlog in the repository
documentation. **Proposed** — priorities are for owner review. Every original item is kept with its
source; nothing here is approved for implementation unless a batch says so.

Priorities: **P0** critical blocker · **P1** important functional issue · **P2** quality
improvement · **P3** optional refinement. Kind: **D** genuine defect · **S** subjective design
improvement · **O** obligation / integration (blocked on an external decision or contract).

Sources: DV = [design-values.md](design-values.md) section; PR = [PROGRESS.md](PROGRESS.md);
B06 = [phases/batch-06-presentation-coach.md](phases/batch-06-presentation-coach.md);
FC = Functional Consistency audit (2026-12-12) and [phases/fc-01-collections-consistency.md](phases/fc-01-collections-consistency.md),
[phases/fc-02-unified-folders-preferences.md](phases/fc-02-unified-folders-preferences.md).

**Status (2026-12-12):** FC-01 **CLOSED** — PR #134 squash-merged as `75a1a0c` (owner acceptance
testing completed). FC-02 **CLOSED** — PR #135 squash-merged as `180712b`. Functional Consistency is complete within its approved development-demo scope. PP-01 **CLOSED** — PR #136 squash-merged as `c8cc0fc`. Standalone PP-02…PP-04 batches are not started (roadmap change); visual polish requires owner-provided visual references (visual design freeze). Demo readiness QA findings DQ-1, DQ-2 and visual observations VO-1…VO-3: [phases/demo-readiness-qa.md](phases/demo-readiness-qa.md). Finding IDs F-1 … F-15 are the original audit
IDs, unchanged; F-16 was added in this backlog from DV §26 (not an audit ID).

## Functional Consistency

| ID   | Item                                                                                                      | P   | Kind | Source                 | Status                                                                      |
| ---- | --------------------------------------------------------------------------------------------------------- | --- | ---- | ---------------------- | --------------------------------------------------------------------------- |
| F-1  | New notes missing from Favorites / Folders                                                                | P1  | D    | FC; DV §26             | **Fixed in FC-01**                                                          |
| F-2  | Renamed / edited notes keep old titles in collections                                                     | P1  | D    | FC; DV §26             | **Fixed in FC-01**                                                          |
| F-3  | Deleted notes / sets / summaries leave favourite and folder references                                    | P1  | D    | FC                     | **Fixed in FC-01**                                                          |
| F-4  | Summary deletion lost on reload; not reflected in collections                                             | P1  | D    | FC                     | **Fixed in FC-01**                                                          |
| F-5  | Notes folders separate from My Folders                                                                    | P1  | D    | FC; DV §26             | **Fixed in FC-02** (My Folders single source; migration `notes-folders-v1`) |
| F-6  | No favourite control in the Question Bank                                                                 | P2  | D    | FC                     | **Fixed in FC-01**                                                          |
| F-7  | Lectures without a details page linked to the library                                                     | P2  | D    | FC                     | **Fixed in FC-01** (honest "details unavailable")                           |
| F-8  | New / duplicated question sets missing from collections                                                   | P2  | D    | FC                     | **Fixed in FC-01**                                                          |
| F-9  | Saved quiz difficulty / mode ignored by the quiz generator                                                | P2  | D    | FC                     | **Fixed in FC-02**                                                          |
| F-10 | Summary type `brief` (preferences) vs `short` (Summaries)                                                 | P2  | D    | FC                     | **Fixed in FC-02** (`short` canonical; legacy `brief` read as `short`)      |
| F-11 | Unused hard-coded stats / folder counts passed to Notes and Summaries                                     | P3  | D    | FC                     | **Fixed in FC-02** (removed; all values derived)                            |
| F-12 | Invented course-code fallback in the collections catalog                                                  | P3  | D    | FC                     | **Fixed in FC-01**                                                          |
| F-13 | Demo state spread over separate session stores; no single demo reset                                      | P3  | S    | FC                     | Open (Summaries now has its own store since FC-01)                          |
| F-14 | Native form controls used while shared primitives are outstanding                                         | P2  | D    | FC; PR O-1…O-7         | Addressed in PP-01 (`c8cc0fc`); see UI-1                                    |
| F-15 | Observation (no defect): production pages use unavailable sources; the catalog is built only on dev pages | —   | —    | FC                     | Verified again in FC-01 and FC-02 (build has no `dev/fixtures` routes)      |
| F-16 | Cross-module demo data consistency to verify end to end                                                   | P1  | O    | DV §26 (high priority) | **Covered in FC-02** (`fc-02-unified-folders.spec.ts` + FC-01 spec)         |

## UI and Design System

| ID   | Item                                                                                                              | P   | Kind | Source                     |
| ---- | ----------------------------------------------------------------------------------------------------------------- | --- | ---- | -------------------------- |
| UI-1 | Deferred primitives O-1 Textarea, O-2 Select, O-3 Checkbox, O-4 Radio, O-5 Switch, O-6 Tooltip, O-7 Generic Badge | P2  | O    | PR Outstanding obligations | Delivered in PP-01 (`c8cc0fc`): contracts in phases/pp-01-shared-components.md |
| UI-2 | I-2: `UI/Navigation` (Cairo) "ExtraBold" at weight 400 — NOT VERIFIED                                             | P3  | D    | PR Risks                   |
| UI-3 | Figma 132-wide filter menus vs shared Menu                                                                        | P3  | S    | DV §23                     |
| UI-4 | Presentation Coach: LTR chrome frames in Figma                                                                    | P3  | S    | B06                        |
| UI-5 | Presentation Coach: Light-mode Figma variable limitation                                                          | P3  | S    | B06                        |

## UX Improvements

| ID    | Item                                                                   | P   | Kind | Source |
| ----- | ---------------------------------------------------------------------- | --- | ---- | ------ |
| UX-1  | Reader / modal loading-error states `2394:7041` / `2394:7471`          | P2  | S    | DV §22 |
| UX-2  | Notes Organization `2431:4435`                                         | P2  | S    | DV §22 |
| UX-3  | AI Suggestion States `2433:7611`; Transcript Note `2433:5723`          | P3  | S    | DV §22 |
| UX-4  | Assistant Conversation / Loading states; rich-text editing             | P3  | S    | DV §22 |
| UX-5  | Mobile step-by-step quiz generator                                     | P2  | S    | DV §23 |
| UX-6  | QB "متابعة آخر اختبار" in the header row                               | P3  | S    | DV §23 |
| UX-7  | Tablet navigator as a sheet                                            | P3  | S    | DV §23 |
| UX-8  | Highlights card and quick-note designs once transcription exists       | P3  | S    | DV §24 |
| UX-9  | Avatar crop / upload interaction                                       | P3  | S    | DV §25 |
| UX-10 | Plan comparison / upgrade screen detail                                | P3  | S    | DV §25 |
| UX-11 | Favorites / Folders bottom-sheet variants (details, filters) on mobile | P2  | S    | DV §26 |
| UX-12 | Drag-and-drop organization                                             | P3  | S    | DV §26 |
| UX-13 | Presentation Coach: dedicated live-session leave-guard copy            | P2  | S    | B06    |
| UX-14 | Presentation Coach: camera-disconnect copy                             | P2  | S    | B06    |

## Responsive Design

| ID   | Item                                                         | P   | Kind | Source |
| ---- | ------------------------------------------------------------ | --- | ---- | ------ |
| RD-1 | 320 px MobTopBar wordmark clipping                           | P2  | D    | B06    |
| RD-2 | Presentation Coach detector chip wrap order in RTL           | P3  | D    | B06    |
| RD-3 | Presentation Coach Report desktop whitespace balance         | P3  | S    | B06    |
| RD-4 | Hide the tab-strip scrollbar on mobile (Favorites / Folders) | P3  | S    | DV §26 |

## Accessibility

| ID   | Item                                                                                                                                                                                                                                                                                                                                                                                                             | P   | Kind | Source                                                |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ---- | ----------------------------------------------------- |
| A-1  | G-1 browser Back on guarded pages (risk accepted; Notes / Recording findings §6 required before production)                                                                                                                                                                                                                                                                                                      | P1  | D    | PR Risks G-1                                          |
| A-2  | W-1 WebKit guard prompt reloads instead of going back                                                                                                                                                                                                                                                                                                                                                            | P1  | D    | PR Risks W-1                                          |
| A-3  | R-2 404 page blank without JavaScript (resolve or re-accept before launch)                                                                                                                                                                                                                                                                                                                                       | P1  | D    | PR Risks R-2                                          |
| A-4  | Automated a11y on dialogs in open state                                                                                                                                                                                                                                                                                                                                                                          | P2  | O    | DV §23 Quality                                        |
| A-11 | **New (found while reproducing FC-01):** Light theme, English — Favorites collection type badges and the active tab count are 3.8–4.2:1 (< 4.5:1). Same cause on the Question Bank difficulty / status chips and the Notes lecture chip. **Fixed in FC-02** (Light-only `light:` variant; Dark unchanged). PP-01 extended the fix to every fixture page (22 further English-Light chips; sweep now 0 violations) | P1  | D    | FC-01 (`fc-01-collections.spec.ts`, expected failure) |

## Performance

| ID   | Item                                             | P   | Kind | Source |
| ---- | ------------------------------------------------ | --- | ---- | ------ |
| PF-1 | Avatar PNGs ~1.5 MB each; export smaller sources | P2  | D    | DV §24 |

## Visual Polish

| ID   | Item                                                                            | P   | Kind | Source |
| ---- | ------------------------------------------------------------------------------- | --- | ---- | ------ |
| VP-1 | Card flip / result ring animation tuning                                        | P3  | S    | DV §23 |
| VP-2 | Animated avatar / speaking states, real audio narration, node transition motion | P3  | S    | DV §24 |
| VP-3 | Motion for the Settings nav indicator and toggles                               | P3  | S    | DV §25 |
| VP-4 | Motion for undo toasts and card removal                                         | P3  | S    | DV §26 |

## Integration (each blocked on an agreed contract)

| ID   | Item                                                                                                              | P   | Kind | Source  |
| ---- | ----------------------------------------------------------------------------------------------------------------- | --- | ---- | ------- |
| IN-1 | Computer Vision engine integration (no agreed contract)                                                           | P1  | O    | B06; PR |
| IN-2 | Question Bank, Flashcards and AI generation APIs                                                                  | P1  | O    | DV §23  |
| IN-3 | Results / Review routes (D-08 / D-09); real lecture ids on sets / decks                                           | P1  | O    | DV §23  |
| IN-4 | Recording upload / save, transcription and processing (Phase 12 backend)                                          | P1  | O    | DV §24  |
| IN-5 | AI Tutor service, conversation API, quiz generation; production tutor route (D-08)                                | P1  | O    | DV §24  |
| IN-6 | Profile, avatar, password, sessions, logout, notifications, subscription / billing, data export, account deletion | P1  | O    | DV §25  |
| IN-7 | Server sync of learning preferences and theme / language                                                          | P2  | O    | DV §25  |
| IN-8 | Favorites and folders API; server-side counts; catalog from real module data                                      | P1  | O    | DV §26  |
| IN-9 | Notes and Summaries APIs                                                                                          | P1  | O    | DV §22  |

## Security

| ID   | Item                                                                                                                   | P   | Kind | Source      |
| ---- | ---------------------------------------------------------------------------------------------------------------------- | --- | ---- | ----------- |
| SE-1 | Production authentication blocked: `AUTHENTICATION_AVAILABLE=false`, BFF disabled (ADR-005 / ADR-006) — launch blocker | P0  | O    | PR Phase 21 |
| SE-2 | Backend risks B-3, B-4, B-9; A2 Resend Verification blocked                                                            | P1  | O    | PR Phase 21 |
| SE-3 | Planned OTP codes, HTTPS backend, Swagger, test accounts / test OTP access, real Safari/WebKit HTTPS validation        | P1  | O    | PR Phase 21 |

## Testing and Quality

| ID  | Item                                                                                                                                                                                                                             | P   | Kind | Source                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ---- | ---------------------------------------- |
| Q-1 | R-3 real Firefox, Safari (macOS / iOS) and Edge pass before launch                                                                                                                                                               | P1  | O    | PR Risks R-3                             |
| Q-2 | Firefox / WebKit pass for the study keyboard shortcuts                                                                                                                                                                           | P2  | O    | DV §23 Quality                           |
| Q-3 | Presentation Coach: real hardware cameras (incl. USB unplug), Firefox / WebKit, real screen readers                                                                                                                              | P1  | O    | B06                                      |
| Q-4 | Presentation Coach: Figma `AFTER_DELAY` auto-transition play-test                                                                                                                                                                | P3  | O    | B06                                      |
| Q-5 | Flaky verify-context test D-P10-11 (separate PR)                                                                                                                                                                                 | P2  | D    | memory follow-up after #122              |
| Q-6 | **New:** `presentation-coach.test.tsx` "no production file imports the sample fixture" fails on Windows (path filter uses `/dev/`; Windows paths use `\`). Passes on Linux CI. **Fixed in FC-02** (`path.relative` + `path.sep`) | P2  | D    | FC-01 (reproduced on baseline `9306e17`) |
| Q-7 | Landing public-launch blockers: English copy P07-D1, legal pages P07-D2, pricing P07-D4, Hero video asset                                                                                                                        | P0  | O    | PR Phase 07                              |
