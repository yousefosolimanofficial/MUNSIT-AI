# Integrated Demo Readiness and Full Application QA

Status: IN REVIEW (Draft PR). Tested commit: main `c8cc0fc` (PP-01 merged) plus this branch's
single accessibility fix. Local development demo only: no backend, no authentication
(`AUTHENTICATION_AVAILABLE=false`, ADR-006), no Computer Vision integration.

## What is real, what is fixture, what is unavailable

| Category                  | Where                                                                                                                                                                                                                                           |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Genuine browser behaviour | Navigation, forms, validation, dialogs, sheets, menus, theme, locale, RTL/LTR, local recording (browser MediaRecorder), local camera preview, session-stored demo state (notes, folders, favorites, quiz attempts, flashcard ratings, settings) |
| Development fixtures      | `/dev/fixtures/*` routes with the "Development preview only" banner; sample data only; 404 in production builds                                                                                                                                 |
| Synthetic test devices    | Recordings use Chromium's fake camera and microphone; no real footage                                                                                                                                                                           |
| Unavailable integrations  | Backend data (product routes show honest unavailable states), authentication, AI generation (honest unavailable outcome), Computer Vision analysis (sample-data report, labelled)                                                               |

## Coverage

54 routes (26 product, 22 development fixtures, 5 auth previews, 1 component gallery) × ar/en ×
Light/Dark: HTTP status, `data-theme`, `dir`, horizontal overflow, axe WCAG 2.2 AA, console errors,
failed requests, full-page screenshot. System theme follows the OS (Light and Dark). Overflow at
1440 / 768 / 390 / 320. Recorded interaction tour: 14 modules, 290 guarded steps.

## Results

- Quality gates on `c8cc0fc`: typecheck, lint (dependency-cruiser clean), format, unit
  2532/2532.
- Full e2e on `c8cc0fc` (Chromium + Firefox + WebKit): 1935 passed, 1 skipped (W-1 WebKit fixme,
  accepted under R-3).
- Final regression on `82ddc47` (this branch): gates pass (unit 2532/2532); full e2e 1935
  passed, 1 skipped (W-1), 1 failed (DQ-3, intermittent; passes on rerun).
- Production isolation on `82ddc47`: product routes 200; every `/dev/*` route 404.
- Recorded tour: 290/290 steps passed; 0 console errors, 0 page errors, 0 failed requests.
- Route audit: the only axe violation was DQ-1 (fixed, then 0); the only overflow was DQ-2; the
  only console error is the expected 404 response on the not-found page.

## Issues

| ID   | Finding                                                                                                                                                                                                            | Severity  | Status                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ----------------------------------------------------------------------------------------------- |
| DQ-1 | Live Recording microphone selector: accessible name omitted the visible status line (axe `label-content-name-mismatch`, WCAG 2.5.3, English). Pre-existing since Batch 03.                                         | P1 (a11y) | **Fixed**: visually hidden purpose prefix + visible text as the name; e2e regression test added |
| DQ-3 | Intermittent React hydration warning on `/en/dev/components` in the "reduced motion: opacity only" e2e test, only under heavy parallel load (seen twice; 6/6 passes on targeted reruns). Development gallery only. | P3        | Open (intermittent; not product-facing)                                                         |
| DQ-2 | `/dev/fixtures/navigation-guard` overflows 8 px at 320 px. Test-harness fixture only, not a product screen.                                                                                                        | P3        | Open (non-blocking)                                                                             |

## Visual observations (for owner review; not implemented — visual design freeze)

- VO-1 Light theme: in full-page captures the sidebar surface ends at the viewport height while
  the page continues.
- VO-2 English locale shows Arabic sample content and stored folder names (data, not copy).
- VO-3 Recordings use the current motion only; no transitions were added (PP-04 scope).
