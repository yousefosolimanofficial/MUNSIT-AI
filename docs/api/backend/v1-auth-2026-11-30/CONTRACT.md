# Munsit Backend — Auth v1 contract (verified against source, 2026-11-30)

> **Status: SOURCE-VERIFIED, NOT LIVE-VERIFIED.** The details come from reading the backend code.
> No stable server was reachable and no OpenAPI document was published for this version.
> Authentication stays disabled in production (`AUTHENTICATION_AVAILABLE = false`).

## 1. Source

| Item    | Value                                                                                                                                                          |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repo    | `ysalama4625-ship-it/Munsit-backend` (public), branch `main`                                                                                                   |
| Commit  | `abb0713` (2026-11-30T12:13Z), "Implement Auth v1 contract: refresh token, logout blacklist, …"                                                                |
| Files   | `app/routers/main.py` (models, register, verify, resend, login, me, error handlers), `app/routers/auth.py` (refresh, logout, forgot, reset, `PATCH /me`, RBAC) |
| OpenAPI | Not committed. FastAPI generates it at runtime (`/openapi.json`); it was not retrieved                                                                         |
| Live    | **Not verified.** The captured Codespace URL of 2026-11-26 is temporary (PR #84)                                                                               |

The previous capture (PR #84, `v1.0.0-2026-11-26`) describes an older server. It is superseded for
Auth and kept as history.

## 2. Endpoints (prefix `/api/v1/auth`)

| Method | Path                   | Request                                                         | Success                                                | Errors (status → `error_code`)                                                               |
| ------ | ---------------------- | --------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| POST   | `/register`            | JSON `{ full_name, email, password }`                           | **201** `{ message, email }` (unverified; OTP emailed) | 400 verified duplicate; 409 unverified duplicate; 422; 429 (5/min/IP); 500 email send failed |
| POST   | `/verify-email`        | JSON `{ email, otp }`                                           | 200 `{ message }` (also when already verified)         | 404 no user; 400 no active, expired or wrong OTP; 429 after 5 wrong attempts                 |
| POST   | `/resend-verification` | JSON `{ email }`                                                | 200 `{ message }`                                      | 404; 400 already verified; 429 within 60 s of the last code; 500 email send failed           |
| POST   | `/login`               | **form-urlencoded** `username` (email), `password`              | 200 `Token`                                            | 401 wrong credentials; **403 email not verified**; 422; 429 (5/min/IP)                       |
| POST   | `/refresh`             | JSON `{ refresh_token }`                                        | 200 `Token` (new access **and** new refresh token)     | 401 invalid, expired, wrong type or blacklisted                                              |
| POST   | `/logout`              | `Authorization: Bearer <access>`, no body                       | 200 `{ message }`                                      | 401 no token                                                                                 |
| GET    | `/me`                  | Bearer access token                                             | 200 `UserResponse`                                     | 401 missing, invalid, expired, revoked or refresh-type token                                 |
| PATCH  | `/me`                  | Bearer; JSON `{ full_name?, current_password?, new_password? }` | 200 `UserResponse`                                     | 400 wrong current password; 401; 422                                                         |
| POST   | `/forgot-password`     | JSON `{ email }`                                                | 200 `{ message }` (OTP emailed, 10 min)                | 404; 429 within 60 s; 500                                                                    |
| POST   | `/reset-password`      | JSON `{ email, otp (6), new_password }`                         | 200 `{ message }`                                      | 404; 400 no, expired or wrong OTP; 429 after 5 attempts; 422 password policy                 |

**Schemas:**

- `Token`: `{ access_token, refresh_token, token_type: "bearer", expires_in: 1800, role }`.
- `UserResponse`: `{ id: int, full_name, email, is_verified: bool, role: "student" | "admin" }`.

**Policies:**

- **Password policy (backend-enforced):** 8 or more characters, with an upper-case letter, a
  lower-case letter and a digit. This equals the Register UI rules.
- **Tokens:** HS256 JWTs. `sub` is the email, and the payload also carries `role`, `type`
  (`access` or `refresh`) and `exp`. Access tokens last 30 minutes; refresh tokens last 7 days.

## 3. Error envelope

Every handled error is `{ success: false, error_code, message }`. `message` is Arabic text that the
frontend never shows or logs.

`error_code` follows the **status**, not the cause:

| Status | `error_code`            |
| ------ | ----------------------- |
| 400    | `BAD_REQUEST`           |
| 401    | `UNAUTHORIZED`          |
| 403    | `FORBIDDEN`             |
| 404    | `NOT_FOUND`             |
| 409    | `CONFLICT`              |
| 422    | `VALIDATION_ERROR`      |
| 429    | `RATE_LIMIT_EXCEEDED`   |
| 500    | `INTERNAL_SERVER_ERROR` |
| other  | `API_ERROR`             |

Causes that share a status cannot be told apart by code. For example, a 400 can be a duplicate
email, an expired OTP or a wrong OTP.

## 4. Reported vs verified

| Topic                | Reported by the Backend team                                   | Verified in source (`abb0713`)                                                                                             |
| -------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 8 endpoints          | register, verify, resend, login, refresh, logout, me GET/PATCH | ✅ All present. **Also present:** `forgot-password`, `reset-password`                                                      |
| Access token 30 min  | yes                                                            | ✅ `ACCESS_TOKEN_EXPIRE_MINUTES = 30`, `expires_in = 1800`                                                                 |
| Refresh token 7 days | yes                                                            | ✅ `REFRESH_TOKEN_EXPIRE_DAYS = 7`                                                                                         |
| Revocation on logout | yes                                                            | ⚠️ **Partial.** Only the access token sent to `/logout` is blacklisted. **The refresh token stays valid for up to 7 days** |
| Refresh rotation     | not stated                                                     | ⚠️ A new refresh token is issued, but **the old one is not revoked**, so it stays reusable until it expires                |
| Login response       | access, refresh, expires_in, role                              | ✅ Plus `token_type: "bearer"`                                                                                             |
| Error format         | success, error_code, message                                   | ✅ The codes are status-derived (§3)                                                                                       |
| Login body           | not stated                                                     | Form-urlencoded (`username` = email); JSON is rejected                                                                     |
| Unverified login     | not stated                                                     | **403.** The UI has no designed state for it                                                                               |
| Rate limits          | not stated                                                     | Register and login: **5/minute per client IP**. Behind a BFF, all users share the server's IP                              |

## 5. Differences from the previous capture (PR #84, 2026-11-26)

| Item           | 2026-11-26 capture                     | Auth v1 (`abb0713`)                                         | Impact           |
| -------------- | -------------------------------------- | ----------------------------------------------------------- | ---------------- |
| Paths          | `/register`, `/login`, `/me`           | `/api/v1/auth/*`                                            | Breaking         |
| Register 201   | `UserResponse`                         | `{ message, email }` (OTP sent, unverified)                 | Breaking         |
| Login 200      | `{ access_token, token_type }`         | adds `refresh_token`, `expires_in`, `role`                  | Additive         |
| `UserResponse` | `{ id, full_name, email }`             | adds `is_verified`, `role`                                  | Additive         |
| Errors         | FastAPI `{ detail }` (string or array) | `{ success, error_code, message }`                          | Breaking         |
| New            | —                                      | verify, resend, refresh, logout, `PATCH /me`, forgot, reset | New              |
| Login gate     | —                                      | 403 until the email is verified                             | Needs the OTP UI |

## 6. Frontend consequences

- **Password reset:** it is OTP-based (`email` + `otp` + `new_password`). Owner decision
  2026-12-05: the frontend adopts this model (Phase 21 A3). Forgot and Reset go through the
  development BFF, and the email stays in a sealed reset-context cookie. The link views remain for
  the development preview only.
- **Email verification:** no OTP screen is designed (I-03). New accounts cannot sign in through
  the UI until one exists.
- **Duplicate email:** the 400 and 409 responses map to the existing Register "Failed" state
  (BC-7 still applies).
- **Rate limits:** the BFF must forward the client IP, or the backend must exempt or trust the BFF;
  see the handoff list.
