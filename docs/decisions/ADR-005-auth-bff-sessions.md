# ADR-005 — Authentication BFF and server-side sessions

- **Status:** **Approved for DEVELOPMENT ONLY** (owner, 2026-12-01). Production Authentication
  stays **blocked** (`AUTHENTICATION_AVAILABLE = false`; the BFF is disabled in production) until
  every blocker below is resolved and verified.
- **Implemented:** PR #91 (`a3b0f39`), PR #92 (`68ef02c`), PR #93 (`aaf710d`).
- **Date:** 2026-11-30
- **Source:** backend Auth v1 at commit `abb0713`
  ([CONTRACT.md](../api/backend/v1-auth-2026-11-30/CONTRACT.md)); PR #84's proposal
  (`AUTH-BFF-ARCHITECTURE.md`, not merged); Next.js 16 docs (`cookies`, route handlers).

## Production blockers (open)

1. Refresh-token revocation on logout, and rotation (old refresh token revoked on refresh): backend B-3 and B-4.
2. Shared-IP rate limiting behind the BFF: backend B-5, or a per-client limiter behind a trusted proxy.
3. Session replay after logout (a copied cookie): it depends on 1, or on a server-side revocation list.
4. Stable HTTPS hosting and live integration tests against it: backend B-1, B-2 and B-12.
5. An independent security review before any production release.

## D-02 amendment: development-only Sign out (owner, 2026-12-02)

- **Change:** D-02 and D-S6 ("no logout") are relaxed for **development only**.
- **Design basis:** the approved Figma `User Menu` (`2236:813`) has a divider followed by
  "تسجيل الخروج" in Coral Pulse.
- **Behaviour:**
  - The item appears only while the BFF is enabled and fully configured. It never appears in
    production, and never while the BFF is misconfigured.
  - Selecting it posts to `POST /api/auth/logout`. The BFF clears the cookie even when the
    backend logout fails.
  - The browser fully reloads the localized Login page only when the BFF confirms with
    `200 { ok: true }`. If the BFF is unreachable, rejects the request or fails, the cookie may
    still be valid: the user stays on the page, still signed in, and can try again. No sign-out is
    reported, and no client-side cookie clearing is attempted, since the cookie is `HttpOnly`.
    The shared Error toast shows the owner-approved copy (2026-12-03): Arabic
    "تعذّر تسجيل الخروج. حاول مرة أخرى.", English "Couldn't sign you out. Please try again."
- **Not included:** the Figma prototype does not link the menu item to
  `Account / Logout Confirmation` (`2462:1490`), so no confirmation dialog is added.
- **Still open:** Sign out does not revoke the refresh token on the server, so blockers 1 and 3
  above stay open.

## User menu account header (development only, 2026-12-03)

- **What it shows:** the Figma `Account` header in `User Menu` `2236:813`, made of the Avatar
  (initials), the name and the role.
- **Where the data comes from:** `GET /api/auth/session` now returns
  `{ authenticated, role, name }`. The handler calls backend `me` server-side with the access
  token. The name is `full_name`, and the role from `me` is authoritative. The response never
  carries a token, the email or the user id.
- **When `me` fails:**
  - 401: the session is cleared.
  - An outage: the user stays signed in, with no name. The header shows only with a name.
- **Display only:** route protection still decides on the sealed cookie.
- **Role line:** the backend has no department, so the second line is the role alone (owner
  decision, 2026-12-04). Approved labels: Arabic "طالب" and "مشرف"; English "Student" and "Admin".
  Only an exact `student` or `admin` from `me` is shown. An unknown role, or no `me` answer, gives
  `role: null`, and the line is hidden. Authorization does not use this view: an unknown role still
  fails closed to the least privilege in the sealed session.
- **Avatar:** initials until the backend provides an avatar URL (owner decision, 2026-12-04). The
  compact trigger is unchanged.

## Decision

The browser never holds a backend token. Next.js route handlers under `/api/auth/*` (the BFF) call
the backend, and they keep the tokens in one encrypted `HttpOnly` cookie.

