import type { AuthFailure } from "@/types/auth";

/*
 * Message keys for Authentication results (Phase 08 Increment 1). Schemas and adapters produce
 * keys, never strings; components resolve them through `auth.json` (D-08-5: copy only in message
 * files). Keys are relative to the `auth` namespace.
 */

export type AuthOperation = "login" | "register" | "forgot" | "reset";

/**
 * The form-level message for a failed operation, or `null` when the failure is shown as a view
 * instead of a message (the Invalid and Expired reset-link views).
 *
 * `unavailable` uses the owner-approved, operation-specific wording (2026-11-23); it never says
 * that the credentials are wrong (risk R08-1).
 */
export function failureMessageKey(operation: AuthOperation, failure: AuthFailure): string | null {
  switch (failure) {
    case "unavailable":
      return `errors.unavailable.${operation}`;
    case "invalid-credentials":
      return "errors.invalidCredentials";
    case "rejected":
      return `errors.failed.${operation}`;
    case "invalid-link":
    case "expired-link":
      return null;
    case "email-not-verified":
      // Login only (Phase 21 A1). Other operations never receive it; if one did, it fails closed
      // with that operation's "unavailable" wording.
      return operation === "login" ? "errors.emailNotVerified" : `errors.unavailable.${operation}`;
    case "rate-limited":
      return "errors.rateLimited";
    case "invalid-code":
      return "errors.invalidCode";
    case "password-rejected":
      // The backend policy equals the UI rules (CONTRACT.md §2): the existing rules message.
      return "validation.passwordRules";
    case "no-context":
      // Reset only: the page sends the user back to Forgot Password. Elsewhere it fails closed.
      return `errors.unavailable.${operation}`;
  }
}
