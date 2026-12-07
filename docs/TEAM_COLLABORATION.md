# MUNSIT AI — Team Collaboration & Offline Feature Delivery

- **Status:** Approved by the Frontend Lead (2026-11-13)
- **Applies to:** all frontend work in this repository
- **Checklist:** [FEATURE_DELIVERY_CHECKLIST.md](FEATURE_DELIVERY_CHECKLIST.md)

## 1. Roles

| Person | Role                                                         | GitHub access                     |
| ------ | ------------------------------------------------------------ | --------------------------------- |
| Yousef | Frontend Lead — architecture, shared foundation, integration | Sole owner, integrator, publisher |
| Mariam | Frontend Developer — assigned feature modules only           | **None** (works offline)          |

- Yousef is the **only** person who commits to, pushes to, or merges into the official repository.
- Mariam is **not** a GitHub collaborator, has no write access, and does not open Pull Requests.
  She works on a local copy and delivers packages to Yousef.
- There is **one** frontend architecture: this repository. No forks, parallel projects or
  alternative folder structures.

## 2. Ownership

| Area                                                                                                                                                                             | Owner  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Tooling and config files, `package.json`, `pnpm-lock.yaml`, `src/app`, `src/design-system`, `src/shared`, `src/api`, `src/state`, `src/i18n`, `src/types`, `src/config`, `docs/` | Yousef |
| `src/features/<module>` folders assigned to Mariam (plus their colocated tests and `tests/e2e/<module>*`)                                                                        | Mariam |
| Unassigned feature modules                                                                                                                                                       | Yousef |

Module assignments are recorded in [PROGRESS.md](PROGRESS.md). Neither developer edits the
other's area without agreement. Mariam **requests** changes to Yousef-owned areas (see §5.3); she
does not make them in her delivery.

## 3. Workflow overview

1. Yousef prepares and verifies the shared foundation on `main`.
2. Yousef creates a **starter package** from an identified commit and records it (§4).
3. Mariam implements only her assigned features on her local copy.
4. Mariam delivers a **delivery package** with changed files, manifest, notes, test results and
   screenshots (§5).
5. Shared-component, configuration and dependency needs are listed **separately** as requests.
6. Yousef reviews the delivery before integrating it.
7. Yousef integrates on a local `delivery/…` branch — never by overwriting the project (§6).
8. Yousef runs typecheck, lint, format, tests, build, and responsive/visual checks.
9. Failed deliveries are returned with written reasons.
10. Accepted deliveries are committed and go through the repository's Pull Request workflow.
11. Only reviewed and verified code reaches `main`.

## 4. Starter package (Yousef → Mariam)

Create it only from a **committed, pushed** state of `main` that passes `corepack pnpm check`.

```bash
git switch main && git pull
corepack pnpm check
SHA=$(git rev-parse --short HEAD)
git archive --format=zip \
  --add-virtual-file=BASELINE_COMMIT.txt:"$(git rev-parse HEAD)" \
  -o "munsit-starter-$SHA.zip" HEAD
```

`git archive` exports **tracked files only**, so `node_modules/`, `.next/`, `.env*` (except
`.env.example`), caches and credentials are never included. `BASELINE_COMMIT.txt` carries the full
commit hash inside the package.

