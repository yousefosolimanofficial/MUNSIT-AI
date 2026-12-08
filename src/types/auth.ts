/*
 * Authentication domain types (Phase 08 Increment 1).
 *
 * Provider-agnostic: the provider, session model, token storage and route protection are gate
 * D-02 (Roadmap §5) and are not decided. Phase 08 is UI only (plan §1, D-08-4): no account, no
 * session, no stored credential and no endpoint. The functional integration is Phase 21.
 */

/** Why an Authentication operation did not succeed. The UI maps each one to a message key. */
export type AuthFailure =
  /** Authentication is not available yet (Phase 08 placeholder adapter). */
  | "unavailable"
  /** Sign-in rejected for the email and password given. */
  | "invalid-credentials"
  /** The operation failed for another reason (Register, Forgot, Reset "Failed" states). */
  | "rejected"
  /**
   * Legacy link-based reset states (Phase 08). The OTP recovery journey (Phase 21 A3) never produces
   * them; they stay reachable only through the development preview.
   */
  | "invalid-link"
  | "expired-link"
  /** Sign-in refused because the email is not verified yet (Phase 21 A1, EV-8). */
  | "email-not-verified"
  /** Too many requests or attempts (Phase 21 A3: Forgot 429, Reset attempt limit). */
  | "rate-limited"
  /** Reset: the code is wrong, expired or was never requested (one state; Phase 21 A3). */
  | "invalid-code"
  /** Reset: the backend refused the new password (422, password policy; Phase 21 A3). */
  | "password-rejected"
  /** Reset: no usable reset context; the user must request a code again (Phase 21 A3). */
  | "no-context";

/**
 * Result of submitting a verification code (Phase 21 A1). Invalid, expired and "not requested"
 * codes share one state: the approved copy covers them together and no other text is invented.
 */
export type VerifyEmailOutcome =
  | "verified"
  | "invalid-code"
  | "rate-limited"
  /** No usable verification context: the page shows the fallback form. */
  | "no-context"
  | "unavailable";

/**
 * Resend Verification (Phase 21 A2). `resent` means only that the request was accepted: it never
 * claims delivery and never reveals whether an account exists (EV-15).
 */
export type ResendVerificationOutcome =
  | "resent"
  | "rate-limited"
  /** No usable verification context: the page shows the fallback form. */
  | "no-context"
  | "unavailable";

export type AuthResult =
  { readonly ok: true } | { readonly ok: false; readonly failure: AuthFailure };

/**
 * The signed-in session. Its real shape is owned by D-02; Phase 08 never has one, so every
 * adapter in Phase 08 returns `null`.
 */
export type AuthSession = { readonly userId: string } | null;

/**
 * Route protection contract (D-08-6, owner 2026-11-23): types and documentation only.
 *
 * - `public`: anyone (the Landing).
 * - `guest-only`: meant for signed-out users (the `(auth)` route group).
 * - `protected`: requires a session (the `(app)` and `(focus)` route groups).
 *
 * No guard enforces this in Phase 08 and nothing redirects: the functional guard is a later
 * integration dependency, built with a real adapter after D-02.
 */
export type RouteAccess = "public" | "guest-only" | "protected";

/** The intended access level of each route group (contract only; not enforced). */
export const ROUTE_ACCESS = {
  public: "public",
  auth: "guest-only",
  app: "protected",
  focus: "protected",
} as const satisfies Record<string, RouteAccess>;
