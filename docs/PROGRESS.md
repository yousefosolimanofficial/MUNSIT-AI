# MUNSIT AI — Development Progress

Single resume point. A new session starts by reading this file, the latest phase report, and
[docs/references/MUNSIT_AI_Development_Roadmap_v1.0.md](references/MUNSIT_AI_Development_Roadmap_v1.0.md).

- **Theme system (ADR-007): CLOSED — IMPLEMENTED** (PR #124, merged 2026-12-10 as `02d008c`).
  Light, Dark and System (default) on the App Shell, shared components, Dashboard and Lecture
  Library. Light palette owner-approved after visual review (design-values §21). Landing and
  Authentication stay Dark-only. PR #123 (Local Upload) stays separate and unmerged.
- **Batch 06 — AI Presentation Coach (`/presentation-coach`): CLOSED — FRONTEND MERGED**
  (PR #132, squash-merged 2026-12-12 as `33ed19b` from the owner-approved head `6fdda08`;
  post-merge CI on `main`: run 48953487834, `check` + `e2e` success). Owner acceptance testing: **COMPLETED**.
  UI-complete with genuine local camera (permission, device choice, preview, timed session,
  pause/resume, end confirmation, report, Practice again). **Computer Vision integration: PENDING**
  (engine developed separately; no agreed contract). No scoring, no storage, no network: a real
  session shows every indicator as unavailable. Sample data exists only in the dev fixture route.
  **Not production-ready.** Report:
  [phases/batch-06-presentation-coach.md](phases/batch-06-presentation-coach.md). Product Polish
  and Functional Consistency have not started.
- **Functional Consistency — FC-01 Shared Collections & Data Consistency: CLOSED** (owner
  acceptance testing completed). PR #134 squash-merged as `75a1a0c` from the approved head
  `f1f2ad5` (PR CI run 48965134021: check + e2e success). Fixed F-1, F-2, F-3, F-4, F-6, F-7, F-8
  and F-12 in the development demo. Report:
  [phases/fc-01-collections-consistency.md](phases/fc-01-collections-consistency.md). Backlog:
  [MASTER_BACKLOG.md](MASTER_BACKLOG.md).
- **Functional Consistency — FC-02 Unified Folders & Learning Preferences: CLOSED** — PR #135
  squash-merged as `180712b` at approved head `e97ba8b` (owner acceptance completed); main CI run
  49003377534 check + e2e green. The one skipped e2e test is the accepted W-1 WebKit fixme (R-3).
  **Functional Consistency is complete within its approved development-demo scope**; remaining
  items (F-13 and others) stay open in the backlog. Fixes F-5 (My
  Folders is the single folder source for Notes; idempotent migration `notes-folders-v1`), F-9,
  F-10 (`short` canonical, legacy `brief` read as `short`), F-11, A-11 and Q-6; F-16 regression
  tests. Development demo only. Report:
  [phases/fc-02-unified-folders-preferences.md](phases/fc-02-unified-folders-preferences.md).
- **Product Polish — PP-01 Shared Components & Design System: CLOSED** — PR #136 squash-merged as
  `c8cc0fc` at approved head `7ce9ca1`; main CI run 49011500149 check + e2e green. Report:
  [phases/pp-01-shared-components.md](phases/pp-01-shared-components.md).
- **Roadmap change (owner, 2026-12-12):** standalone Product Polish batches PP-02…PP-04 are not
  started. A complete, tested and recorded local application comes first; subjective visual work
  waits for owner-provided references.
- **Integrated Demo Readiness and Full Application QA: IN REVIEW — DRAFT PR, NOT MERGED**
  (branch `fix/demo-readiness-qa`, from `c8cc0fc`). Fixes DQ-1 (WCAG 2.5.3). Report:
  [phases/demo-readiness-qa.md](phases/demo-readiness-qa.md).
- **Next: Frontend Completion mode** (owner direction 2026-12-10): page inventory prepared for owner
  review; no new pages before it is reviewed. Visual refinements, animations, micro-interactions
  and performance go to a later Product Polish phase.
- **Phase 21 — Authentication integration: IN PROGRESS — DEVELOPMENT ONLY** (owner decision
  2026-11-30; ADR-005 approved for development only, 2026-12-01).
  - **Merged:**
    - PR #91, API client (`a3b0f39`): Auth v1, source-verified against backend `abb0713`, not live-verified.
    - PR #92, BFF and encrypted sessions (`68ef02c`).
    - PR #93, Login and Register wiring (`aaf710d`).
    - PR #95, development-only route protection in the proxy (`e14b9ee`, from the verified head
      `3cf6e43`). Fails closed when the BFF is enabled but misconfigured; dotted route parameters
      stay guarded. `ADMIN_ONLY_ROUTES` is empty (owner decision pending).
    - PR #97, development-only Sign out from the User menu (`3e016fd`), with a D-02 amendment in
      ADR-005. It leaves the page only after the BFF confirms the cookie was cleared; otherwise it
      shows the approved Error toast.
    - PR #98, User menu account header (`6e10703`, from the verified head `2e316ae`): name,
      initials avatar and role, read from `/me` through `GET /api/auth/session`. The header is
      display only, and an unknown role is hidden.
    - PR #100, email verification contract (`bc6b489`): owner decisions EV-1 to EV-16
      ([phases/phase-21-verify-email-contract.md](phases/phase-21-verify-email-contract.md)).
    - PR #101, Increment A0 (`6fc31ea`, from the verified head `8dfa4fe`): verification-context
      cookie (its own key, 24 h maximum, no sliding expiry) and `maskEmail()`. Server-only, and not
      called yet.
    - PR #108, Increment A1 (`cb11582`, from the approved head `1b4c5f5`): Register → Verify Email
      → Login through the development BFF. Status: **FRONTEND/BFF IMPLEMENTED — MOCK-TESTED** (not
      live-tested, not production).
    - PR #109, Increment A3 (`6e79dc5`, from the owner-approved head `bbd3e4e`): OTP password
      recovery through the development BFF. Status: **FRONTEND/BFF IMPLEMENTED — MOCK-TESTED** (not
      live-tested, not production-ready). Backend enumeration risk B-9 stays open.
    - PR #110, Increment A4 (`6fbee7a`, from the owner-approved head `f759bfb`): session cache,
      outage and refresh hardening, the bfcache safeguard and the built-app BFF suite. Status:
      **FRONTEND IMPLEMENTED — MOCK-TESTED** (not live-tested, not production-ready). B-3 and B-4
      stay open.
    - PR #111, Increment A5 (`2b8ffa6`, from the owner-approved head `af912c1`): full mocked
      Authentication journeys on the built app (tests only). Status: **IMPLEMENTED — MOCK-TESTED**.
  - **Status (owner, 2026-12-06):** A1, A3, A4 and A5 COMPLETE (mock-tested). A2 (Resend
    Verification) BLOCKED. Live integration BLOCKED. Production readiness BLOCKED. Authentication
    is **FRONTEND-COMPLETE within the confirmed contract, NOT production-ready**. Phase 21 stays
    IN PROGRESS (not closed). Open: B-3, B-4, B-9, A2, the planned OTP codes, an HTTPS backend,
    Swagger, test accounts and test OTP access, and real Safari/WebKit HTTPS validation. No new
    Authentication PR without a confirmed requirement or a real defect.
  - **Post-merge CI:** `check` and `e2e` passed on each merge (runs 46532665935, 46540888619,
    46622268567, 46764933219, 47208848109, 47231980855, 47259778499, 47267312283, 47570025881,
    47588584817, 47599654724 and 47603662422).
  - **Production stays blocked:** `AUTHENTICATION_AVAILABLE = false` and the BFF is disabled.
    Blockers: [ADR-005](decisions/ADR-005-auth-bff-sessions.md);
    backend list: [BACKEND-HANDOFF.md](api/backend/v1-auth-2026-11-30/BACKEND-HANDOFF.md).