| Topic           | Decision                                                                                                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints       | `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/session`                                                                                                                         |
| Availability    | 404 unless every condition holds: app env is not `production`; `MUNSIT_AUTH_BFF=enabled`; backend URL set; session secret set                                                                                               |
| Cookie          | `__Host-munsit_session`; `HttpOnly`; `Secure`; `SameSite=Lax`; `Path=/`; no `Domain`; `Max-Age` = time left in the session                                                                                                  |
| Contents        | Access and refresh tokens, access expiry, absolute session expiry, `role`, user `id`. Never readable by scripts                                                                                                             |
| Encryption      | AES-256-GCM (`node:crypto`). Key = HKDF-SHA256 of `MUNSIT_SESSION_SECRET` (32 bytes or more). Random 96-bit IV; the version and cookie name are authenticated data. Tampered or old-format cookies are rejected and cleared |
| CSRF            | `SameSite=Lax`. Every POST also requires an `Origin` header equal to `MUNSIT_PUBLIC_ORIGIN` (a missing `Origin` is rejected), `Sec-Fetch-Site` of `same-origin` when present, and `Content-Type: application/json`          |
| Login           | Validate the body → backend `login` → backend `me` → write a **new** cookie, replacing any old one (no fixation). The response holds no token                                                                               |
| Refresh         | When the access token has less than 60 s left, `GET /api/auth/session` calls backend `refresh` and re-seals the cookie. A failed refresh clears the session                                                                 |
| Expiry          | Absolute: 7 days from login (the refresh lifetime), **never extended by refresh**. Access: `expires_in` from the backend                                                                                                    |
| Logout          | Same-origin check → backend `logout` with the access token (best effort; it never blocks) → the cookie is always cleared                                                                                                    |
| Roles           | `student` or `admin` from the backend. An unknown role gets no admin rights. `authorize()` maps a role and a route access level (D-08-6) to allow, sign-in or forbidden                                                     |
| Browser storage | None. No token in `localStorage`, `sessionStorage`, readable cookies or JavaScript                                                                                                                                          |
| Logging         | No token, credential, email or backend message is logged                                                                                                                                                                    |

## What the backend does NOT guarantee (verified in source, `abb0713`)

- **Logout revokes the access token only.** The refresh token in the cookie is discarded by the
  BFF, but if it was copied it stays valid for up to 7 days. A backend fix is needed: revoke the
  refresh token on logout.
- **Refresh does not revoke the previous refresh token.** Rotation is therefore not enforced, and
  replay of an old refresh token is not detected.
- **Rate limits are per client IP (5/minute)** on login and register. Behind the BFF every user
  shares the server's IP, so the backend must trust a forwarded client IP from the BFF or exempt it.
- **Unverified accounts get 403 on login.** There is no designed UI for that state or for OTP
  entry (I-03).

## Independent security review (2026-11-30)

The review was read-only and found no Critical or High issues. Its findings and how each was
handled:

| Finding                                                                                                                   | Status                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Medium: the request body was buffered before the 4 KB check (chunked bodies have no Content-Length)                       | **Fixed:** the body is read from the stream and reading stops past 4 KB                                    |
| Plausible: a build that forgot `NEXT_PUBLIC_APP_ENV` defaults to development and could enable the BFF                     | **Fixed:** the BFF also requires `NEXT_PUBLIC_APP_ENV` to be set explicitly to `development` or `test`     |
| Medium: the backend's per-IP limit (5/min) is shared by every BFF user, so one client can lock out login                  | **Open, production blocker:** needs backend B-5, or a per-client limiter in the BFF behind a trusted proxy |
| Low: a copied sealed cookie can still be used after logout; its refresh token can bring the session back for up to 7 days | **Open, production blocker:** needs backend B-3, or a server-side list of revoked sessions                 |
| Plausible: during a backend outage, `/session` may report `authenticated` with an expired access token                    | Accepted for now. A future route guard must not treat that view as proof of a valid token                  |

## Alternatives considered

- **`jose` JWE (PR #84 proposal):** the same security, but it adds a new dependency. Rejected for
  now: `node:crypto` AES-GCM needs no dependency approval.
- **Server Actions:** they fit the adapter shape, but Next's built-in check lets a request with no
  `Origin` through. Route handlers make the Origin and Content-Type checks explicit and testable,
  and they return 404 when disabled.
- **Server-side session store (Redis or a database):** it would allow instant revocation, but it
  needs infrastructure the project does not have. Reconsider before production.

## Consequences

- **Safari on `http://localhost`:** `Secure` cookies are not stored there, so development testing
  of the BFF uses Chromium or Firefox. Real Safari is a release-readiness item.
- **Production prerequisites:**
  - owner approval of this ADR;
  - the backend fixes above;
  - a stable HTTPS backend URL;
  - a security review.
