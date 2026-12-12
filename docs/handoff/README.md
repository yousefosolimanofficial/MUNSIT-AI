# MUNSIT AI Frontend — Integration Handoff v1.0

Status: **integration-ready frontend, not production-ready.** Proposed release ID: `frontend-v1.0.0-handoff`.
Source baseline: `main` at `88e6657` (PR #137).

Each part of this handoff is labelled with one of three states:

- **VERIFIED**: read in source code or run in this repository.
- **DOCUMENTED**: written in a contract document, but not tested live.
- **PROPOSED**: work that has not been built yet.

| Document                                             | Covers                                                             |
| ---------------------------------------------------- | ------------------------------------------------------------------ |
| [integration-matrix.md](integration-matrix.md)       | Backend contracts, the integration point per module, route list    |
| [lecture-lifecycle.md](lecture-lifecycle.md)         | Upload → processing → generated content, with the blockers         |
| [ai-cv-guide.md](ai-cv-guide.md)                     | AI and Computer Vision boundaries, and the contracts still missing |
| [limitations-checklist.md](limitations-checklist.md) | Known limitations, security limits and the integration checklist   |
| [repository-transfer.md](repository-transfer.md)     | How this code moves to the team repository `Monsitx/Monsit`        |

## 1. Onboarding (VERIFIED)

Requirements: Node 24 LTS and pnpm 12.18.0 through Corepack. `pnpm-lock.yaml` is the only lockfile.

```
corepack enable            # or prefix every command with `corepack pnpm`
corepack pnpm install
corepack pnpm dev          # http://localhost:3000 (Arabic, RTL) and /en (English, LTR)
corepack pnpm build && corepack pnpm start
```

Quality gates (CI runs the same checks in `.github/workflows/ci.yml`):

```
corepack pnpm typecheck
corepack pnpm lint          # ESLint + dependency-cruiser import boundaries
corepack pnpm format:check
corepack pnpm test          # Vitest
corepack pnpm test:e2e      # Playwright
```

## 2. Architecture (VERIFIED)

- **Stack:** Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS 4, next-intl (`ar` default RTL, `en` LTR).
- **Layers:** `app → features → shared / api / state / i18n / types / config / design-system`. The boundaries are enforced by `corepack pnpm lint`.
- **Feature modules:** `src/features/<module>` holds one module each. A feature never imports another feature.
- **Backend access:** every backend call goes through the server-side BFF. The browser never sees backend tokens.
  - `src/api/backend/client.ts`: the typed client.
  - `src/api/bff/*`: sealed HttpOnly session cookie (ADR-005), route guard and handlers.
  - `src/app/api/auth/*`: the Route Handlers.
- **Dev fixtures:** design previews use sample data only on `/dev/fixtures/*` and `/dev/*`. These routes return 404 in production builds.
  - The product routes under `src/app/[locale]/(app)` never pass sample data.
  - When a feature's backend contract does not exist, its product route shows an honest unavailable state.

## 3. Environment (VERIFIED)

The variable names are in [.env.example](../../.env.example). It holds placeholders only. Copy it to `.env.local`, which is git-ignored and must never be committed.

| Variable                | Scope       | Purpose                                                                        |
| ----------------------- | ----------- | ------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_APP_ENV`   | public      | Stage label: `development`, `test` or `production`                             |
| `MUNSIT_API_BASE_URL`   | server only | Backend origin, e.g. `http://127.0.0.1:8000`. https required outside localhost |
| `MUNSIT_API_TIMEOUT_MS` | server only | Backend request timeout (default 10000)                                        |
| `MUNSIT_AUTH_BFF`       | server only | `enabled` turns on the auth BFF. Development only, ignored in production       |
| `MUNSIT_SESSION_SECRET` | server only | At least 32 random bytes. Never commit it                                      |
| `MUNSIT_PUBLIC_ORIGIN`  | server only | Origin used for the same-origin checks                                         |

Authentication is switched off in product builds by `AUTHENTICATION_AVAILABLE = false` in `src/config/availability.ts`. Switching it on is a security decision for the owner. See [limitations-checklist.md](limitations-checklist.md).

## 4. Connecting the existing backend (VERIFIED for authentication only)

1. Start the team backend from the destination repository root (`start-local.ps1` or `start-local.sh`). It listens on `http://127.0.0.1:8000`.
2. In `.env.local`, set these values:
   - `MUNSIT_API_BASE_URL=http://127.0.0.1:8000`
   - `MUNSIT_AUTH_BFF=enabled`
   - `MUNSIT_SESSION_SECRET` to at least 32 random bytes
   - `MUNSIT_PUBLIC_ORIGIN=http://localhost:3000`
3. Run `corepack pnpm dev`.
   - Register, verify email, login, logout, refresh and password reset then go through `src/app/api/auth/*`.
   - Only authentication is wired. All other modules show unavailable states until they are wired; see [integration-matrix.md](integration-matrix.md).
   - Uploading needs an **admin** account on the backend. Student upload is blocked; see [lecture-lifecycle.md](lecture-lifecycle.md).
