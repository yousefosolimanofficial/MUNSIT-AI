# ADR-006: Refresh-token concurrency under rotation

- **Status:** **Proposed, assessment only** (2026-12-08). Nothing in this ADR is implemented or
  production-ready. A solution is chosen only after the backend confirms its reuse policy and the
  deployment topology is known.
- **Context source:** Backend API Reference v2 (2026-12-07): DOCUMENTED / NOT SOURCE-VERIFIED /
  NOT LIVE-TESTED ([v2 contract notes](../api/backend/v2-2026-12-07/CONTRACT.md)).
  [ADR-005](ADR-005-auth-bff-sessions.md) (BFF sealed-cookie sessions).

## Problem

v2 documents that `/auth/refresh` issues a new pair and **revokes the old refresh token
immediately** (B-4). The BFF keeps the tokens in one sealed `HttpOnly` cookie and has no shared
server state. Two BFF code paths refresh: `handleSession` and the route guard.

When the access token is due, two requests from the same browser (two tabs, or a page plus
`/api/auth/session`) carry the **same** cookie. Each one refreshes with the same refresh token:

1. The first refresh succeeds and its response writes a new cookie.
2. The second presents a revoked token, gets 401 and **clears the session**.
3. The browser keeps whichever `Set-Cookie` arrives last. If that is the loser's, the user is
   signed out even though a valid pair exists.

This is reproduced with mocks in `handlers.test.ts` ("documents the strict-rotation risk"). With
reuse **detection** (revoking the whole token family on reuse), the outcome is worse: the winner's
new pair is revoked too.

## Options

| Option                                     | What it does                                                                                                                                   | Covers                                                         | Limits                                                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| A. Strict rotation, no mitigation          | As documented                                                                                                                                  | Replay of a stolen token                                       | Parallel requests sign users out (above)                                                                           |
| B. Backend grace window                    | The old refresh token keeps working for a few seconds after rotation, returning the same new pair (idempotent) or a fresh one                  | Parallel requests across tabs and instances, with no BFF state | Needs a backend change; a short replay window; reuse detection must ignore in-window reuse                         |
| C. In-process single-flight                | One in-flight refresh per refresh token inside one BFF process; concurrent callers await it                                                    | Parallel requests reaching the **same** process                | **Not cross-instance**: serverless or multiple instances still race. Losers must still receive the winner's cookie |
| D. Cross-instance coordination             | A shared lock or token cache (e.g. Redis) keyed by session                                                                                     | All instances                                                  | New infrastructure and dependency, outside the approved stack today                                                |
| E. Proactive refresh plus tolerant failure | Refresh early from one path only; when a refresh gets 401 but the cookie in the request is already newer, keep the session and do not clear it | Reduces the window                                             | Cannot read a cookie written by a concurrent response; still racy                                                  |
| F. Reuse detection (backend)               | On reuse, revoke the family                                                                                                                    | Stolen-token replay                                            | Without B, C or D it turns every race into a forced sign-out                                                       |

## Failure handling, whatever is chosen

- A refresh **401** clears the session only when it cannot be a concurrency loser (needs B, or C
  plus D).
- A network or 5xx failure keeps the cookie for a later retry (current behaviour, A4).
- Logout and password reset must still end every session (v2 documents both).

## Recommendation

1. **Ask the backend for option B**: a short grace window (for example 10–30 s) in which the
   previous refresh token returns the same rotated pair. Reuse detection, if added, applies only
   outside the window. This is the only option that is safe across instances without new
   infrastructure.
2. **Add option C in the BFF later as an optimisation**, never as the safety guarantee, and only
   once the deployment topology is known (number of instances, serverless or not).
3. **Defer option D** unless the deployment has several instances **and** the backend refuses B.
4. Until then, do not claim refresh concurrency is solved. Authentication stays development-only
   (`AUTHENTICATION_AVAILABLE = false`).

## Open questions (BACKEND-HANDOFF Q-3, Q-4)

- Exact reuse policy: is there a grace window or reuse detection, and what happens on a second use?
- Is the rotated pair idempotent within a window?
- Deployment topology for the BFF (single Node process, multiple instances, serverless).
