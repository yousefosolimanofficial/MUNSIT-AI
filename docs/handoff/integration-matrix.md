# Backend integration matrix

## Backend facts (VERIFIED by reading `Monsitx/Monsit` main `6af377d`, read-only)

- **Server:** Python standard-library `http.server` with SQLite (`backend/server.py`, `backend/db.py`). Runs on `127.0.0.1:8000`.
- **API:** OpenAPI 3.0.3 "MUNSIT AI Backend" v1.2.0, in `docs/openapi.json`. All paths are under `/api/v1/`.
- **Authentication:** `Authorization: Bearer <access_token>`. Tokens are opaque, not JWT.
  - Login returns `{access_token, refresh_token, token_type:"bearer", expires_in}`.
  - Refresh deletes the old refresh token (rotation).
  - Login accepts form or JSON with the fields `username` (or `email`) and `password`. The frontend sends the form format, which is compatible.
- **Error envelope:** `{"success": false, "error_code": "...", "message": "..."}`. The messages are in Arabic.
  - The frontend reads only `error_code` (`src/api/backend/client.ts`). It never displays the backend's message text.
- **Roles:** some endpoints need the `admin` role (`_require_admin`): creating a lecture, uploading to storage, processing and correcting materials, deleting materials, and deleting quizzes.
  - A student cannot upload. This is a product decision for the team: see [lecture-lifecycle.md](lecture-lifecycle.md).
- **Data ownership:** the academic tree (faculties → levels → departments → courses → lectures) is global and created by admins. There is no per-user lecture library.

## Module matrix

Status meanings:

- **Connected:** the frontend calls the backend through the BFF.
- **Contract exists:** the backend has the endpoint, but the frontend is not wired yet.
- **Missing:** the backend has no such endpoint. The frontend shows an unavailable state.

| Module                                                        | Frontend entry (exact files)                                                                                 | Backend endpoint(s)                                                                                             | Status                                                                                 |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Authentication                                                | `src/features/auth/*`, `src/app/api/auth/*/route.ts`, `src/api/bff/handlers.ts`, `src/api/backend/client.ts` | `auth/register, verify-email, resend-verification, login, refresh, logout, forgot-password, reset-password, me` | **Connected** (dev BFF). Product switch is off: `src/config/availability.ts`           |
| Profile                                                       | `src/features/settings/components/SettingsScreens.tsx`                                                       | `GET/PATCH auth/me`, `POST auth/plan`                                                                           | Contract exists. `updateMe` is in the client; the screen is not wired                  |
| Dashboard                                                     | `src/features/dashboard/*`                                                                                   | none                                                                                                            | **Missing**: needs a stats and activity endpoint                                       |
| Upload                                                        | `src/features/lectures/*` (upload UI is in Draft PR #123, not merged)                                        | `POST storage/upload` (multipart, max 50 MB, **admin only**)                                                    | Contract exists, but its role does not fit a student-upload product. See lifecycle     |
| Library and lectures                                          | `src/features/lectures/*`, `src/app/[locale]/(app)/lectures/*`                                               | `GET academic/...`, `GET .../lectures/{id}/materials`, `GET storage/download`                                   | Contract exists (global academic tree). Not wired                                      |
| Lecture details and transcript                                | `src/app/[locale]/(app)/lectures/[lectureId]/page.tsx`                                                       | `ai/transcripts/{filename}`, `ai/lectures/{id}/pages`                                                           | Contract exists. The response schemas need confirming against the source               |
| Summaries                                                     | `src/features/summaries/*`                                                                                   | none (only `ai/.../important-parts`)                                                                            | **Missing**: needs summary create, read and list                                       |
| Notes                                                         | `src/features/notes/*`                                                                                       | none for user notes (live-session notes only)                                                                   | **Missing**                                                                            |
| Question Bank and quizzes                                     | `src/features/question-bank/*` (`QuizRunner.tsx`)                                                            | `GET ai/lectures/{id}/quizzes`, `POST quiz generate`, `POST quiz grade`                                         | Contract exists. Not wired                                                             |
| Flashcards                                                    | `src/features/flashcards/*`                                                                                  | none                                                                                                            | **Missing**                                                                            |
| AI Tutor                                                      | `src/features/ai-tutor/*`                                                                                    | `POST ai/ask` (RAG with citations)                                                                              | Contract exists. Not wired                                                             |
| Live Recording                                                | `src/features/live-recording/components/RecordingWorkspace.tsx`                                              | `live-sessions` (create, `{action}`: warmup, chunk, annotations, stop), `ai/transcribe`                         | Contract exists. The microphone capture is real; streaming to the backend is not wired |
| Presentation Coach (CV)                                       | `src/features/presentation-coach/*`                                                                          | none (`presenter-cv/` in the team repository is empty)                                                          | **Missing**. See [ai-cv-guide.md](ai-cv-guide.md)                                      |
| Favorites and Folders                                         | `src/features/favorites/*`, `src/features/folders/*`                                                         | none                                                                                                            | **Missing**                                                                            |
| Settings (preferences, notifications, security, subscription) | `src/features/settings/*`                                                                                    | only `auth/me` and `auth/plan`                                                                                  | Mostly **missing**                                                                     |

**Wiring rule for every module:**

- Add a typed method in `src/api/backend/client.ts`.
- Add a server-only BFF handler. Never call the backend from the browser.
- Add the feature's own hook in `src/features/<module>/api/`.
- Render the existing loading, empty, error and unavailable states.
- If a request fails, never fall back to sample data.

## Route inventory (product routes, VERIFIED)

Each route also exists under `/en`.

- **Public:** `/`
- **Authentication:** `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`
- **Main sections:**
  - `/dashboard`
  - `/lectures`, `/lectures/record`, `/lectures/[lectureId]`
  - `/summaries`, `/summaries/[summaryId]`
  - `/notes`, `/notes/new`, `/notes/[noteId]`
  - `/questions`, `/questions/new`, `/questions/[setId]/quiz`
  - `/flashcards`, `/flashcards/new`, `/flashcards/[deckId]`, `/flashcards/[deckId]/study`
  - `/presentation-coach`, `/favorites`, `/folders`, `/folders/[folderId]`
- **Settings:** `/settings` with `/profile`, `/preferences`, `/notifications`, `/security`, `/subscription`
- **API:** `/api/auth/{login,logout,register,session,verify-email,resend-verification,forgot-password,reset-password}`
- **Dev only (404 in production):** `/dev/*` and `/dev/fixtures/*`.
