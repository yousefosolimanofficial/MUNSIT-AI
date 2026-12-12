# Repository transfer (`Monsitx/Monsit`)

**Status: PROPOSED. Nothing has been pushed to the team repository.**

## Destination facts (VERIFIED, read-only clone of `main` at `6af377d`)

- **Root contents:** `ai-engine/`, `backend/`, `docs/`, `frontend/`, `presenter-cv/` (empty), `start-local.ps1`, `start-local.sh`, `.env.example` (empty), `README.md`. There are no `.github/` workflows.
- **`frontend/` already exists.** It is the team's own Next.js 16 app:
  - It uses npm and `package-lock.json`.
  - It has its own BFF in `proxy.ts` and `lib/`, and is wired to the real backend.
  - **This is a collision. It must not be overwritten.**

## Proposed strategy (requires owner approval)

1. Create branch `integration/frontend-v1` from destination `main`. Never rewrite its history.
2. Import this repository's tracked files from the transfer commit into **a new directory, `web/`**, using `git archive` so that only tracked files are copied.
   - Excluded: `.env.local`, `node_modules`, `.next`, caches, recordings, `Research/` and any credentials.
   - The source history stays in `yousefosolimanofficial/MUNSIT-AI`. The import commit records the source SHA.
   - Merging unrelated histories or using a subtree would need explicit approval, so neither is proposed.
3. **Leave `frontend/`, `backend/`, `ai-engine/` and `docs/` untouched.** The team decides later which frontend survives.
4. **CI:** this repository's `.github/workflows/ci.yml` is **not** copied to the destination root.
   - The destination has no workflows, so the import triggers nothing.
   - A `web/`-scoped workflow can be added later with team approval.
5. **Next steps after approval:**
   - Push only `integration/frontend-v1`.
   - Open one Draft PR.
   - The team merges it after its own review.

## Coexistence with the team `frontend/`

- The team's `frontend/` folder holds **verified, working backend integration code**, so it is worth reusing:
  - `lib/api.ts`, `lib/auth.ts` and `lib/session.ts`
  - `proxy.ts`
  - Upload, RAG chat, quiz and live-lecture components
- Both apps are kept side by side: `frontend/` uses npm, and `web/` uses pnpm.
- Migrating or consolidating them, and choosing the final app, is a **future team decision**.
  - The recommended path: port the verified calls from `frontend/lib` into `web/src/api/backend/client.ts` and the BFF handlers, one module at a time, following [limitations-checklist.md](limitations-checklist.md).