- **Phase 08** — Authentication UI — **UI IMPLEMENTATION COMPLETE — PRODUCTION RELEASE
  BLOCKED** (owner sign-off 2026-11-28; "UI-complete, not functional"; plan approved 2026-11-23,
  decisions D-08-1 to D-08-10). **Increment 1 (Foundation): COMPLETE** (PR #75), under its approved
  contract ([phases/phase-08-increment-1-contract.md](phases/phase-08-increment-1-contract.md)).
  All Increment 1 scope is implemented on PR #75 and **owner-approved** (2026-11-23, contract
  §16.5). `PasswordRule` was offered to Eng. Mariam; she did not confirm, so it was built
  internally (I1-3 fallback; no starter package was issued). Plan and Figma audit:
  [phases/phase-08-plan.md](phases/phase-08-plan.md).
  **Increment 2 (Login UI): COMPLETE** (PR #78, merged as `d3e7c76` from the reviewed head
  `9d96421`; post-merge CI run 45484982422 `check` and `e2e` green). "UI-complete, not
  functional": `/login` always ends with "unavailable". Owner visual approval of all 12 Figma
  comparisons on 2026-11-24
  ([phases/phase-08-increment-2-contract.md](phases/phase-08-increment-2-contract.md) §10).
  **Increment 3 (Register): COMPLETE** (PR #82, merged as `9c803de` from the approved head
  `0b8ec4f`; post-merge CI run 45998782917 `check` and `e2e` green). Contract PR #80, shared
  states PR #81 (`c5a0290`). "UI-complete, not functional": `/register` always ends with
  "unavailable". Owner visual approval of all 33 Figma states on 2026-11-27
  ([phases/phase-08-increment-3-contract.md](phases/phase-08-increment-3-contract.md) §10); R-6
  stays provisional.
  **Increment 4 (Forgot and Reset Password): COMPLETE** (PR #86, merged as `3ea0122` from the
  approved head `f9f25fb`; post-merge CI run 46168746602 `check` and `e2e` green). Eng. Mariam's Recovery delivery v1,
  integrated by Yousef. "UI-complete, not functional": both forms always end with "unavailable".
  Owner visual approval on 2026-11-28
  ([phases/phase-08-increment-4-closure.md](phases/phase-08-increment-4-closure.md) §3).
  **Increment 5 (Verification): COMPLETE** (PR #89, merged as `a228acf` from the approved head
  `6380c51`; post-merge CI run 46183222153 `check` and `e2e` green; plan PR #88, `46257fa`).
  Closure report: [phases/phase-08-closure-report.md](phases/phase-08-closure-report.md).
  Production is unchanged (`AUTHENTICATION_AVAILABLE = false`).
- **DevOps handoff v1** (owner request 2026-11-23): initial testing package, not a release —
  [devops/HANDOFF.md](devops/HANDOFF.md), with `Dockerfile`, `.dockerignore` and `compose.yaml`.
  Any change to dependencies, versions, ports, variables or runtime configuration gets a new row
  in its change log (§9), and DevOps is notified.
- **Phase 07:** Landing Page — **CLOSED — IMPLEMENTATION COMPLETE — PRODUCTION RELEASE BLOCKED** (Product Owner approval
  2026-11-23; P07-D26). The application is **not** production-ready; release-readiness
  obligations stay open and NOT VERIFIED where untested. Closure report:
  [phases/phase-07-closure-report.md](phases/phase-07-closure-report.md).
  - **Increment 0 (planning): COMPLETE** (PR #49). Owner decisions P07-D1 to P07-D13 are
    recorded (2026-11-19).
    - Plan: [phases/phase-07-plan.md](phases/phase-07-plan.md).
    - Figma audit: [design-values.md §16](design-values.md).
    - Copy approval package: [phases/phase-07-landing-copy.md](phases/phase-07-landing-copy.md).
    - Hero video brief: [phases/phase-07-hero-video-brief.md](phases/phase-07-hero-video-brief.md).
  - **Approved:** D-P07-HERO-01, a product-focused Hero video.
  - **Pending:**
    - English copy (P07-D1, PENDING FINAL APPROVAL);
    - the Hero video asset;
    - approved commercial pricing content (P07-D4: placeholder pricing is development only and
      never shown to real visitors);
    - real legal pages (P07-D2).

    These are all public-launch blockers.

  - **Increment 1 (Landing foundation): COMPLETE** (PR #50, `60044cc`; approved and merged
    2026-11-19; post-merge CI green).
    - **Built:** header (Desktop, Tablet, Mobile), menu (shared `Sheet`), footer (legal items as
      non-interactive text), section boundaries in the approved order, metadata and Open Graph
      infrastructure (no image), static generation, Landing typography tokens, and the `landing`
      messages (Arabic verbatim; English PROPOSED and gated out of production).
    - **Navigation weight:** measured, 400 (design-values §16.5).
    - **Mariam:** card specifications **APPROVED** (2026-11-19) in
      [phases/phase-07-mariam-contract.md](phases/phase-07-mariam-contract.md). Starter
      `munsit-starter-01453f4.zip` is **SENT / AWAITING IMPLEMENTATION** (send confirmed by the
      owner on 2026-11-19, exact send time not recorded; plan §8c; delivery log v7).
  - **Increment 2 (Hero): COMPLETE** (PR #52, approved 2026-11-19). The contract is **APPROVED**
    ([phases/phase-07-hero-contract.md](phases/phase-07-hero-contract.md)), with P07-D14 to
    P07-D16: near-black temporary background, the 40 px Pause/Play control, the two-bar pause icon.
  - **Increment 3 (Showcase and Use Cases): COMPLETE** (PR #53, approved 2026-11-19). Static
    illustration and Figma copy only; four Figma images exported to WebP (design-values
    §16.4); outcome in plan §8d; differences in design-values §16.6.
  - **P07-D17 (APPROVED):** the Showcase recording waveform and indicator stay static (not an
    active recorder). A Landing Visual Refinement increment (ambient glows, gradients,
    transitions, scroll reveals, hover, Hero video integration, nav centring check) was approved
    as planning, then started on 2026-11-20.
  - **Visual Refinement and Hero media: COMPLETE** (PR #55, merged as `0826ab1`; owner accepted
    2026-11-20). The Hero video is a **provisional development asset**; production approval is
    DENIED (gate closed) until a product-accurate replacement and a portrait master exist.
    Report: [phases/phase-07-hero-media.md](phases/phase-07-hero-media.md).
  - **Showcase design revision (P07-D22): COMPLETE** (PR #61, merged as `715a4a7`; owner approved
    2026-11-21 after the combined visual review). The native Mobile live-transcription card replaces
    the Desktop and Tablet screenshot: Desktop 760 wide, 48 below the stage top; Tablet 520; Mobile
    pixel-identical; section heights and positions unchanged. It includes the Showcase → Features
    glow falloff and the Hero letterbox fix. Values: design-values §16.8.
  - **Compact Landing navbar (P07-D23): COMPLETE** (PR #64, merged as `f215a91`; owner approved
    2026-11-21; post-merge CI green). Details:
    [phases/phase-07-navbar-refinement.md](phases/phase-07-navbar-refinement.md).
  - **Increment 4 (Features and How It Works): COMPLETE** (PR #56, merged as `b364cd5`; owner
    approved 2026-11-20; post-merge CI green). Original implementation by **Mariam** (delivery
    v1, **ACCEPTED / INTEGRATED**, byte-identical); integration by Yousef (Figma visuals, page
    wiring, E2E). Typography differences accepted as known, non-blocking (plan §8f; ClickUp
    "Phase 07 — Investigate Arabic Typography and Font Fallback", fix not approved).
  - **Increment 5 (FAQ, Pricing, Final CTA): COMPLETE** (PR #58, merged as `5b17b27`; owner
    approved 2026-11-20; post-merge CI green). Decisions P07-D18 (FAQ accordion), P07-D19
    (Pricing development only; production gate unchanged), P07-D20 (Figma plan labels accepted
    for the development preview; commercial review before public pricing). Outcome: plan §8g;
    Figma values: design-values §16.7.
  - **Full Landing and Hero video review: PREPARED FOR OWNER REVIEW** (2026-11-20):
    [phases/phase-07-landing-review.md](phases/phase-07-landing-review.md). It covers local review
    access, the production gates, the Hero video assessment, production video requirements, the
    Visual Refinement and typography findings, and the remaining blockers. The provisional video
    is not production-approved.
  - **Static Figma Hero image (P07-D21): IMPLEMENTATION COMPLETE** (PR #60, merged as `c712bd7`;
    owner approved for merge 2026-11-20; post-merge CI green). The original Figma image replaces the
    Hero video, and the video plan is superseded. **Production activation is NOT approved**: the gate
    stays closed (`provisional: true`) until owner visual approval. Contrast
    corrections: Tablet and Mobile description, and the heading, meet WCAG at every pixel. Image softness
    (666 × 412 source) remains a known limitation:
    [phases/phase-07-static-hero.md](phases/phase-07-static-hero.md).
  - **Increment 6 (Verification and closure): COMPLETE** (technical QA plan approved by the owner
    2026-11-21: [phases/phase-07-increment-6-plan.md](phases/phase-07-increment-6-plan.md)). Evidence:
    [phases/phase-07-qa-report.md](phases/phase-07-qa-report.md). Release readiness stays separate.
    - **P07-D24 merged** (PR #66, `66df53c`, 2026-11-22): primary label "ابدأ الآن"; the
      Authentication gate hides every Landing authentication entry point and the Final CTA in
      production; development keeps them.
    - **P07-D25 merged** (PR #68, `620e26f`, 2026-11-22): the Auth placeholder routes return 404
      in production until Authentication is available; every Phase 04 placeholder is `noindex`.
    - **Production smoke suite** (owner-approved 2026-11-22): `corepack pnpm test:e2e:prod`. It
      runs in the CI `e2e` job (QA report A7). **`e2e` is a required check** since 2026-11-22
      (owner-approved; the `main-protection` ruleset requires `check` and `e2e`).
    - **Visual regression baselines approved** by the product owner on 2026-11-22 as references
      for the current approved development and production configurations (QA report A1). This
      does not authorize production activation of gated features.
  - **ClickUp:** set up 2026-11-19 (docs/project-management/clickup-workflow.md).
  - **Release readiness (open; closure report §11):**
    Hero image, English copy, pricing, legal pages, Open Graph image, Authentication, hands-on
    keyboard, real Firefox and Safari, devices and screen readers (NOT VERIFIED), and O-1. Favicon
    resolved (F-1, PR #70, `76954ed`).
  - **Maintenance (recommended, not done):** add `.playwright-mcp/` (local output of the
    Playwright MCP browser tool: page snapshots and console logs) to `.gitignore` in a
    separate change; untracked, it fails `prettier --check` and lint.
- **Phase 06:** Shared states & overlay/guard infrastructure — **CLOSED — Development Complete,
  Production QA Outstanding.**
  - **Closure:** approved by the product owner on 2026-11-19; final code `main` `6cda86c` (PR #47);
    post-merge CI green. Report:
    [phases/phase-06-closure-report.md](phases/phase-06-closure-report.md).
  - **Not production-ready:**
    - R-2 and R-3 stay OPEN; G-1 stays RISK ACCEPTED (conditional); W-1 is accepted under R-3;
      OV-1 is RESOLVED;
    - the production release gates are listed in the closure report §16.
  - **Plan:** [phases/phase-06-plan.md](phases/phase-06-plan.md), approved and merged through
    PR #37 (`70c821d`); Figma values in [design-values.md §15](design-values.md); D-U1 to D-U10
    approved.
  - **Increment 1 (guard slice): COMPLETE** (PR #38, 2026-11-18). **G-1** is RISK ACCEPTED —
    BROWSER LIMITATION (see Risks). It contains:
    - the danger Button (D-U2) and `ConfirmGuardDialog` (D-U1);
    - the navigation guard (D-U7): Navigation API in Chromium, sentinel fallback elsewhere,
      navigation-specific authorization after Leave, and a lint-enforced guarded router;
    - guard copy in Arabic (Figma) and English (D-U10, approved 2026-11-18).

    The dev-only `/dev/guard` route is removed before the Phase 06 closure. Browser limitations
    (R-3) and the fallback limitations are recorded in the plan §7.2.

  - **Increment 2 (loading and error states): COMPLETE** (PR #41, `f44dcda`):
    - `Skeleton`, `SkeletonText` and `SkeletonRegion`;
    - `ErrorCard` (`card` / `section`);
    - `SectionBoundary` (`catchError` + `status`, with focus restored after retry).

    Module guide: [shared-patterns.md](shared-patterns.md).

  - **Increment 4 (toast): COMPLETE** (PR #42, `83fce04`, 2026-11-18): `ToastProvider` and
    `useToast` (D-U6), with the approved close copy "إغلاق" / "Close". Merged on CI `check` and
    `e2e` green; 1133/1133 unit, 763/763 E2E.
  - **Stabilisation (2026-11-18):**
    - PR #44: retry focus survives a slow refresh, and the retry E2E waits on the real refresh;
    - PR #45: dialog stale-`close` race fixed, and the guard Back contract follows the spec with
      the explicit G-1 reproduction;
    - PR #46: a CI `e2e` job (full suite; flaky tests fail) and Linux visual baselines. It is not
      yet a **required** check: that is a ruleset setting.
  - **Increment 5 (final integration and closure readiness): COMPLETE** (PR #47, `6cda86c`):
    - Notifications / User Menu frame check (D-U8): User Menu desktop and tablet match; the other
      differences follow D-02 and D-PM5; OV-1 (mobile tops 74 / 72) is APPROVED as implemented;
    - `/dev/guard` removed (the guard E2E now runs on a dev-only fixture that is not built in
      production);
    - cross-browser guard spec (Chromium, Firefox, WebKit): W-1 found in WebKit, ACCEPTED AS A
      DEVELOPMENT-STAGE LIMITATION under R-3 (not production Safari approval);
    - `shared-patterns.md` completed;
    - [phases/phase-06-closure-report.md](phases/phase-06-closure-report.md) (CLOSED,
      2026-11-19).
  - **Mariam `EmptyState`: ACCEPTED / INTEGRATED.** Delivered on 2026-11-18 and integrated on
    2026-11-18 through PR #39 (rebase merge): her delivery commit `b7cf1d9` (two files, verbatim,
    no source changes), then the gallery, E2E and records in `abe2952`. `pnpm check` 1049/1049;
    E2E 653/653; CI green on `main`. The starter's send date was not recorded separately.
    Assignment: [phases/phase-06-empty-state-starter.md](phases/phase-06-empty-state-starter.md).
- **Phase 04:** Routing & navigation registry — **Done / CLOSED** (2026-11-16).
  Implementation PR #27 squash-merged into `main` as `9888e08`; post-merge CI green. Report:
  [phases/phase-04-closure-report.md](phases/phase-04-closure-report.md) (CLOSED). Plan:
  [phases/phase-04-plan.md](phases/phase-04-plan.md); folder routes:
  [decisions/ADR-003-phase-04-folder-focus-routes.md](decisions/ADR-003-phase-04-folder-focus-routes.md)
  (Approved).
  - **Evidence:** `pnpm check` with 907/907 unit tests; E2E 382/382; production route checks 71/71
    (probe absent in production); CI green on the PR head and on `main`.
  - **Delivered:**
    - typed next-intl `pathnames` (Arabic unprefixed, English `/en`);
    - 30 placeholder routes in four route groups;
    - localized 404 and error handling;
    - the navigation registry (destinations, mobile bar and More, More-sheet extras, Settings nav);
    - the active-destination resolver and hook;
    - all copy approved (2026-11-16).
  - **Open risk R-2:** the blank no-JavaScript 404. Development-only acceptance; Phase 22 gate. See
    Risks.
  - **Deferred:** Tutor route (D-08); Quiz Results, Answer Review and quiz mode in the URL (D-09);
    reset-password link format (D-02); plan upgrade (D-18); Settings "إدارة الحساب" target.
- **Phase 05:** Shared App Shell — **Done / CLOSED** (2026-11-17; closure approved by the product
  owner, closure PR #36). Implementation was authorized by the user on 2026-11-16. Plan, O-8 contract and ADR-004 approved and merged through PR #29 (`d226a84`):
  [phases/phase-05-plan.md](phases/phase-05-plan.md),
  [phases/phase-05-navigation-icon-button-contract.md](phases/phase-05-navigation-icon-button-contract.md),
  [decisions/ADR-004-shell-breakpoints.md](decisions/ADR-004-shell-breakpoints.md).
  - **O-8 Navigation Icon Button: delivered.** PR #30 squash-merged as `0404c6e`; CI green on
    the PR head and on `main`.
  - **Shell increment 1: delivered.** PR #31 squash-merged as `330348e`. It covers:
    - the `rail` breakpoint and `viewportFit`;
    - `AppShell` and `SkipLink`;
    - the Desktop Sidebar, Sidebar Item and Upgrade Card;
    - the Tablet Rail and drawer.
  - **Shell increment 2: delivered.** PR #32 squash-merged as `9abe1c0`. It covers the Top Bar
    controls (search, notifications, appearance, language, user menu), the Desktop/Tablet Top Bar
    and the Mobile Top Bar. Review fixes: theme-trigger arrow keys and a query-preserving
    language switch.
  - **Mobile More sheet with language access (D-S10): delivered.** PR #33 squash-merged as
    `d57a809`.
  - **Mobile navigation integration: delivered.** PR #35 rebase-merged on 2026-11-17: Mariam's
    delivery `d364d58`, then `BottomNav` integration `6c47e35`; CI green on the PR head and on
    `main`. It covers:
    - `BottomNav` wired to the More sheet;
    - mobile bottom padding and scroll padding;
    - D-S13 (320 px fit) and D-S14 (dev indicator), both approved 2026-11-17;
    - removal of the Phase 04 probe;
    - the full ADR-004 matrix.
  - **Mariam `MobileNavItem`: ACCEPTED / INTEGRATED** (delivered and integrated 2026-11-17, PR
    #35). Integrated without source changes: both files are byte-identical to her delivery, in
    commit `d364d58`. Mariam wrote the code; Yousef, the integrator, is the Git author. Assignment:
    [phases/phase-05-mobile-nav-item-starter.md](phases/phase-05-mobile-nav-item-starter.md).
  - **Evidence on `main` `6c47e35`:** `pnpm check` with 1020/1020 unit tests; E2E 637/637,
    including the ADR-004 matrix; post-merge CI green. Chromium only.
  - **Closure report:** [phases/phase-05-closure-report.md](phases/phase-05-closure-report.md)
    (CLOSED). All eight Roadmap acceptance criteria pass.
  - **Pre-production QA requirements (not passed, carried forward):** real-device verification,
    screen-reader testing (VoiceOver, TalkBack, NVDA) and mobile performance of the blur 16 bars.
  - Risk **R-2** stays OPEN (Phase 22 gate). Cross-browser verification is tracked separately
    as **R-3** (pre-production QA).
- **Phase 03:** **CLOSED** — closure PR #24 merged (`4a2f3f4`). Report:
  [phases/phase-03-closure-report.md](phases/phase-03-closure-report.md): 14 PASS, 2 DEFERRED —
  APPROVED, 0 BLOCKED. Final Phase 03 code commit: `fff239e`.
- **Between Phase 03 and Phase 04 (2026-11-16):**
  - Motion & Interaction Audit of the nine Phase 03 components: **completed**. Finding M-1 (Tabs
    hover not limited to fine pointers) fixed in PR #25 (`cf96d97`). M-2 to M-6 are design-spec
    gaps (close-button and menu pressed states, Input hover, Button loading), not defects.
  - Phase 04 plan approved (D-R1 to D-R12) and merged through PR #26 (`de697cf`), including
    ADR-003.
- **Phase 03 deliveries (all merged through PRs, rebase, CI green):**
  - Button V1: #8 (Mariam delivery)
  - Input V1: #11 (Mariam delivery)
  - StatusBadge V1: #14
  - Tabs V1: #16
  - Dialog V1: #17
  - Sheet V1: #18 (includes the Dialog keyboard-scroll fix)
  - Popover/Menu V1: #20
  - Avatar V1: #21 (`27873c6`)
  - Card V1: #22 (`cc56b26`)
  - Final gallery integration and browser QA, plus the approved Tabs compact responsive fix:
    #23 (`a7adcc3`, `fff239e`)
- **Phase 03 evidence:**
  - `pnpm check`: pass, 697/697 unit tests.
  - Full E2E: 241/241, before the Tabs fix.
  - Targeted gallery spec: 36/36 after the fix, including 6 new responsive regression tests.
  - CI `check`: green on every PR.
  - Chromium only; cross-browser E2E is in Phase 22.
- **Ownership change (user, 2026-11-16):** Yousef and Claude finished Phase 03. Mariam joins
  from Phase 04.
- **Latest report:** [phases/phase-05-closure-report.md](phases/phase-05-closure-report.md) (CLOSED; Phase 04: [phases/phase-04-closure-report.md](phases/phase-04-closure-report.md); Phase 03: [phases/phase-03-closure-report.md](phases/phase-03-closure-report.md); Phase 02: [phases/phase-02-report.md](phases/phase-02-report.md); Phase 01: [phases/phase-01-report.md](phases/phase-01-report.md))
- **Stack decision:** [decisions/ADR-001-frontend-stack.md](decisions/ADR-001-frontend-stack.md) (Approved by the user, 2026-11-12)
- **Phase 01 commit:** `acf48c9` `chore: initialize project (Phase 01)` on `main`.
- **Phase 02 commit:** `79685af` `docs(phase-02): design values, progress and phase report` on
  `main` (last of 7 Phase 02 commits, `c7455f2`..`79685af`; CI `check` green on PR #2 and on `main`).
- **Repository:** https://github.com/yousefosolimanofficial/MUNSIT-AI (public, default branch
  `main`). GitHub's auto-generated initial commit was merged without force-push. Collaboration
  setup: README §15 workflow, PR template, `CLAUDE.md`.

## Team and module assignments

| Developer | Role                                                         | Assigned modules                                                                                                                                      |
| --------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Yousef    | Frontend Lead — architecture, shared foundation, integration | Shared foundation (by role); modules not assigned yet                                                                                                 |
| Mariam    | Frontend Developer — assigned feature modules                | Feature modules: not assigned yet. Delegated shared components, both integrated: Phase 05 `MobileNavItem` (PR #35) and Phase 06 `EmptyState` (PR #39) |

**Phase 03 assignment (agreed by the user, 2026-11-13).** Yousef: component requirements and
architecture review, contracts, integration, quality assurance, GitHub management. Mariam:
shared components **Button** (first delivery), **Input**, **Card**, **Badge**, and other shared
components in later deliveries as assigned. `src/shared` stays Yousef-owned; Mariam is
delegated only the files named in each component contract (e.g. `src/shared/ui/Button.tsx` and
its test). **Feature-module ownership is unchanged** — modules remain unassigned until the user
decides. Details: [phases/phase-03-plan.md](phases/phase-03-plan.md) §3.

Yousef is the sole GitHub integrator and publisher. Mariam is not a repository collaborator; she
works offline and delivers packages per [TEAM_COLLABORATION.md](TEAM_COLLABORATION.md).

## Phase status

| #   | Phase                               | Status                                                 |
| --- | ----------------------------------- | ------------------------------------------------------ |
| 01  | Project initialization & tooling    | Done                                                   |
| 02  | Design System implementation        | Done                                                   |
| 03  | Core UI primitives                  | Done                                                   |
| 04  | Routing & navigation registry       | Done                                                   |
| 05  | Shared App Shell                    | Done                                                   |
| 06  | Shared states & overlay/guard infra | Done (CLOSED 2026-11-19; production QA outstanding)    |
| 07  | Landing Page                        | In progress (Increment 0 complete)                     |
| 08  | Authentication UI                   | UI complete; production release blocked (PR #89)       |
| 09  | Dashboard                           | In progress (D1–D3, D5, D6, M-01–M-03 merged; full QA) |
| 10  | Lecture Management                  | In progress (P10-1 Library UI merged, #122)            |
| 11  | Lecture Details                     | UI-complete, fixtures (merged #126, 36df9ab)           |
| 12  | Live Recording                      | UI-complete, fixtures (merged #128)                    |
| 13  | AI Virtual Tutor                    | UI-complete, fixtures (merged #128)                    |
| 14  | My Summaries                        | UI-complete, fixtures (merged #126, 36df9ab)           |
| 15  | AI Question Bank                    | UI-complete, fixtures (merged #127)                    |
| 16  | My Notes                            | UI-complete, fixtures (merged #126, 36df9ab)           |
| 17  | AI Flashcards                       | UI-complete, fixtures (merged #127)                    |
| 18  | Favorites                           | UI-complete, fixtures (merged #130)                    |
| 19  | My Folders                          | UI-complete, fixtures (merged #130)                    |
| 20  | Profile & Settings                  | UI-complete, fixtures (merged #129)                    |
| 21  | API integration                     | In progress (dev only; A1+A3-A5 merged; A2 blocked)    |
| 22  | Testing & hardening                 | Not started                                            |
| 23  | Deployment preparation              | Not started                                            |

## Open blockers

None.

## Outstanding obligations (deferred Phase 03 primitives)

Approved deferral: [ADR-002](decisions/ADR-002-phase-03-scope-deferral.md),
[phase-03-plan.md](phases/phase-03-plan.md) §2.1. These are deferred, not cancelled, and not
implemented. Each is built from an approved contract in `src/shared/ui`, with unit,
accessibility and browser validation, **before the first consuming feature is considered
complete**. No local substitutes.

| #   | Component              | Trigger and notes                                                                     | Status                       |
| --- | ---------------------- | ------------------------------------------------------------------------------------- | ---------------------------- |
| O-1 | Textarea               | First consuming feature                                                               | Delivered (PP-01, `c8cc0fc`) |
| O-2 | Select                 | First consuming feature; Menu does not replace it                                     | Delivered (PP-01, `c8cc0fc`) |
| O-3 | Checkbox               | First consuming feature                                                               | Delivered (PP-01, `c8cc0fc`) |
| O-4 | Radio                  | First consuming feature; a Tabs filter group does not replace native Radio controls   | Delivered (PP-01, `c8cc0fc`) |
| O-5 | Switch                 | First consuming feature                                                               | Delivered (PP-01, `c8cc0fc`) |
| O-6 | Tooltip                | First consuming feature                                                               | Delivered (PP-01, `c8cc0fc`) |
| O-7 | Generic Badge          | First consuming feature; StatusBadge does not replace it                              | Delivered (PP-01, `c8cc0fc`) |
| O-8 | Navigation Icon Button | Delivered in Phase 05 (PR #30, `0404c6e`); this row was stale until Phase 07 planning | Delivered                    |

Each phase checks at planning time whether its screens consume one of these, and if so adds it to
that phase's scope.

## Risks and tracked issues

| ID  | Item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Status / action                                                                                                                                                                                                                                                                                        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R-1 | Builds depended on Google Fonts at build time (`next/font/google`); failures observed on a slow network.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | **Resolved 2026-11-13** — fonts self-hosted with `next/font/local` (`src/design-system/fonts/`, OFL); build, dev server and E2E verified with the network blocked.                                                                                                                                     |
| I-1 | Phase 01 placeholder `/` heading used `text-2xl font-bold`, a class that no longer exists.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | **Resolved** — Phase 04 replaced the Phase 01 page with the `(public)` placeholder (PR #27); the Landing page itself comes in Phase 07.                                                                                                                                                                |
| I-3 | Development-only React hydration mismatch warning during `pnpm test:e2e` on `/dev/tokens` (likely `tests/e2e/icons.spec.ts` styling cells before hydration). Tests pass.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | **Resolved** — PR #5 (`4990281`); GitHub issue #3 closed. E2E now fails on browser console errors.                                                                                                                                                                                                     |
| I-2 | `UI/Navigation` (Cairo) has style name "ExtraBold" but weight 400 in Figma.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | NOT VERIFIED — confirm in Figma before any use.                                                                                                                                                                                                                                                        |
| R-2 | **404 rendering (Phase 04, accepted temporarily 2026-11-16):** unknown or deferred URLs return HTTP 404, but the first HTML is Next.js 16.4.6's empty error document. The localized 404 appears only after hydration, so without JavaScript (or if JS fails, or for non-JS crawlers) the page is **blank**: no message, no link back, no descriptive title. Low SEO impact (404 + `noindex`); accessibility dead end without JS. Framework behaviour for `notFound()`, reproduced in a minimal Next app; alternatives: proxy rewrite to a static 404 (amends D-R8) or experimental `global-not-found`. Details: [phases/phase-04-closure-report.md](phases/phase-04-closure-report.md) §7.1. | **Open — accepted only as a development-stage limitation, not production behaviour.** Re-test at the next Next.js upgrade. **Must be resolved or explicitly re-accepted by the product owner before production launch, no later than Phase 22.**                                                       |
| R-3 | **Cross-browser coverage (Phase 05, 2026-11-17):** the full suite runs in Chromium only. Since Phase 06 Increment 5, a focused guard spec also runs in Playwright Firefox and WebKit: W-1 was found in WebKit, and the engine differences are in the closure report §10. This is automation, not real devices. Real Firefox, Safari (macOS and iOS) and Edge are unverified, although D-12 requires the latest two majors of each. This is separate from R-2, which concerns the no-JavaScript 404 document in every browser.                                                                                                                                                                | **Open — pre-production QA requirement.** Run the E2E suite and a manual pass in Firefox, WebKit and Edge before production launch (Phase 22 at the latest).                                                                                                                                           |
| G-1 | **Navigation guard, browser Back (found 2026-11-18):** a second browser Back with no user interaction in between (for example Esc, then Back, or Back twice) leaves a guarded page without confirmation. This is the HTML Standard's anti back-trapping rule (history-action activation; Esc is not activation), not an application bug. Findings, evidence and the binding Notes/Recording data-protection criteria: [phases/phase-06-g1-findings.md](phases/phase-06-g1-findings.md).                                                                                                                                                                                                      | **RISK ACCEPTED — BROWSER LIMITATION** (product owner, 2026-11-18, option A). Conditional: not approval of unrecoverable data loss; the limitation is not fixed. Notes and Recording are not production-ready until findings §6 is implemented and tested. The G-1 reproduction stays in E2E (PR #45). |
| W-1 | **Navigation guard, WebKit (Playwright build, found 2026-11-19 in Phase 06 Increment 5):** Leave after a cancelled browser Back (`navigation.traverseTo`) fires a native `beforeunload` prompt; accepting it reloads the guarded page instead of going back. Reproduced as a visible `fixme` in `navigation-guard.cross-browser.spec.ts`.                                                                                                                                                                                                                                                                                                                                                    | **Accepted as a development-stage limitation under R-3** (product owner). Safari production support is unapproved until real Safari and iOS verification and any required fix.                                                                                                                         |

## Environment notes

- Node.js v24.22.3, pnpm 12.18.0 (Corepack), Git 2.55.0.windows.3, Windows 11.
- `corepack enable` needs an elevated terminal on this machine; until then use `corepack pnpm …`.
- Network to the npm registry is slow (~30–90 KiB/s); a cold install took ~40 minutes.
- Original logo exports stay in the local `assets/` folder (repository root, git-ignored, never
  read by code or tests); committed byte-identical copies live in `public/brand/`.

## Phase 02 steps

Approved by the user 2026-11-13: CSS-first motion (no animation library), motion tokens
120/200/320/400ms + `cubic-bezier(0.4, 0, 0.2, 1)`, motion folded into Phases 02–20, white inset
highlight rejected (Electric Sky 8% instead). No new dependency without the user's approval.

Step 3 decisions (user, 2026-11-13): Landing / Auth / Foundation typography tokens are built in
their Roadmap phases (07 / 08 / first consuming screen), not now. Components must isolate
numerals and English runs inside Arabic text (direction isolation). See R-1, I-1, I-2.

| #   | Step                                                         | Status                         |
| --- | ------------------------------------------------------------ | ------------------------------ |
| 1   | Read-only Figma check (motion, Stat Card Intro, layout vars) | Done — `docs/design-values.md` |
| 2   | Design tokens + motion foundation                            | Done — accepted (2026-11-13)   |
| 3   | Typography (Cairo, Inter, Geist Mono; `Dashboard/*` scale)   | Done — accepted (2026-11-13)   |
| 4   | Official logo assets + `Logo` component                      | Done — accepted (2026-11-13)   |
| 5   | Icon component + mirror whitelist                            | Done — accepted (2026-11-13)   |
| 6   | i18n / RTL base (`next-intl` 4.15.1)                         | Done — accepted (2026-11-13)   |
| 7   | Final audit + phase report; G-1, G-2 implemented             | Done — approved (2026-11-13)   |

## Next action

**2026-12-11: Original Figma frontend roadmap UI-complete (within approved scope).** Batch 05
CLOSED: PR #130 squash-merged as `5029da4` (head `e742f41`); post-merge CI on `main` (run 48877071647) `check` + `e2e` success. Every Figma module screen (Batches 01–05, Phases 11–20) is implemented.

- **Production functionality:** routing, shell, navigation, themes, locales, the Landing and Auth
  UI, and honest unavailable states for every module that needs backend data. Production shows no
  sample data; `AUTHENTICATION_AVAILABLE=false` and ADR-006 stay in force.
- **Development demo functionality only:** module interactions on `/dev/fixtures/*` (404 in
  production), backed by fixture adapters and session/local storage. They are "UI-complete, not
  functional" until the Integration phase.
- Phases 21–23 (integration, hardening, deployment) and the open blockers below are unchanged.
  PR #123 stays separate and unmerged.

**High priority for the Product Polish phase (functional consistency; not implemented yet):**

1. Synchronize note creation and title changes with Favorites and Folders.
2. Unify Notes folder organization with My Folders.
3. Verify cross-module demo data consistency.

All existing Product Polish, Integration, Security and Quality backlog items are kept.

**2026-12-11: Batch 04 CLOSED** — PR #129 squash-merged as `a168b2d` (head `c57d960`); post-merge
CI on `main` (run 48863878915) `check` + `e2e` success. Phase 20: UI-complete with fixtures, not
functional.

**2026-12-11: Batch 05, Favorites (Phase 18) + My Folders (Phase 19)** (branch
`phase/18-19-favorites-folders`, one Draft PR; not merged without owner approval). Final batch of
the existing Figma roadmap. "UI-complete, not functional".

- **Production:** `/favorites`, `/folders`, `/folders/[folderId]` render honest unavailable states;
  no sample data, create disabled.
- **Dev fixtures (404 in production, banner):** `/dev/fixtures/favorites`, `/dev/fixtures/folders`,
  `/dev/fixtures/folder?id=` (each `?state=demo|loading|error|unavailable`).
- **One shared demo store** (`src/shared/collections`, sessionStorage) for favorites and folders:
  Lecture Details, Summaries library + reader and Notes read and write it, so a change anywhere
  shows everywhere. Counts and statistics are derived from it. Deleting a folder never deletes its
  items or favorites.
- Values, deviations and backlog: docs/design-values.md §26.

**2026-12-11: Batch 03 CLOSED** — PR #128 squash-merged as `fdee192` (head `db640b9`); post-merge
CI on `main` (run 48843709060) `check` + `e2e` success. Phases 12 / 13: UI-complete with fixtures,
not functional.

**2026-12-11: Batch 04, Profile & Settings (Phase 20)** (branch `phase/20-settings`, one Draft PR;
not merged without owner approval). "UI-complete, not functional" for account data.

- **Production:** all six `/settings` routes render the Figma frame and navigation; account data
  (profile, sessions, plan, notifications) shows honest unavailable states. Theme (ADR-007
  provider) and app language (locale routing) work; learning preferences save on this device.
- **Dev fixture (404 in production, banner):** `/dev/fixtures/settings?screen=overview|profile|
preferences|notifications|security|subscription` with a sample profile and sessions.
- Sensitive operations (save profile, password, sessions, logout, delete account) never succeed.
- AI Tutor setup reads the saved learning preferences.
- Values, deviations and backlog: docs/design-values.md §25.
  **2026-12-11: Batch 02 CLOSED** — PR #127 squash-merged as `084ff08` (head `a783c1a`); post-merge
  CI on `main` (run 48821326849): `check` success; `e2e` first attempt failed installing browsers
  (apt 403 from packages.microsoft.com, before any test ran); the re-run passed. Phases 15 / 17:
  UI-complete with fixtures, not functional.

**2026-12-11: Batch 03, Live Recording (Phase 12) + AI Tutor (Phase 13)** (branch
`phase/12-13-live-recording-ai-tutor`, one Draft PR; not merged without owner approval).
"UI-complete, not functional".

- **Production:** `/lectures/record` resolves `UNAVAILABLE_RECORDING_SOURCE` → header + honest
  notice; the microphone is never requested. No production AI Tutor route (D-08 stays deferred).
- **Dev fixtures (404 in production, banner):** `/dev/fixtures/recording` (`?preview=saving|saved|
processing|save-failed|connection`), `/dev/fixtures/tutor` (`?state=setup|workspace|sample|
loading|error|completed|unavailable`).
- **Live Recording:** real local recording (getUserMedia + MediaRecorder + AnalyserNode waveform)
  only after an explicit click; pause / resume / end confirm / review with `<audio>` playback /
  discard confirm; mic selector; permission-denied, no-mic, unsupported, interrupted states; local
  timestamped notes; navigation guard; tracks and AudioContext released on stop, discard and
  unmount. Nothing is uploaded, saved, transcribed or analysed (Save stays unavailable).
- **AI Tutor:** setup (3 avatars, level, method, language), workspace (avatar panel, whiteboard BST
  with node states, 5 Figma steps + simpler + example, play / pause auto-advance, speed, captions,
  prev / next / replay), ask panel (desktop aside, Sheet below 80rem; quick actions, menu,
  suggestions), quick quiz (1 Figma question, honest counter), completion summary. Typed questions
  always return the designed error — no answer is fabricated; the Figma sample exchange appears
  only at `?state=sample`, labelled as a fixture.
- **Links:** Lecture Library → recorder fixture; Lecture Details → tutor fixture; tutor → back to
  Lecture Details.
- Values, deviations and backlog: docs/design-values.md §24.

**2026-12-11: Batch 01 CLOSED** — PR #126 squash-merged as `36df9ab` (head `4a35de8`); post-merge
CI on `main` (run 48787992188) `check` + `e2e` success. Phases 11 / 14 / 16: UI-complete with
fixtures, not functional (no backend contracts).

**2026-12-11: Batch 02, AI Question Bank (Phase 15) + AI Flashcards (Phase 17)** (branch
`phase/15-17-question-bank-flashcards`, one Draft PR; not merged without owner approval).
"UI-complete, not functional".

- **Production:** `/questions` and `/flashcards` resolve `UNAVAILABLE_*` sources → header + honest
  unavailable notice. `questions/new`, `questions/[setId]/quiz`, `flashcards/new`,
  `flashcards/[deckId]` stay Phase 04 placeholders.
- **Dev fixtures (404 in production, banner):** `/dev/fixtures/questions`, `question-generator`,
  `quiz` (`?id=&mode=&view=review&seconds=`), `flashcards`, `flashcard-create`
  (`?state=loading|error`), `flashcard-deck`, `flashcard-study` (`?only=due`).
- **Question Bank:** library (stats, search, course / type / difficulty / sort, grid / list,
  mobile filter sheet, card menu, duplicate, delete, mode dialog, resume); generator (5 settings,
  summary, validation, insufficient / unavailable — never generates); quiz (practice feedback,
  exam timer, mark, navigator, exit / submit / time-expired dialogs, Ask Munsit unavailable);
  results (score ring, topic breakdown, practise mistakes, retake) and answer review (filters).
- **Flashcards:** library (today's review, stats, subject chips, sort menu, search, deck menu,
  reset, delete); create (source / content / title / count / difficulty, validation, Loading /
  Error previews, unavailable — never creates); deck details (progress, preview, show all); study
  (3D flip, ratings, keyboard Space / 1-2-3, progress, completion, review hard cards).
- **Links:** Lecture Details Questions tool and Summary Reader questions dialog → generator
  fixture; generator → sample quiz; results / review → Lecture Details (BST set).
- **Persistence:** `sessionStorage` demo stores (`munsit.demo.questionBank.v1`,
  `munsit.demo.flashcards.v1`), fixture-only.
- Values, deviations and backlog: docs/design-values.md §23.

**2026-12-11: Batch 01, Lecture Details + My Summaries + My Notes** (branch
`feature/batch-01-lecture-summaries-notes`, one draft PR). "UI-complete, not functional".

- **Routes:** `/lectures/[lectureId]`, `/summaries`, `/notes` resolve `UNAVAILABLE_*` sources
  (no backend contracts) → page header + honest unavailable notice; never sample data.
- **Lecture Details (Figma page 05):** header, Audio Player (local position / ±10 / timestamp seek;
  Play, speed, volume unavailable: no audio source), six tool tabs (Transcript with search,
  highlight legend, Error / Empty; Summary; Key Points; Questions with a local answer check;
  Notes list + editor; Slides with navigation), AI Assistant panel (≥ 80rem) and FAB + Sheet
  (below). Loading / Processing / Error states.
- **My Summaries (page 08) / My Notes (page 10):** library pages — overview cards, toolbar (local
  search; filters / sort unavailable), card grids, Notes folder navigator with tag filter, Empty /
  No results / Loading / Error states.
- **Fixtures (development only, 404 in production):** `/dev/fixtures/lecture-details`,
  `/dev/fixtures/summaries`, `/dev/fixtures/notes` (`?state=`), Figma sample content.
- **Not in this batch (no invented designs; routes stay placeholders):** Summary Reader
  (`2388:3947`), Note Editor (`2429:2858`), `notes/new`, and all overlays/dialogs on pages 05,
  08, 10 (Playback Speed, Create Summary, Note Options, Move to Folder, Delete, …).
- **Unavailable actions:** every save / delete / copy / create / favourite / download / ask /
  regenerate / export uses the D-P10-4 unavailable look (`aria-disabled` + description).
- Values, deviations and PROPOSED copy: docs/design-values.md §22.

**2026-12-09: Phase 10 P10-1, Lecture Library UI** (branch `phase/10-p1-lecture-library`, draft
PR; owner decisions D-P10-1 … D-P10-7). "UI-complete, not functional".

- **Route `/lectures`:** no Lectures backend contract, so `UNAVAILABLE_LECTURE_SOURCE` → page
  header + honest unavailable notice; no sample lectures, never the Empty state.
- **Built:** Grid and List cards with the four statuses, search, Course / Status / Sort filters,
  View Switcher, mobile Filter Sheet, Load More (6 per page over loaded data), Loading / Error /
  Partial / Empty / No results / filtered-zero states. Feature-scoped in `src/features/lectures`.
- **Fixtures:** `/dev/fixtures/lectures?state=…`, development only (404 in production); 6 Figma
  samples + 6 labelled samples.
- **Deferred (D-P10-4):** Upload Modal / Sheet, Delete, Card Options, More Options Sheet; upload,
  open, retry and options render unavailable.
- **Owner decisions (final):** D-P10-8 static Processing Indicator; D-P10-9 unsupported card
  actions stay disabled; D-P10-10 proposed copy provisionally approved. Values, deviations and the
  proposed-copy inventory: docs/design-values.md §19.
- **P09-R1 post-merge CI:** run 48206664949 on `976b9c8`: attempt 1 `e2e` failed once in
  `[bff-chromium] auth-journeys.bff.spec.ts:386` ("backend outage fails closed", console 404 for
  an unidentified URL, no trace kept); the failed-job rerun (attempt 2) passed. Recorded as a
  flake to watch. P09-R1: IMPLEMENTED / REVIEWED / MOCK-TESTED / MERGED (#121).

**2026-12-09: Phase 09 P09-R1, shared session request** (branch
`phase/09-r1-shared-session-request`, draft PR). `getSessionView()` now shares one in-flight
`GET /api/auth/session` between overlapping callers in the browser: the Dashboard greeting and the
User menu in both top bars. The shared request is released when it settles, whether it succeeds or
fails. Sign-out drops it.

- **No caching:** nothing is kept after a request settles, and nothing goes to Web Storage.
- **Server:** no sharing on the server, so nothing crosses requests or users.
- **Measured per Dashboard load:** development 6 → 1, and the built app 1. One backend `/me` call
  per load.
- **Unchanged:** cookies, tokens, logout, CSRF and expiry.
- **Not covered:** concurrency across tabs, processes and BFF instances stays open (ADR-006).

**Earlier, 2026-12-08/09:**

- **A2** merged: #120, squash-merge commit `b3f2b0f` (IMPLEMENTED / REVIEWED / MOCK-TESTED /
  UI-INTEGRATED).
- **Local integration:** real Login → Dashboard verified locally against backend `6af377d`. Not
  production-ready.
- **Backend defects reported, not fixed:**
  - a concurrent refresh can consume one refresh token twice;
  - default accounts with fixed passwords, printed in the startup log;
  - per-IP rate limits (B-5);
  - account enumeration on register (B-9).
- **Dashboard data:** the assessment found no backend contracts for the Dashboard sections; they
  stay unavailable.

**2026-12-08: Phase 21 A2, Resend Verification** (branch `phase/21-a2-resend-verification`, draft
PR, development-only, mock-tested). `POST /api/auth/resend-verification` uses only the email in the
sealed verification-context cookie, never one from the request. The context is read, never rewritten
or extended.

- **Backend 200** (known or unknown account) → the neutral EV-15 result, with no delivery claim.
- **Backend 429** (`OTP_COOLDOWN`, `RATE_LIMIT_EXCEEDED`) → the approved rate-limit message;
  Retry-After and backend text are not forwarded.
- **Anything else** → unavailable.
- **UI:** the existing "Resend code" button sends one request at a time and keeps the typed code. No
  countdown (D-A2-2). The "Use a different email" fallback stays unavailable (D-A2-3).
- **Design gaps:** EV-16 and I-03 stay open (no final Figma verification).

**Phase 21 status:** PR A (#119, `a1218d4`) is **UI/BFF CONTRACT-ALIGNED, MOCK-TESTED**; A2 is in
review. Not live-tested, not production-ready. `AUTHENTICATION_AVAILABLE = false`. Open: B-1, B-2,
B-3/B-4 (live), B-5, B-9, B-10, B-11, B-12 and ADR-006 (proposed).

**2026-12-08: Phase 21 PR A, Authentication v2 contract alignment** (branch
`phase/21-auth-v2-alignment`, draft PR, development-only, mock-tested). Backend API Reference v2
(2026-12-07) is recorded as **DOCUMENTED / NOT SOURCE-VERIFIED / NOT LIVE-TESTED**
([notes](api/backend/v2-2026-12-07/CONTRACT.md)).

- Recognises the v2 codes `INVALID_OTP`, `OTP_COOLDOWN`, `EMAIL_EXISTS`, `INVALID_CREDENTIALS` and
  `INVALID_CURRENT_PASSWORD`, with the previous status-based mappings kept.
- Register 409 `EMAIL_EXISTS` → `email-exists`.
- Logout sends the refresh token server-to-server.
- Refresh concurrency is assessed in [ADR-006](decisions/ADR-006-refresh-concurrency.md), proposed
  and not implemented.

B-3, B-4, B-9 and A2 are **not** resolved. `AUTHENTICATION_AVAILABLE = false`. Phase 21 stays IN
PROGRESS.

**Phase 09 status (owner, 2026-12-08):** **UI-INTEGRATED / FULL MOCK QA COMPLETE. NOT
BACKEND-INTEGRATED. NOT PRODUCTION-READY.** PR #118 merged as `9d57637` (post-merge CI 47930150634).
Phase 09 stays IN PROGRESS; the Dashboard backend contracts stay open.

**2026-12-07: Full Dashboard Integration QA** (branch `phase/09-dashboard-qa`). All approved sections
rendered together on the development fixture page: Hero Row (D1), Continue Learning (M-01), Recent
Lectures (M-02), Progress Summary (D3), My Courses (M-03), Chart + Attention (D6), Activity + Goals
(D5). New spec `tests/e2e/dashboard-full.spec.ts` (30 tests, ar + en) covers:

- Figma `2211:74` section order at 1440 / 768 / 390 / 320;
- no horizontal overflow, sections inside `main`, and the last section clearing the bottom navigation;
- all-loading, all-unavailable and partial-failure combinations;
- natural Tab navigation (no manual scrolling) at 1440 / 390 / 320: focus stays in view and is never
  painted over by the sticky top bar or the fixed bottom navigation (relies on the shell scroll padding);
- reduced motion;
- whole-page axe (WCAG 2.2 AA) for ready, loading, unavailable and partial.

No reproducible defect was found. The production bundle contains no Dashboard fixture data.

All seven UI sections are **integrated and tested with development fixtures, not
backend-integrated**. The Dashboard is **not production-ready**: no backend contract exists, so the
production route renders no data sections. Phase 09 stays IN PROGRESS.

Non-blocking build-hygiene observation: the `/dev/components` demo page's client chunk (avatar
sample "Ahmed Mahmoud") is emitted in production builds. The route returns 404 in production and the
Dashboard never references it. The BFF auth "Forgot with an unknown email" test flake stays separate
(Phase 21).

**M-03 merged** (PR #117, `abf8656`, from the owner-approved head `3dceda8`; post-merge CI run
47913454223 green): CourseCard / My Courses, **DELIVERED / REVIEWED / INTEGRATED / UI-COMPLETE, NOT
DATA-INTEGRATED**. The PR delivers:

- at most four courses, in source order;
- an optional caller-chosen accent `tone` (`sky` default, `info`, `success`, `cobalt`);
- Arabic and English lecture plurals (`myCourses.lectures`);
- an unavailable "Open course" action;
- development-only sample data.

Owner decisions (2026-12-07):

- **Grid order:** RTL-native in Arabic (the first course sits at the inline start, right).
- **Zero lectures:** a confirmed zero reads "0 محاضرة".
- **Open course:** keeps the approved unavailable button (D1-6).
- **Cobalt tone:** accepted **provisionally**. Its values (tile Cobalt Edge 40%, chip 30%, Cobalt Edge
  to Electric Sky fill) were read from the Figma render; they are not exact Figma measurements.

**M-02 merged** (PR #116, `dcbe1bf`; post-merge CI run 47718225958 green): Recent Lectures,
**DELIVERED / REVIEWED / INTEGRATED / UI-COMPLETE, NOT DATA-INTEGRATED**. Known CI flake (not
fixed here): the BFF auth "Forgot with an unknown email" cookie comparison includes Expires. It is
recorded on the Phase 21 task for a separate PR.

**M-01 merged** (PR #115, `6765079`, from the owner-approved head `03bf27c`; post-merge CI run
47702751545 green): Continue Learning, **DELIVERED / REVIEWED / INTEGRATED / UI-COMPLETE, NOT
DATA-INTEGRATED**. Production shows no lecture; the "Continue lecture" action stays unavailable.

**D6 merged** (PR #114, `1f74754`, from the owner-approved head `6ebee84`; post-merge CI run
47682040784 green): Needs Attention and Performance Chart, **UI-COMPLETE / NOT DATA-INTEGRATED**.
Production shows no weak topics or scores; Smart Review stays unavailable. English copy approved.

**D5 merged** (PR #113, `4172f91`; post-merge CI run 47661911368 green): Recent Activity and
Upcoming Goals, **UI-COMPLETE / NOT DATA-INTEGRATED**. Row hovers stay unimplemented; goal status is
informational text. Mariam's packages (M-01 to M-03) are untouched.

**D3 merged** (PR #112, `101ac74`, from the owner-approved head `6882b67`; post-merge CI run
47654307997 green): Progress Summary and Statistic Cards, **UI-COMPLETE / NOT DATA-INTEGRATED**.
The production Dashboard shows no statistics; the English copy is approved. Phase 09 stays IN
PROGRESS.

**2026-12-06:** Phase 21 Increment **A5** (full mocked Authentication journeys) is in a draft PR.
It adds no product code. `tests/e2e-bff/auth-journeys.bff.spec.ts` runs the real pages, the BFF and
the sealed cookies on the built app (`next build` + `next start`) against the deterministic mock
backend, in Chromium and Firefox. The mock in `tests/e2e-bff/mock-backend.mjs` now covers the whole
Auth v1 contract.

Journeys covered:

- Register → Verify Email (wrong, expired, correct code) → Login;
- unverified Login → Verify Email, in Arabic (RTL);
- running out of verification attempts;
- wrong credentials;
- Forgot → Reset (wrong code, rate limit, rules, mismatch) → Login with the new password only;
- privacy-identical Forgot responses for unknown and known emails;
- Forgot rate limit, and Reset without a context;
- a protected route with `next`;
- guest-only redirects with unsafe `next` values;
- refresh, and a rejected refresh;
- a backend outage, which fails closed and recovers afterwards;
- cross-site, non-JSON and oversized requests rejected.

These checks also run in every journey: no session is created by Verify or Reset, and no URL
carries a code, token or email. The status-by-status mapping stays in the unit tests, and the
production 404s in `test:e2e:prod`.

**Pre-production validation item:** real Safari/WebKit behaviour over HTTPS (session cookie and
bfcache) is unverified. Playwright's WebKit cannot hold the `Secure` cookie over HTTP on localhost.
The development safeguard is approved.

**2026-12-06:** Phase 21 Increment **A4** (session, refresh, route guards and logout verification)
merged as PR #110 (`6fbee7a`, owner-approved head `f759bfb`). Status: **FRONTEND IMPLEMENTED —
MOCK-TESTED**, not live-tested, not production-ready. The audit reused ADR-005 and rebuilt nothing.
The existing implementation already covers:

- sealed `HttpOnly` sessions with an absolute 7-day expiry;
- clearing tampered, other-key and expired cookies;
- the proxy guard on every page load and client navigation;
- the admin role re-checked with the backend;
- the same-origin JSON check on logout, and logout that clears the cookie whatever the backend
  answers;
- 404 in production.

Frontend-owned fixes:

- **Cached protected pages (found by a built-app probe):** with `next start`, a signed-in protected
  page was served with `s-maxage=31536000`, and Back after logout showed it again without passing
  the guard. Protected and guest-only pages now get `Cache-Control: private, no-store` from the
  proxy (only when the guard is active). Public pages are unchanged.
  - **bfcache safeguard:** `no-store` does not guarantee eviction in every browser (Safari has
    kept such pages). While the guard is active, a protected page restored from the back/forward
    cache reloads, so the guard checks the session again.
  - **Committed regression:** `tests/e2e-bff/session-cache.bff.spec.ts` runs on a built app
    (`next build` + `next start`) with the development BFF and a mock backend, through
    `corepack pnpm test:e2e:bff` and a step in the CI `e2e` job. It runs in Chromium and Firefox.
    WebKit is excluded because Playwright's WebKit does not send the `Secure` cookie over HTTP on
    localhost; its bfcache case is covered by the safeguard and a simulated-restore test.
- **Session view during an outage:** `GET /api/auth/session` kept reporting a signed-in user when
  the refresh failed and the access token had already expired. It now signs out as the guard does,
  and keeps the cookie for a later retry.
- **Refresh in the last minute:** once the access token is capped at the absolute expiry, no
  further refresh is attempted. Before, every request in the session's last minute minted new
  tokens.

Backend-dependent blockers (unchanged, BACKEND-HANDOFF):

- **B-3:** logout revokes only the access token.
- **B-4:** refresh does not revoke the old refresh token. Concurrent refreshes are safe today only
  because of this. If the backend adds strict reuse detection, parallel requests could sign the
  user out, so the reuse policy must allow for concurrent refreshes or the BFF needs shared state
  (an ADR decision).
- **B-9:** recovery enumeration.

Status: mock-tested only. `AUTHENTICATION_AVAILABLE = false`; Phase 21 stays IN PROGRESS.

**2026-12-06:** Phase 21 Increment **A3** (Forgot → Reset Password with the emailed six-digit code,
development BFF) merged as PR #109 (`6e79dc5`, owner-approved head `bbd3e4e`; post-merge CI
47588584817 passed). Status: **FRONTEND/BFF IMPLEMENTED — MOCK-TESTED**, not live-tested, not
production-ready. Owner decision 2026-12-05: password recovery uses the backend's OTP model, and the
backend contract (`abb0713`) is authoritative.

- **BFF:** `POST /api/auth/forgot-password` `{ email }` and `POST /api/auth/reset-password`
  `{ otp, password }`, with the email held in a sealed `HttpOnly` reset-context cookie
  (`__Host-munsit_reset`; its own HKDF key; 15 minutes; never extended; cleared after a successful
  reset). Same-origin JSON only, 4 KB cap, `no-store`, 404 in production. No session is created.
- **Mapping:**
  - Forgot: 200 and 404 → the same `{ ok: true }`; 429 → rate-limited; anything else →
    unavailable.
  - Reset: 400 and 404 → the same invalid-code response; 429 → rate-limited; 422 → the existing
    password-rules message; anything else → unavailable.
- **UI:**
  - Forgot uses the owner's privacy wording and continues to Reset.
  - Reset adds the existing code boxes above the password fields. It returns to Forgot when the
    context is missing and shows the Updated view on success (no automatic sign-in).
  - The Invalid link and Expired link views are kept for the development preview only.
  - Shared `AuthCodeInput` keyboard fix (also used by Verify Email): with a partial code, Tab now
    leaves the code group instead of being sent back to the first empty box.
- **Remaining backend risk (B-9):** the backend still answers 404 for an unknown email, and response
  timing may differ. The BFF hides the difference from the browser response only; it does not
  remove account enumeration at the backend.
- **Status:** mock-tested only (no live backend). Owner visual approval granted 2026-12-06.
  `AUTHENTICATION_AVAILABLE = false`; Phase 21 stays IN PROGRESS. A2 (Resend) stays blocked on its
  backend contract.

**2026-12-05:** Authentication Completion Sprint (owner decision): Authentication is the main
workstream; new Dashboard work in the main workstream is paused (Mariam's packages continue).
Phase 21 Increment **A1** (Register → Verify Email → Login, development BFF) merged as PR #108
(`cb11582`; post-merge CI 47570025881 passed), built on the owner-confirmed interim backend contract (six-digit string OTP, 10-minute expiry,
429 after five wrong attempts, Login 403 = unverified, Verify 200 = verified or already verified).

- **Implemented:**
  - the BFF sets the verification context on Register 201 and Login 403 (`FORBIDDEN` today,
    `EMAIL_NOT_VERIFIED` planned) and clears it on a successful login;
  - `POST /api/auth/verify-email` reads the email from the sealed context only;
  - Register continues to `/verify-email`;
  - Login shows the approved unverified copy with a Verify link;
  - Verify submits the code and shows success, invalid or expired, rate limit, unavailable, or the
    fallback form.
- **Codes:** the planned codes (`OTP_INVALID`, `OTP_EXPIRED`, `OTP_NOT_REQUESTED`,
  `OTP_ATTEMPTS_EXCEEDED`, `EMAIL_NOT_VERIFIED`) are recognised when present and never assumed.
  Today's 400 and 404 stay safe; backend message text is never read.
- **Not done:** Resend and the fallback form stay "unavailable" (A2, waiting on the resend
  contract). Mock-tested by unit tests only; no live backend test.
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; the BFF and every Auth route stay unavailable
  in production. Phase 21 stays IN PROGRESS.

**2026-12-04 (evening):** Phase 21 Increment C (Verify Email screen, UI only) merged: PR #103,
squash `a79b777`, pinned to the owner-approved head `25f77a0`. Development only; Phase 21 stays
IN PROGRESS.

- **Evidence:**
  - PR CI on `25f77a0`: `check` and `e2e` passed (run 47415637378).
  - Post-merge CI on `main` `a79b777`: `check` and `e2e` passed (run 47422418794).
  - Owner visual approval was given on the screenshot package from `25f77a0`, including the
    removal of ✨ from the panel heading.
- **Status:** Increment C is UI COMPLETE. Email verification is NOT FUNCTIONAL YET.
- **Still blocked:** Increment A1 waits for backend Q-1, a distinct `EMAIL_NOT_VERIFIED` response
  and the verify-email semantics.
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; every Auth route returns 404 in production.
- **Next:** Dashboard Increment D1 (Home Foundation and First-Time UI), approved by the owner on
  2026-12-04. It runs independently of the Phase 21 backend blockers.

**2026-12-04 (later):** Email verification contract (PR #100) and Increment A0 (PR #101) merged;
development only. Phase 21 stays IN PROGRESS.

- **Increment A1 is blocked** (the verify route and the Register and Login cookie hooks). It waits
  for backend confirmation of:
  - the exact code format (Q-1);
  - a distinct `EMAIL_NOT_VERIFIED` login response;
  - stable verify-email success semantics and error codes.
- **Design:** three default `/verify-email` frames (1440/768/390) are to be made from the Forgot
  Password frames. The UI waits for their visual approval.
- **Still open on the backend:** B-6, B-7, B-9, B-11 and Q-2 to Q-8 (contract §6).

**2026-12-04:** PR #97 (Sign out) and PR #98 (account header) merged; development only. Phase 21
stays IN PROGRESS.

- **Next (proposed, not started):** the registration and email-verification journey. It is
  blocked by a Figma design for `/verify-email` and OTP entry (I-03, `2472:22`) and by backend
  B-6 (OTP rules), B-7 (distinct error codes) and B-11 (register when the email fails).
- **Waiting on the backend:** a stable HTTPS URL and test accounts (B-1, B-12); B-3 and B-4
  (refresh-token revocation and rotation); the rest of B-1 to B-13.
- **Open:** admin-only routes (the list stays empty).
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; the BFF is disabled in production.

**2026-12-02:** Phase 21 route guard merged (PR #95, `e14b9ee`); development only. Phase 21 stays
IN PROGRESS.

- **Next (proposed, not started):** development-only Sign out from the existing User menu through
  the BFF logout route. Needs an owner decision on D-02 ("no logout") and a Figma check.
- **Waiting on the backend:** a stable HTTPS URL and test accounts (live smoke test); B-1 to B-13,
  including B-3 (refresh token revoked on logout) and B-8 (password-reset model).
- **Open:** admin-only routes (list stays empty); no OTP screen without a Figma design (I-03).
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; the BFF is disabled in production.

**2026-12-01:** Phase 21 Authentication integration stack merged (#91, #92, #93); development only.

- **Next:** the route guard. Apply `authorize()` to the `(app)` routes once the owner decides the
  signed-out destination. Then a live smoke test through the BFF, once the backend provides a stable
  HTTPS URL and test accounts.
- **Open:** backend fixes B-1 to B-13; no OTP screen without a Figma design (I-03); PR #84 is
  superseded for code (closure needs owner confirmation).
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; the BFF is disabled in production.

**2026-11-28 (sign-off):** Phase 08 is **UI IMPLEMENTATION COMPLETE — PRODUCTION RELEASE BLOCKED**
(PR #89, `a228acf`; closure report §7).

- **Release limitations:** real Safari and physical devices; `/verify-email` and OTP design gap;
  backend integration and sessions (D-02, Phase 21; PR #84 draft); production Authentication
  disabled.
- **Next:** Phase 09 is not started; it starts only on the owner's instruction.

**2026-11-28:** Phase 08 Increment 5 (Verification) is implemented on draft PR #89.

- **Done:** 27 Arabic baselines; Auth flow navigation (ar, en); accessibility at 320 (ar, en);
  Firefox and WebKit smoke; route-protection contract review; production smoke; closure report.
- **Next:** owner review of #89 and its `-chromium-linux` baselines, then merge and Phase 08 sign-off.
  Phase 09 does not start before that.
- **Unresolved, not Phase 08:** `/verify-email` and OTP have no design (I-03). PR #84 stays a draft.
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; every Auth route returns 404 in production.

**2026-11-28:** Phase 08 Increment 4 (Forgot and Reset Password) is COMPLETE through PR #86 (`3ea0122`).

- **Recorded:** owner visual approval (closure record §3); delivery, merge and post-merge CI evidence.
- **Next:** Increment 5 (Verification), its plan for owner approval first. Phase 08 stays IN
  PROGRESS until Increment 5 and the closure report. The backend contract (PR #84) stays a draft.
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; every Auth route returns 404 in production.

**2026-11-27:** Phase 08 Increment 3 (Register UI) is COMPLETE through PR #82 (`9c803de`).

- **Recorded:** owner visual approval of all 33 states (contract §10); merge and post-merge CI evidence.
- **Next:** Recovery (Forgot, Reset) stays with Eng. Mariam's task (PR #83), not assigned until she
  confirms. The backend contract (PR #84) stays a draft until its implementation and security review.
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; every Auth route returns 404 in production.

**2026-11-24:** Phase 08 Increment 2 (Login UI) is COMPLETE through PR #78 (`d3e7c76`).

- **Recorded:** owner visual approval (contract §10); merge and post-merge CI evidence.
- **Next:** the Increment 3 (Register) plan, for owner approval. No Register code before approval.
- **Unchanged:** `AUTHENTICATION_AVAILABLE = false`; every Auth route returns 404 in production.

**2026-11-19:** Phase 07 Increment 0 (planning) is COMPLETE through PR #49.

- **Recorded:** owner decisions P07-D1 to P07-D13; the final section order (FAQ before Pricing).
- **Pending:** English copy, the Hero video, pricing content and legal pages.
- **Next:** Increment 1 (Landing foundation), only on the owner's authorization. Production QA
  obligations (R-2, R-3, G-1 and W-1 conditions) are unchanged.

**2026-11-19:** Phase 06 is CLOSED (Development Complete — Production QA Outstanding). The product
owner approved the closure; the closure records went through a documentation-only PR. Final code:
`main` `6cda86c` (PR #47); CI green (798 passed, 1 skipped, the visible W-1 `fixme`).

- **Next:** Phase 07 (Landing Page). It is not started; its execution brief goes to the owner for
  review first.
- **Open:** R-2 and R-3 OPEN; G-1 RISK ACCEPTED; W-1 accepted under R-3; OV-1 RESOLVED.
- **Owner action:** make `e2e` a required check in the `main-protection` ruleset (it requires
  `check` only).

**2026-11-17:** Phase 06 kickoff. The planning PR (plan, Figma audit in design-values §15) awaits
approval. No implementation yet. Recommended first increment: the guard slice. Mariam candidate:
`EmptyState`, proposed only and not assigned.

**2026-11-17:** Phase 05 is CLOSED. The product owner approved the closure; closure PR #36 was
squash-merged. Final code: PR #35, with Mariam's `MobileNavItem` in `d364d58` and `BottomNav` in
`6c47e35`; CI green. Next: Phase 06, only on the user's authorization. Phase 06 and 07 are not
started. R-2 and R-3 stay open, together with the pre-production QA requirements (real devices,
screen readers, blur performance).

**2026-11-16:** Phase 04 is CLOSED (PR #27, `9888e08`; closure documentation PR). Next: Phase 05
(Shared App Shell), only on the user's authorization. O-8 (Navigation Icon Button) comes first.
Risk R-2 stays open until its Phase 22 gate.

**2026-11-16:** Phase 04 implementation in progress on `feat/phase-04-routing-navigation`:
routes, registry, active-destination resolver, placeholders, localized 404 and error handling,
tests. The implementation PR merges only after review and the product owner's approval of the
PROPOSED bilingual copy (D-R9). Mariam's Phase 04 tasks are not delegated yet.

**2026-11-16:** Phase 03 closure approved by the user. Once the closure documentation PR is
merged, the next step is the project-wide Motion & Interaction Audit, then Phase 04 (Routing &
navigation registry), each started only on the user's instruction.

### History

Phase 02 is **completed** (2026-11-13): all acceptance criteria passed, the six visual baselines
were approved by the user, PR #2 was merged into `main` (final commit `79685af`) with CI `check`
green, and `pnpm check` + `pnpm test:e2e` (74/74) passed on the merged commit. The hydration
warning stays open in issue #3 (I-3).

Phase 03 plan, role split, Button contract (final: D-B1–D-B6, Ember Hush rule) and the P-1
dev-dependency list approved by the user (2026-11-13). Order: (1) issue #3 fix PR, (2) Phase 03
docs PR, (3) `chore(deps)` PR, each with `pnpm check`, E2E and CI; merges only with the user's
approval. Then starter v2 from the newest merge commit, verified in an empty folder, and the
delivery package for Mariam.

**2026-11-14:** Button V1 completed (PR #8, `9eebeba` on `main`, CI green). Input contract final (D-I1–D-I4 approved, D-I3 = Text / Muted default border). Next:
merge the contract PR, then starter v3 from the newest `main` and the Input package for Mariam.

**2026-11-15:** Input V1 completed (PR #11, rebase, `0f77aeb` on `main`, CI green). Delivery
`shared-ui-input` v1 applied verbatim (SHA-256 verified); `/dev/components` Input section and
22 integration tests added; `pnpm check` (530 tests, build) and `pnpm test:e2e` (117) passed on
the PR head; dev routes 404 in production; gallery screenshots approved by the user (no visual
baselines committed). Card contract final (D-C1–D-C5 approved; responsive Figma check, type-level
static API verified with `tsc`, Recent Lecture Row confirmed non-interactive). Merged through
PR #12 (rebase, `eb8185e`, CI green on PR and `main`).

**2026-11-15:** Starter v4 built from `main` at `eb8185e` with `git archive` and verified (TEAM_COLLABORATION
§8): 196 tracked files byte-identical + `BASELINE_COMMIT.txt` + setup-only `START_HERE.md` (no task
assigned); in an empty folder `pnpm install --frozen-lockfile` and `pnpm check` passed (530/530,
build 8/8). Next: the user's approval of starter v4, then the Card V1 assignment for Mariam.

**2026-11-15:** StatusBadge V1 merged (PR #14, `caac393`): four statuses (ready, processing,
pending, failed), static, tokens only; 22 tests, `pnpm check` 552/552, CI green. Dashboard chips
stay with the Dashboard features (D-BG2). `/dev/components` Badge section and browser QA follow the
Card V1 integration.

## Starter package gate (Mariam)

**Prepared and verified 2026-11-13** from `main` at `79685af` with `git archive`
(`munsit-starter-79685af.zip`, plus `BASELINE_COMMIT.txt` and a `START_HERE.md` setup guide).
Verified on the zip itself: contents equal the 180 tracked files, fonts/logos/baselines
byte-identical to Git, no `node_modules`/`.next`/`.git`/`assets`/secrets (only `.env.example`);
extracted to an empty folder, `pnpm install --frozen-lockfile` and `pnpm check` passed (388 tests,
build). Logged in [TEAM_COLLABORATION.md §8](TEAM_COLLABORATION.md#8-delivery-log). A new starter
is issued only when `main` changes in a way Mariam needs.
