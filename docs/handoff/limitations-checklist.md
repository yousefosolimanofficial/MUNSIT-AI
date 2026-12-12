# Known limitations and integration checklist

## Limitations (VERIFIED)

- **Not production-ready.**
  - Authentication is off in product builds (`AUTHENTICATION_AVAILABLE = false`).
  - The auth BFF works only when `MUNSIT_AUTH_BFF=enabled`, and only in development.
- **ADR-006 is Proposed.** It covers refresh-token concurrency under strict rotation. Two issues are open:
  - B-5: the backend sees rate limits from the BFF's IP address, not the user's.
  - B-9: registration reveals whether an account already exists.
- Most modules have no backend contract. Their product routes show unavailable or empty states. See [integration-matrix.md](integration-matrix.md).
- **Open QA items** (`docs/phases/demo-readiness-qa.md`):
  - DQ-2: 8 px overflow at 320 px on a dev fixture.
  - DQ-3: an intermittent hydration warning in a dev gallery test.
  - W-1: a WebKit e2e test marked fixme.
- **Visual design is frozen.** The open polish items are recorded in the PP-02 to PP-04 backlog.

## Security limits (keep them as they are)

- Never commit `.env*` files except `.env.example`.
- Only `NEXT_PUBLIC_*` variables reach the browser, and they never hold secrets.
- Backend tokens live only in the sealed HttpOnly cookie. The browser never receives them.
- Sanitize AI output and notes before rendering them.
- Never log tokens or personal data.
- Production needs https for the backend URL.

## Integration checklist (per module)

- [ ] The backend team publishes or confirms the endpoint and response schema (source-verified).
- [ ] Add the typed method in `src/api/backend/client.ts`, with a runtime guard and a unit test.
- [ ] Add a server-only BFF handler and route. Requests are same-origin and authorized.
- [ ] Add the feature hook in `src/features/<module>/api/`.
- [ ] Render the states: loading, empty, success, processing, failed, 401, 403, 503 and no results, plus retry.
- [ ] No sample-data fallback anywhere.
- [ ] Add e2e coverage with a mocked backend at the network layer (tests only).
- [ ] Run all gates (typecheck, lint, format, unit, build, e2e).
- [ ] Update this matrix and `docs/PROGRESS.md`.

## Remaining work per team

- **Backend:**
  - Upload-role decision.
  - Asynchronous processing jobs.
  - Summary, flashcard, note, favorite, folder and dashboard contracts.
  - The complete list of error codes.
  - Fixes for B-5 and B-9.
- **AI:** confirm the response schemas for ask, transcribe and quiz, the audio chunk format, and the lecture-scope parameter.
- **CV:** define the Presentation Coach contract (see [ai-cv-guide.md](ai-cv-guide.md)).
- **Frontend (after exams):** wire the modules in matrix order, decide whether to enable authentication in production, and do the PP-02 to PP-04 polish.
