# Backend API v2 (2026-12-07): Authentication contract notes

**Status: DOCUMENTED / NOT SOURCE-VERIFIED / NOT LIVE-TESTED.**

Source: `MUNSIT_API_Reference_v2.pdf` (11 pages, dated 2026-12-07; received by the owner, not
committed). It describes 45 endpoints under `/api/v1`, served by a Python `http.server` backend
with SQLite and random tokens stored in the database. It states it matches "main (PR #8)" of the
backend repository; **no commit SHA or OpenAPI file was supplied**.

This is a different implementation from the FastAPI/JWT backend verified at `abb0713`
([v1 contract](../v1-auth-2026-11-30/CONTRACT.md)). **No v1 source verification carries over.**

## Authentication, as documented

| Topic              | Documented behaviour                                                                                                                                                                                                                                                                                      | BFF status (PR A, mock-tested)                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Error envelope     | `{ success: false, error_code, message }`; the message is Arabic UI text                                                                                                                                                                                                                                  | Status and `error_code` decide; the message is never read                      |
| Codes              | `VALIDATION_ERROR` 422 · `UNAUTHORIZED` 401 · `INVALID_CREDENTIALS` 401 · `EMAIL_NOT_VERIFIED` 403 · `FORBIDDEN` 403 · `EMAIL_EXISTS` 409 · `INVALID_OTP` 400 · `INVALID_CURRENT_PASSWORD` 400 · `OTP_ATTEMPTS_EXCEEDED` 429 · `OTP_COOLDOWN` 429 (Retry-After) · `RATE_LIMIT_EXCEEDED` 429 (Retry-After) | Recognised; unknown codes fall back to the status                              |
| OTP                | 6 digits (100000–999999), valid 15 min, stored hashed; a new code cancels the old one and resets attempts; 5 wrong attempts cancel it; 60 s between codes                                                                                                                                                 | Compatible (the BFF accepts any 6 ASCII digits; the backend rejects the rest)  |
| Register           | 201 `{message, email}`; 409 `EMAIL_EXISTS`                                                                                                                                                                                                                                                                | 409 `EMAIL_EXISTS` → `email-exists` (fixed in PR A)                            |
| Verify             | 200 (also when already verified); 400 `INVALID_OTP` (also for an unknown email); 429 `OTP_ATTEMPTS_EXCEEDED`                                                                                                                                                                                              | Compatible                                                                     |
| Resend             | 200 (also for an unknown email); 429 `OTP_COOLDOWN` / `RATE_LIMIT_EXCEEDED`                                                                                                                                                                                                                               | Client method only; BFF route and UI are increment A2                          |
| Login              | JSON or form; 200 `TokenPair` (adds `role`); 401 `INVALID_CREDENTIALS`; 403 `EMAIL_NOT_VERIFIED`                                                                                                                                                                                                          | Compatible (form)                                                              |
| Refresh            | `{refresh_token}` → new pair; the old refresh token is **revoked immediately**                                                                                                                                                                                                                            | Concurrency risk: [ADR-006](../../../decisions/ADR-006-refresh-concurrency.md) |
| Logout             | Bearer required; optional `{refresh_token}`; "always 200"; revokes access and refresh                                                                                                                                                                                                                     | Sends both, server-to-server (PR A); local cookie cleared on any outcome       |
| Forgot / Reset     | Forgot 200 for any email, 429 `OTP_COOLDOWN`; reset 400 `INVALID_OTP`; a successful reset signs out every session                                                                                                                                                                                         | Compatible                                                                     |
| `PATCH /me`        | A password change signs out the other sessions                                                                                                                                                                                                                                                            | Not used by the BFF yet                                                        |
| Tokens             | Access 3600 s, refresh 7 days, opaque (not JWT)                                                                                                                                                                                                                                                           | Compatible (`expires_in` only)                                                 |
| Rate limits        | Per IP per minute: login 10, register 5, verify 10, resend 5, forgot 5, reset 10, refresh 30                                                                                                                                                                                                              | **B-5 open**: every user reaches the backend from the BFF's IP                 |
| Local OTP exposure | Without SMTP the code is appended to `message` unless `MUNSIT_EXPOSE_OTP=0`, which is required on any shared server                                                                                                                                                                                       | The BFF never forwards messages                                                |

## Account enumeration

- Recovery, resend and verify are documented as neutral (200 or `INVALID_OTP`).
- **Register still reveals that an account exists** (409 `EMAIL_EXISTS`). The frontend cannot
  remove this; only the backend can (for example, always 201 and an email to the owner). Response
  timing is not addressed.
- **BFF mitigation (PR #119):** every duplicate-account answer (v2 409 `EMAIL_EXISTS`, v1 400,
  v1 bare 409) gives one byte-identical public response (`rejected` / `email-exists`), so the
  browser never learns whether an existing account is verified. This does **not** protect against
  backend timing differences or the existence signal itself. B-9 stays open.

Open questions: [BACKEND-HANDOFF.md](../v1-auth-2026-11-30/BACKEND-HANDOFF.md) §v2.
