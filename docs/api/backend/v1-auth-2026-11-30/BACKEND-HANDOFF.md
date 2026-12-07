# Backend dependencies for Authentication integration (2026-11-30)

For the Backend team. Each item blocks live (not mock) integration or production. The source
reference is backend commit `abb0713` ([CONTRACT.md](CONTRACT.md)).

| #    | Needed from the Backend team                                                                                                                                                                                                                                                         | Why                                                                                     | Blocks                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------ |
| B-1  | **A stable HTTPS base URL** for development and testing. A Codespace URL changes and sleeps                                                                                                                                                                                          | The BFF reads it from `MUNSIT_API_BASE_URL`; https is required outside localhost        | All live testing         |
| B-2  | **The published OpenAPI document** for Auth v1 (`/openapi.json` from the running server, committed or shared)                                                                                                                                                                        | The frontend verified the source code, not a running server                             | Contract sign-off        |
| B-3  | **Revoke the refresh token on logout.** Today only the access token is blacklisted, so a copied refresh token works for 7 days                                                                                                                                                       | Logout must end the session everywhere                                                  | Production               |
| B-4  | **Refresh rotation:** blacklist the old refresh token when `/refresh` issues a new one, and confirm the intended reuse policy                                                                                                                                                        | Detects and stops replay of a stolen refresh token                                      | Production               |
| B-5  | **Rate limiting behind the BFF.** `slowapi` keys on the direct client IP, so every user arrives from the BFF's IP: 5 logins per minute for everyone. Trust `X-Forwarded-For` from the BFF only, or key on the account                                                                | Without it, real users are locked out                                                   | Production, load testing |
| B-6  | **OTP details for the UI:** code length (6 digits?), validity (10 min), attempts (5), resend cooldown (60 s) as a stable contract; and what verify returns after the limit                                                                                                           | A verification screen needs exact rules. **There is no Figma design for it yet** (I-03) | Registration end-to-end  |
| B-7  | **Distinct error codes per cause.** `error_code` is derived from the status (400 covers duplicate email, wrong OTP and expired OTP). Proposed: `EMAIL_EXISTS`, `EMAIL_NOT_VERIFIED`, `INVALID_CREDENTIALS`, `OTP_INVALID`, `OTP_EXPIRED`, `OTP_ATTEMPTS_EXCEEDED`, `RESEND_COOLDOWN` | The UI must not parse Arabic message text                                               | Precise UI messages      |
| B-8  | **Password-reset model.** The backend uses an emailed OTP (`email` + `otp` + `new_password`); the approved Reset UI expects a link token (Invalid and Expired link views). Agree on one model                                                                                        | Resolved 2026-12-05: the frontend adopts the OTP model (Phase 21 A3)                    | Recovery integration     |
| B-9  | **Account enumeration.** Forgot, resend and verify answer 404 for an unknown email, and register distinguishes verified (400) from unverified (409) duplicates                                                                                                                       | Lets anyone test which emails have accounts                                             | Production (security)    |
| B-10 | **`SECRET_KEY` fallback.** `main.py` falls back to a hard-coded default when `SECRET_KEY` is unset. Fail at startup instead                                                                                                                                                          | With the default, anyone could mint valid tokens                                        | Production (security)    |
| B-11 | **Register when the email fails.** The account is committed before the OTP email is sent; an SMTP error returns 500 but leaves an unverified account (later 409)                                                                                                                     | The user sees "unavailable", and then a conflict on retry                               | Registration reliability |
| B-12 | **Test accounts:** one verified student and one verified admin on the development server, with credentials shared privately (never in the repo)                                                                                                                                      | Login and role tests without creating real inboxes                                      | Live tests               |
| B-13 | **Server-to-server CORS is not needed.** The browser never calls the backend; only the BFF does. `ALLOWED_ORIGINS` can stay restrictive                                                                                                                                              | Information                                                                             | —                        |

## v2 (API Reference v2, 2026-12-07): status and questions

The v2 document is **DOCUMENTED / NOT SOURCE-VERIFIED / NOT LIVE-TESTED** ([v2 notes](../v2-2026-12-07/CONTRACT.md)).
No item above is resolved by documentation alone.

| #    | v2 documentation                                                                       | Status                             |
| ---- | -------------------------------------------------------------------------------------- | ---------------------------------- |
| B-1  | Only a temporary tunnel from a laptop; stable HTTPS listed as missing                  | Open                               |
| B-2  | `/openapi.json` exists; not supplied; no commit SHA                                    | Open                               |
| B-3  | Logout revokes access and refresh (refresh token in the body)                          | Documented; BFF sends it; untested |
| B-4  | Refresh revokes the old token immediately; concurrency policy not documented           | Documented; see ADR-006            |
| B-5  | Rate limits are per IP                                                                 | Open                               |
| B-6  | 6 digits, 15 min, 5 attempts, 60 s cooldown                                            | Documented; untested               |
| B-7  | Distinct codes (`INVALID_OTP`, `OTP_COOLDOWN`, …; no separate expired code)            | Documented; BFF aligned            |
| B-9  | Recovery neutral; register 409 `EMAIL_EXISTS` still reveals existence                  | Partially documented; open         |
| B-10 | Opaque random tokens; signing-key fallback not described                               | Needs confirmation                 |
| B-11 | Not described                                                                          | Open                               |
| B-12 | No test accounts; default accounts must have their passwords changed on public servers | Open                               |

Questions for the Backend team:

- **Q-1** The exact commit SHA or tag for "main (PR #8)", and the matching `docs/openapi.json`.
- **Q-2** A stable HTTPS integration URL and who operates it.
- **Q-3** The refresh reuse policy: grace window, reuse detection, and the result of a second use
  within seconds (ADR-006). Is the rotated pair idempotent within a window?
- **Q-4** Logout with an **expired** access token and a valid `refresh_token`: is the refresh token
  still revoked, and is the answer 200?
- **Q-5** Is login's 403 `EMAIL_NOT_VERIFIED` returned only after the password check?
- **Q-6** Equal timing for existing and unknown emails on register, forgot and resend; any plan to
  make register neutral?
- **Q-7** Rate limiting behind the BFF: trust `X-Forwarded-For` from the BFF only, or key on the
  account.
- **Q-8** Does forgot return `OTP_COOLDOWN` like resend, and is `Retry-After` always in seconds?
- **Q-9** A safe test OTP procedure for shared environments (`MUNSIT_EXPOSE_OTP` must stay 0).
- **Q-10** One student and one admin test account, shared privately, never in a repository; removal
  of the default accounts.
- **Q-11** Is the account rolled back when the verification email fails to send?
- **Q-12** Response schemas for Academic, Storage, AI, Quiz and Live, and the student enrollment
  model. Dashboard and Lecture Management contracts stay open.
