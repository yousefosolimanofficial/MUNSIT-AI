# FC-01 — Shared Collections & Data Consistency

Status: **CLOSED.** PR #134 squash-merged as `75a1a0c` (approved head `f1f2ad5`; owner acceptance
testing completed). Branch `fix/fc-01-collections-consistency` from `9306e17`. A-11 and Q-6, found
here, were fixed in FC-02.
Development demo only: production routes are unchanged (honest unavailable states) and every
change below lives in dev fixtures or demo stores.

## Reproduction (before any fix)

`tests/e2e/fc-01-collections.spec.ts` was written first and run against the unchanged baseline
(`9306e17`, local dev server): **10 failed, 4 passed**.

| Finding                             | Baseline result                                                       |
| ----------------------------------- | --------------------------------------------------------------------- |
| F-1 new favourite note              | Favorites note count 6 (expected 7); not addable to folders           |
| F-2 renamed note                    | Favorites / folder card kept the old title                            |
| F-3 deleted note                    | Favorites note count stayed 6; folder count unchanged                 |
| F-3 / F-8 deleted question set      | Favorites questions count stayed 3                                    |
| F-4 deleted summary                 | Reappeared after reload                                               |
| F-6 question-set favourite          | No control in the Question Bank                                       |
| F-8 duplicated set                  | Could not be favourited / collected                                   |
| F-7 lecture navigation              | `fx-05` "open" linked to the lecture library                          |
| Cancel delete, folder remove + undo | Passed (no defect)                                                    |
| axe, ar / en × dark / light         | en + light failed: pre-existing contrast defect (A-11), outside FC-01 |

Confirmed defects: F-1, F-2, F-3, F-4, F-6, F-7, F-8. F-12 (invented course code) was confirmed by
code reading only: every seeded lecture has a code, so the fallback never rendered.

## Root causes

- The Favorites / Folders catalog was built once on the server from the seed fixtures, so it never
  saw the live Notes / Question Bank stores (F-1, F-2, F-8).
- Deleting an original never touched the shared collections store (F-3).
- Summaries kept deletions in component state only (F-4).
- The Question Bank had no favourite entry point (F-6).
- The catalog linked every lecture without a details page to the library (F-7) and invented a code
  from the course id when one was missing (F-12).

## Implementation

- `src/shared/collections/collections.ts`: `purgeItems` (removes favourites and folder memberships
  of deleted originals), `CollectionCourse` with a nullable code, `courseKey` / `courseLabel`.
- Delete paths purge collections: `notes-demo-store.fixture.ts`, `question-bank-demo-store.fixture.ts`
  and the new `summaries-demo-store.fixture.ts` (session-only, same pattern as the other stores).
- `_collections/catalog.ts` takes the current sources; `_collections/LiveCatalog.tsx` derives the
  catalog from the live stores with the existing `useSyncExternalStore` hooks (no new library) and
  wraps Favorites, My Folders and Folder Details. Server render and hydration use the seed.
- Question Bank cards: favourite star (`data-qb-favorite`) writing the shared collections store.
- Lectures without a details page: "Details unavailable" (aria-disabled, explained) instead of a
  misleading link; the Favorites details dialog explains it too.
- Item deletion has **no Undo** in any module (confirmed in code); Undo exists only for removing a
  favourite or a folder membership, and it already restores membership (covered by a test).

## Approved decisions for later batches (not implemented in FC-01)

- **F-5:** My Folders becomes the single source of truth for folder definitions and membership;
  Notes uses the shared folder model; Lectures / Personal / Exams preserved by seed or migration
  without duplicates. Verify the data model and membership semantics first (FC-02).
- **F-10:** `short` is the canonical internal summary type; legacy `brief` preference values are
  read and normalised (internal frontend decision, not an API contract).

## Verification

See the PR description for the exact gate and CI results.

## Known limitations

- A-11 (light-theme contrast on Favorites, English) is pre-existing and kept as an expected
  failure in the new spec; not fixed here.
- Q-6 (Windows-only path filter in a Presentation Coach unit test) is pre-existing; CI (Linux)
  is unaffected.
- Note edits outside the title (course, lecture link, body) are reflected because the catalog maps
  the live note; collection "saved" / "added" dates are unchanged by edits.