Record every starter package in the [Delivery log](#8-delivery-log): date, short hash, assigned
module(s).

**Mariam's setup** (Node 24 and Corepack as in the README):

```bash
# unzip into an empty folder, then:
corepack pnpm install
git init -b baseline && git add -A && git commit -m "baseline <short hash>"
git switch -c work
```

Local Git is recommended (not required) so she can list and diff her own changes against the
baseline. It stays on her machine; nothing is pushed anywhere.

## 5. Delivery package (Mariam → Yousef)

### 5.1 Contents

Name: `munsit-delivery-<module>-<YYYYMMDD>-v<n>.zip`

```
DELIVERY.md             manifest + notes (template in §5.2)
files/                  every added or modified file, at its exact repo-relative path
delivery.patch          optional but preferred: git diff baseline..work
screenshots/            1440 / 768 / 390, RTL (and LTR if supported)
shared-requests/        optional: proposed changes to Yousef-owned files, kept separate
```

Never include: `node_modules/`, `.next/`, `out/`, `coverage/`, `test-results/`,
`playwright-report/`, `*.tsbuildinfo`, `next-env.d.ts`, `.env` / `.env.local`, tokens,
passwords or any credential.

With local Git, the file list and patch come from:

```bash
git diff --name-status baseline..work     # manifest file list (A / M / D)
git diff baseline..work > delivery.patch
```

### 5.2 `DELIVERY.md` template

```markdown
# Delivery — <module> — v<n>

- Baseline commit: <full hash from BASELINE_COMMIT.txt>
- Module(s): <assigned module(s)>
- Roadmap phase: <nn — name>
- Date: <YYYY-MM-DD>

## Changed files

| Status (A/M/D) | Path | Purpose |
| -------------- | ---- | ------- |

## Implementation notes

<what was built, decisions taken, anything NOT VERIFIED against Figma>

## Shared / config / dependency requests (not applied in files/)

| Type (shared component / config / dependency / route) | Proposed change | Reason |
| ----------------------------------------------------- | --------------- | ------ |

## Test results (real output)

- typecheck:
- lint:
- format:check:
- test:
- build:
- test:e2e (if run):

## Responsive and direction checks

- 1440 / 768 / 390 / 320 overflow:
- RTL / LTR:
- Keyboard pass:

## Screenshots

<files in screenshots/: 1440 / 768 / 390, RTL and LTR, every variant and state>

## Known limitations

## Integration instructions

<files to add, where the work is wired (route, gallery section, registry), order of steps,
anything Yousef must do on shared/config files>
```

### 5.3 Shared changes and dependencies

**Phase 03 exception (agreed 2026-11-13):** for delegated shared components, Mariam's assigned
paths are exactly the files named in the component contract (e.g. `src/shared/ui/Button.tsx`
and `src/shared/ui/Button.test.tsx`, see `docs/phases/phase-03-plan.md`). The delivery name uses
`shared-ui-<component>` as the module, e.g. `munsit-delivery-shared-ui-button-<YYYYMMDD>-v1.zip`,
integrated on `delivery/shared-ui-button-v1`. Everything else below still applies.

- A delivery's `files/` may only contain paths inside Mariam's assigned module folders and their
  tests.
- Anything else — `src/shared`, `src/design-system`, `src/app` routes, config files,
  `package.json`, `pnpm-lock.yaml` — goes into the **requests** table (and optionally
  `shared-requests/`). Yousef decides, implements it on `main`, and issues a new starter if needed.
- New dependencies are never installed by the delivery. They are requested with a reason and, if
  approved, added by Yousef in a separate `chore(deps)` commit with an ADR-001 update.

## 6. Integration (Yousef)

1. **Intake:** check the package against the [checklist](FEATURE_DELIVERY_CHECKLIST.md). Reject
   early if the baseline is missing or excluded content is present.
2. **Branch from the baseline**, so the delivery applies to the code it was written against:
   ```bash
   git switch -c delivery/<module>-v<n> <baseline hash>
   ```
3. **Apply only the manifest:** `git apply --check delivery.patch && git apply delivery.patch`,
   or copy exactly the listed files from `files/`. Never unzip over the project root. Compare
   `git status` with the manifest — every changed path must be listed, nothing more.
4. **Commit** the delivery as received: `feat(<module>): <summary> (delivery v<n>, Mariam)`.
5. **Update to current `main`:** `git rebase main` (or merge), and resolve conflicts on the
   integration branch only.
6. **Verify:** `corepack pnpm check`, `corepack pnpm test:e2e` when UI changed, plus responsive
   (1440 / 768 / 390, 320 overflow), RTL/LTR, keyboard and visual comparison with Figma.
7. **Decide:**
   - **Rejected** → return the package with written reasons; delete the branch; log it.
   - **Accepted** → push `delivery/<module>-v<n>`, open a PR with the template, review it, and
     merge through the repository's branch rules (squash or rebase). Log the merge commit.

Fixes Yousef makes during integration go in separate commits on the same branch, so the delivery
and the integrator's changes stay distinguishable.

## 7. Repository rules

- `main` is protected by the `main-protection` ruleset: no deletion, no force-push, changes only
  through Pull Requests (squash or rebase merges), all review conversations resolved, and the
  **`check`** status check from GitHub Actions ([ci.yml](../.github/workflows/ci.yml)) passing.
- Required approvals are **0**: Yousef is the only collaborator and GitHub does not let a PR
  author approve their own PR. Review is still mandatory — Yousef reviews every PR against the
  template and checklist before merging. The administrator bypass is for emergencies only, never
  for normal merges.
- Branch names: `phase/<nn>-<topic>`, `feature/<module>-<topic>`, `fix/<area>-<topic>`,
  `delivery/<module>-v<n>`.
- Conventional Commits; dependency additions in separate `chore(deps)` commits.
- `corepack pnpm check` must pass locally before pushing; CI runs the same script on every PR.

## 8. Delivery log

| Date       | Type (starter / delivery) | Module                                                                                                                                                                                           | Version | Baseline / commit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-13 | starter                   | none assigned at packaging (Phase 02 baseline)                                                                                                                                                   | v1      | `79685af`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Verified on the zip: contents = tracked files + `BASELINE_COMMIT.txt` + `START_HERE.md`; `pnpm install --frozen-lockfile` and `pnpm check` passed in an empty folder                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2026-11-13 | starter                   | Phase 03 Button (delegated `Button.tsx`, `Button.test.tsx`)                                                                                                                                      | v2      | `fc6bffa`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Logged retroactively (2026-11-14). The baseline `pnpm check` (430/430) on the untouched starter is recorded in Mariam's Button delivery                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 2026-11-14 | delivery                  | shared-ui-button                                                                                                                                                                                 | v1      | baseline `fc6bffa` → `a1dc0f7`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Integrated through PR #8 (rebase, `9eebeba`); files applied verbatim; CI green on PR and `main`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-11-14 | starter                   | Phase 03 Input (delegated `Input.tsx`, `Input.test.tsx`)                                                                                                                                         | v3      | `612d874`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Verified on the zip: contents = 192 tracked files + `BASELINE_COMMIT.txt` + `START_HERE.md`; in an empty folder `pnpm install --frozen-lockfile` and `pnpm check` passed (485/485 tests, build 8/8)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-11-15 | delivery                  | shared-ui-input                                                                                                                                                                                  | v1      | baseline `e40f5b6` → `374b68e`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Integrated through PR #11 (rebase, `0f77aeb`); 2 files applied verbatim (SHA-256 verified); gallery + 22 E2E tests added; CI green on PR and `main`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-11-15 | starter                   | none assigned at packaging (Phase 03 after Input V1; Card contract final)                                                                                                                        | v4      | `eb8185e`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Verified on the zip: contents = 196 tracked files (byte-identical to `HEAD`) + `BASELINE_COMMIT.txt` + setup-only `START_HERE.md`; no forbidden paths; in an empty folder `pnpm install --frozen-lockfile` and `pnpm check` passed (530/530 tests, build 8/8)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-11-17 | starter                   | Phase 05 MobileNavItem (delegated `src/shared/layout/MobileNavItem.tsx`, `MobileNavItem.test.tsx`)                                                                                               | v5      | `9abe1c0`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | **DELIVERED / AWAITING IMPLEMENTATION.** Sent to Mariam. Delivery confirmed by Yousef on 2026-11-17; the exact send date was not given, so the confirmation date is recorded. Verified on the zip: 400 tracked files + `BASELINE_COMMIT.txt` + `START_HERE.md` (= the assignment `docs/phases/phase-05-mobile-nav-item-starter.md`); no forbidden paths; SHA-256 `205bbdc72f90b1cb0f7069530ea661e8f6c908001844ab1969c13c7a2facb634`; in an empty folder `pnpm install --frozen-lockfile` and `pnpm check` passed (978/978). Not complete until the delivery is received, reviewed and its tests pass                                                                                                                                                                                                                                                                                                                          |
| 2026-11-17 | delivery                  | shell-mobile-nav-item                                                                                                                                                                            | v1      | baseline `9abe1c0` → `d364d58`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | **ACCEPTED / INTEGRATED.** Delivered 2026-11-17 as `munsit-delivery-mobile-nav-item-20261117-v1.zip` (SHA-256 `bc7e6380a3cd11886d66716da6fe3f8c53e44c709fa186b445e58df79b91bbcf`) and integrated the same day through PR #35 (rebase merge). Mariam's delivery commit is `d364d58` (her two files, verbatim); `BottomNav` integration is `6c47e35`. The code was written by Mariam; the Git author of both commits is Yousef, the integrator, as for the Button and Input deliveries, and the commit message names the delivery. **Integrated without source changes:** both files are byte-identical to the delivery. Her three additions were accepted. Checks: `pnpm check` 1020/1020 (18 of them hers); E2E 637/637; CI green on the PR head `0004d73` and on `main` `6c47e35`                                                                                                                                            |
| 2026-11-18 | starter                   | Phase 06 EmptyState (delegated `src/shared/patterns/EmptyState.tsx`, `EmptyState.test.tsx`)                                                                                                      | v6      | `70c821d`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | **Delivered to Mariam.** Package `munsit-starter-70c821d.zip` (SHA-256 `9aca9250749a979bf3c7df5154a3153faed9d6d799942a2c88d0df126659f4ef`), verified in an empty folder (frozen install; `pnpm check` 1020/1020, build OK). No separate send date was recorded; Mariam's delivery against this baseline on 2026-11-18 evidences the handoff                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-11-18 | delivery                  | phase-06-empty-state                                                                                                                                                                             | v1      | baseline `70c821d` → `b7cf1d9`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | **ACCEPTED / INTEGRATED.** Developer: Mariam. Delivered 2026-11-18 (`munsit-delivery-empty-state-20261118-v1.zip`, SHA-256 `ddeda8bc00eb22d840491860f4d2f6b6f8f264726385f4ba9010b47344878d99`), approved by the product owner and integrated 2026-11-18 through PR #39 (rebase merge). Her delivery commit is `b7cf1d9` (her two files, verbatim); the gallery, E2E and records commit is `abe2952`. **Integrated without source changes:** both files are byte-identical to the delivery. The code was written by Mariam; the Git author of both commits is Yousef, the integrator, as for earlier deliveries. Checks: `pnpm check` 1049/1049 (29 hers); E2E 653/653 (16 gallery); CI green on the PR head `2534e59` and on `main` `abe2952`                                                                                                                                                                                 |
| 2026-11-19 | starter                   | Phase 07 Features and How It Works (delegated: `FeatureCard.tsx`, `FeaturesSection.tsx`, `StepCard.tsx`, `HowItWorksSection.tsx` and their four tests, under `src/features/landing/components/`) | v7      | `01453f4`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | **SENT / AWAITING IMPLEMENTATION** (approved for delivery 2026-11-19; the owner confirmed on 2026-11-19 that it was sent; exact send time not recorded). Package `munsit-starter-01453f4.zip` (SHA-256 `f93495ef5976516968262d044805a73b64d7809336261a35d7d930c26d49d496`): 401 tracked files + `BASELINE_COMMIT.txt` + `START_HERE.md` (the approved assignment, from `docs/phases/phase-07-mariam-contract.md`); no forbidden paths; no delegated file pre-created. Verified in an empty folder: `pnpm install --frozen-lockfile` and `pnpm check` passed (1182/1182). No delivery received yet                                                                                                                                                                                                                                                                                                                             |
| 2026-11-20 | delivery                  | Phase 07 Features and How It Works (`FeatureCard.tsx`, `FeaturesSection.tsx`, `StepCard.tsx`, `HowItWorksSection.tsx` and their four tests)                                                      | v1      | baseline `01453f4`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | **ACCEPTED / INTEGRATED.** Developer: Mariam. Received 2026-11-20 as `munsit-delivery-landing-features-how-it-works-20261119-v1.zip` (SHA-256 `5546d50424d5e69ffd1500ee7f5eb1ed7a0edb12c26d4a0d63337b8281f7e710`): `DELIVERY.md`, `delivery.patch`, the eight files, eight screenshots, six test logs; no other path. The patch adds only the eight files and applies verbatim (byte-identical) as its own commit on `feat/phase-07-mariam-integration`; the code was written by Mariam, the Git author is the integrator, as for earlier deliveries. Integration (images, page wiring) is separate. Approved by the product owner and integrated 2026-11-20 through PR #56 (squash merge `b364cd5`; her verbatim commit in the PR is `a7a81a0`). **Integrated without source changes.** Checks: `pnpm check` 1269/1269 (41 hers); E2E 943 passed, 1 skipped (W-1); CI green on the PR head `bc244f6` and on `main` `b364cd5` |
| 2026-11-28 | delivery                  | Phase 08 Recovery UI (Forgot and Reset Password: 17 delegated files)                                                                                                                             | v1      | baseline `c5a0290` → `6aa37bf`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | **ACCEPTED / INTEGRATED.** Developer: Mariam. Delivered as `munsit-delivery-auth-recovery-20261127-v1.zip` (SHA-256 `84df1393e4e113318746b35ff0850f17d5761217c9472d9ac6f5562e5aa5f27a`; `delivery.patch` SHA-256 `848974e7a42f6f98a55af2b123af39cf8a002ead66536c9420c41a0240212292`). The patch applies cleanly; her delivery commit `6aa37bf` is exactly the 17 files, byte-identical. Integration fixes are separate (`af39d36`, `f9f25fb`): Reset Fields gap 14 px (owner decision), exports, shared E2E. Owner visual approval 2026-11-28; integrated through PR #86 (squash merge `3ea0122`). The code was written by Mariam; the Git author is the integrator, as for earlier deliveries. Checks: `pnpm check` 1466/1466; E2E 1264 passed, 1 skipped; production smoke 29/29; CI green on the PR head `f9f25fb`                                                                                                         |
| 2026-12-05 | starter                   | Phase 09 Dashboard, three Mariam packages: M-01 Continue Learning, M-02 Recent Lecture Row, M-03 My Course Card (per package: component, unit test, one approved fixture page, E2E spec)         | v8      | `05dd844`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | **SENT / AWAITING IMPLEMENTATION** (owner confirmed 2026-12-06; send date not recorded). Package `munsit-starter-05dd844.zip` (SHA-256 `09058abd555baa305a7ea268439621944aaaaa7656dfd07516fa98bed2adde2b`): 823 tracked files + `BASELINE_COMMIT.txt` + setup-only `START_HERE.md`; no forbidden paths. Source: `main` after PR #106 (P0 prerequisites), post-merge CI run 47522132191 green. Verified in an empty folder: `pnpm install --frozen-lockfile` and `pnpm check` passed (1855/1855, build 73/73). A first build failed `format:check` (unformatted `START_HERE.md`) and was discarded, never sent. Task specifications were sent separately as `MUNSIT_AI_Mariam_Dashboard_3_Tasks.zip` (SHA-256 `a33b4af3b5696cc4acac8fcfda4976d03f5883a252f471657fa4ce83f2297d2d`), which carries owner decisions U-01 to U-09. Fixture pages: the owner-approved exception for the three `dev/fixtures/dashboard-*` paths only |
| 2026-12-06 | delivery                  | dashboard-continue-learning (M-01: `ContinueLearningCard.tsx`, its test, fixture page, E2E spec)                                                                                                 | v1      | `munsit-delivery-dashboard-continue-learning-20261206-v1.zip`; baseline `05dd844` (local root `6b1bd71`, same tree). Patch applies cleanly; output byte-identical to `files/`; four new files only, no shared, config or dependency change. **ACCEPTED FOR INTEGRATION REVIEW** (owner, 2026-12-06). Integrated on `delivery/dashboard-continue-learning-v1`: delivery commit as received, owner requests, Latin-title alignment fix and Continue Learning section in separate commits. **INTEGRATED** (PR #115, merged `6765079`) |
| 2026-12-06 | delivery                  | dashboard-recent-lecture-row (M-02: `RecentLectureRow.tsx`, its test, fixture page, E2E spec)                                                                                                    | v1      | `munsit-delivery-dashboard-recent-lecture-row-20261206-v1.zip`; baseline `05dd844`. Patch applies cleanly; output byte-identical to `files/`; four new files only. **ACCEPTED FOR INTEGRATION REVIEW**. Integrated on `delivery/dashboard-recent-lecture-row-v1` (delivery commit as received, owner requests, Latin-title alignment fix, Recent Lectures section); merged as PR #116 (`dcbe1bf`), **INTEGRATED**                                                                                                                  |
| 2026-12-06 | delivery                  | dashboard-course-card (M-03: `CourseCard.tsx`, its test, fixture page, E2E spec)                                                                                                                 | v1      | `munsit-delivery-dashboard-course-card-20261206-v1.zip`; baseline `05dd844`. Patch applies cleanly; output byte-identical to `files/`; four new files only. **ACCEPTED FOR INTEGRATION REVIEW**; integrated on `delivery/dashboard-course-card-v1` (delivery commit as received, owner requests, Latin-name alignment fix, My Courses section); draft PR, not merged                                                                                                                                                               |
