# Batch 06 — AI Presentation Coach (frontend)

Status: **Merged** (PR #132 → `33ed19b`, 2026-12-12). Owner acceptance testing completed.
Computer Vision integration pending; not production-ready. Source of truth for design: Figma page PC-00…PC-10 (file
`Avyn9kL0drXepQyTXTLXXb`, node `3043:5389`).

## Delivered

- Route `/presentation-coach` (ar RTL / en LTR), nav item in the Sidebar and the Mobile
  More sheet (`presentationCoach`, shared `camera` icon, Figma node `3047:6`).
- Feature `src/features/presentation-coach`: Overview, Setup (+ calibration states), Live Workspace,
  End-session dialog, Report; hooks `useCameraSession`, `useSessionTimer`; model `coach.ts`.
- Dev fixture `/dev/fixtures/presentation-coach` (`page.fixture.tsx`, absent from production builds).

## Genuine local behaviour

- Camera starts only after the explicit Allow action; never on load.
- `getUserMedia({video, audio:false})`; device selection; preview is local and never uploaded or recorded.
- Tracks released on end, cancel, Back, `pagehide`, unmount and leave guard. Track `ended` → disconnected state.
- Timer derives from `performance.now()` (not tick counting); pause/resume exact.
- End always opens the confirmation dialog.

## CV boundary (not implemented, by design)

No MediaPipe/OpenCV, no detection, gaze, posture or gesture logic, no scores, thresholds or
calibration rules, no external API contract, no persistence. `PresentationDataSource` is an
internal frontend model only. Without the engine: calibration is "unavailable" (or a labelled
demonstration in the fixture), metrics are "unavailable" (never rendered as poor). Storage,
retention, ownership and processing location stay **undefined** until the integration contract is verified.
"Insufficient data" = measured elapsed < 1000 ms (technical condition, not a heuristic).

## Figma closure

Calibration progress → face check (`AFTER_DELAY` 1.2 s), Calibration ready → Start session → Live
Workspace, all 16 Report frames' Practice again → matching Setup frame, End-session buttons are
OPEN_OVERLAY only. Verified by reading the interactions back via the API, **not by playing the
prototype**.

## Verification (local, Node 24.22.3)

typecheck, eslint + depcruise, prettier --check: clean. Vitest: 102 files / 2497 tests passed
(27 are Presentation Coach). Playwright: 21 Batch 06 specs passed (fake camera device; WCAG 2.2 AA axe on
the four screens; 1440/768/390/320 × RTL/LTR × dark/light no horizontal overflow). Production
e2e: 48 passed (fixture route is 404; production page shows no sample data). Production `next build` ok.
Not verified: real hardware cameras, Firefox/WebKit, real screen readers, GitHub CI (see PR note).

## Product Polish backlog (additions)

- Dedicated live-session leave-guard copy (currently reuses the generic "unsaved changes" guard).
- Report desktop whitespace balance.
- 320 px MobTopBar wordmark clipping.
- Detector chip wrap order in RTL.
- LTR chrome frames in Figma.
- Light-mode Figma variable limitation.
- Figma `AFTER_DELAY` auto-transition: play-test in prototype mode.
- Camera-disconnect copy and hardware (USB unplug) test on real devices.
