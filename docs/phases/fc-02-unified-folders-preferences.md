# FC-02 — Unified Folders & Learning Preferences

Status: **Draft PR, not merged.** Branch `fix/fc-02-unified-folders-preferences` from `75a1a0c`
(FC-01 merged, main CI green). Development demo only: production routes keep their honest
unavailable states; no backend, AWS, authentication (`AUTHENTICATION_AVAILABLE=false`) or ADR-006
change; no new dependency.

## Scope

| ID   | Finding                                                    | Result                                     |
| ---- | ---------------------------------------------------------- | ------------------------------------------ |
| F-5  | Notes folders separate from My Folders                     | Fixed: My Folders is the single source     |
| F-9  | Saved quiz difficulty / mode ignored by the quiz generator | Fixed                                      |
| F-10 | Summary type `brief` vs `short`                            | Fixed: `short` canonical, `brief` migrated |
| F-11 | Unused hard-coded stats / folder counts / tags             | Fixed: removed, all values derived         |
| F-16 | Cross-module consistency to verify end to end              | Covered by new unit and e2e tests          |
| A-11 | Light-theme contrast on Favorites badges / tab count       | Fixed (Light only; Dark unchanged)         |
| Q-6  | Windows-only failure of a Presentation Coach unit test     | Fixed                                      |

Not in scope (unchanged): F-13 unified demo reset, F-14 / O-1…O-7 shared form primitives, Product
Polish, Computer Vision, backend integration.

## F-5 — Folder source of truth and migration

- **Model.** Folder definitions and memberships live only in the shared collections state
  (`CollectionsState.folders`, session store `munsit.demo.collections.v1`). My Notes has no folder
  list of its own any more: the Folder Navigator, the move dialog and the editor's folder field
  list the collection folders; a note's folders are the folders holding its `note:<id>` reference.
  Counts are derived from the current notes list (deleted notes never count).
- **Migration `notes-folders-v1`** (`src/features/notes/model/note-folders.ts`), applied once per
  session state and recorded in `CollectionsState.migrations`:
  1. The former fixed folders become ordinary collection folders: `notes-lectures`
     ("ملاحظات المحاضرات"), `notes-personal` ("ملاحظات شخصية"), `notes-exams` ("مراجعة
     الامتحانات"). An existing folder with the same id **or the same name** is reused, so no
     duplicate folder is created.
  2. Every note that is in none of those folders is added to the folder it used to show in: its
     legacy explicit `folder` (saved by the old move action), else Lectures when linked to a
     lecture, else Personal. Existing My Folders folders and memberships are untouched.
  3. Idempotent: once recorded, a second run returns the same state object (no write). A note the
     user later removes from a folder is not re-added.
- **Existing session data.** States saved before FC-02 (no `migrations` field) are still valid and
  are migrated on the next Notes / Favorites / My Folders visit. The legacy `Note.folder` field is
  read only by the migration and is no longer written.
- **Synchronisation.** Create, rename and delete in My Folders show in Notes immediately (same
  store). Moving a note in Notes, or choosing a folder in the editor, removes it from its current
  folder and adds it to the target; its other memberships are kept. Deleting a folder never
  deletes notes. Deleting a note still purges its favourite and folder references (FC-01).
- **Documented semantic changes.** A note can now appear in several folders (My Folders already
  allowed this); "no folder" replaces the old fallback to the derived folder. Folder names are
  stored data and are shown as typed in both locales (as for the existing My Folders seed), so
  the former Notes folders show their Arabic names in English too. My Folders starts with seven
  folders (four seed + three former Notes folders).

## F-9 — Quiz preferences

The Quiz Generator reads `useLearningPreferences()`: difficulty and mode start from the saved
values. A choice made in the generator applies to that quiz only and never writes the saved
preferences. The AI Tutor behaviour is unchanged.

## F-10 — Canonical summary type

`short` is the canonical internal frontend type (preferences now match Summaries and the
collections metadata). A stored legacy `brief` is read as `short`; other saved values are kept.
Labels: Arabic "مختصر" (unchanged), English "Short" (was "Brief", now matching Summaries). This is
an internal frontend decision, not an API contract; no summary generation is claimed.

## F-11 — Unused statistics removed

`NotesLibraryState` no longer carries `stats`, `folderCounts` or `tags`, and `SummaryLibraryState`
no longer carries `stats`. The fixtures `NOTES_STATS_FIXTURE` (24 / 18 / 6),
`NOTE_FOLDER_COUNTS_FIXTURE`, `NOTE_TAGS_FIXTURE` and `SUMMARY_STATS_FIXTURE` (12 / 4 / 5) are
removed; every consumer was checked (fixture pages and unit tests only). Summaries' non-demo view
now derives its numbers from the list, as the demo view already did.

## A-11 — Light-theme contrast

Measured with axe (English, Light): active tab count 3.82:1; info-blue and green badges 4.21 /
4.19:1. The same cause (a 12% accent tint behind small accent text) also failed on the Question
Bank difficulty / status chips and the Notes lecture chip. Fix: a Light-only Tailwind variant
`light:` (`src/design-system/base.css`) that lightens or removes the tint in Light only; tokens and
the Dark theme are unchanged. The FC-01 expected-failure marker is removed; Favorites, My Folders,
Notes and Question Bank pass axe (WCAG 2.2 AA tags) in Arabic and English, Light and Dark.

## Q-6 — Windows test compatibility

The isolation test filtered paths with the string `"/dev/"`, which never matches Windows paths.
It now checks `path.relative(root, file).split(path.sep).includes("dev")`, the same intent on
every platform.

## Verification

See the PR description for the exact commands and results of this delivery.

## Known limitations

- Demo state is still session-only and split across stores (F-13 open); no single reset.
- Folder names are not localised (stored data).
- Native form controls remain until the shared primitives exist (F-14 / O-1…O-7).
