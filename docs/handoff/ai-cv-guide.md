# AI and Computer Vision guide

## AI (team repository `ai-engine/`, reached through `backend/ai_bridge.py`, `quiz_bridge.py` and `live_bridge.py`)

| Capability                            | Verified endpoint                                                         | Frontend consumer               | Notes                                                             |
| ------------------------------------- | ------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------- |
| RAG question answering with citations | `POST ai/ask` (alias `ai/rag/ask`)                                        | `src/features/ai-tutor/*`       | Render citations with the shared sanitizer. Never render raw HTML |
| Transcription                         | `POST ai/transcribe` (base64), `stop-transcription`, `correct-transcript` | `src/features/live-recording/*` | Chunk size and audio format must be confirmed by the AI team      |
| Material processing and correction    | `POST ai/materials/{id}/process` and `/correct` (admin)                   | —                               | Synchronous; there is no job contract                             |
| PDF page extraction                   | `ai/lectures/{id}/extract`, `pages`, `pages/confirm`                      | lecture details                 |                                                                   |
| Important parts                       | `ai/lectures/{id}/important-parts`                                        | could back summaries            | Not a summary contract                                            |
| Quizzes                               | list, generate, grade, delete (admin)                                     | `src/features/question-bank/*`  |                                                                   |
| Engine status                         | `GET ai/status`                                                           | —                               | Use it for the "service unavailable" state                        |

The response schemas in `docs/openapi.json` must be confirmed against the source before typing. The frontend must not guess fields.

## Computer Vision (Presentation Coach)

**VERIFIED (frontend):**

- `src/features/presentation-coach/*` uses the real camera through `getUserMedia`, after explicit consent, entirely in the browser.
- Nothing is recorded or uploaded.
- Any metrics shown come from the dev fixture only (`coach.fixture.ts`, loaded on `/dev/*`).

**Missing (team repository):** `presenter-cv/` is empty, and the backend has no CV endpoints.

**PROPOSED contract for the CV team.** None of this exists yet:

- **Where analysis runs:** in the browser or on a server. A server needs a video or frame upload contract and a consent and storage policy.
- **Metrics:** names, units, ranges and thresholds, defined by the CV team.
- **Session lifecycle:** start, stream, stop and result, with error codes.
- **Data:** retention, deletion and ownership.

The frontend will not implement its own CV algorithms or invent metrics.
