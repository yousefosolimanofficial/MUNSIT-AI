import type { AuthResult, AuthSession } from "@/types/auth";

/*
 * Authentication adapter boundary (Phase 08 Increment 1; Roadmap §3 `api/adapters`).
 *
 * Every Authentication form calls this interface and nothing else. A real adapter is written in
 * Phase 21 against the backend contract once gate D-02 is decided; until then only the placeholder
 * below exists.
 */

export interface SignInInput {
  readonly email: string;
  readonly password: string;
}

export interface RegisterInput {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

export interface PasswordResetRequestInput {
  readonly email: string;
}

/**
 * Reset with the emailed six-digit code (Phase 21 A3, owner decision: OTP recovery). The email is
 * not part of it: the BFF keeps it in the sealed reset context.
 */
export interface PasswordResetInput {
  /** Exactly six ASCII digits as a string; leading zeroes are part of it. */
  readonly otp: string;
  readonly password: string;
}

export interface AuthAdapter {
  signIn(input: SignInInput): Promise<AuthResult>;
  register(input: RegisterInput): Promise<AuthResult>;
  requestPasswordReset(input: PasswordResetRequestInput): Promise<AuthResult>;
  resetPassword(input: PasswordResetInput): Promise<AuthResult>;
  getSession(): Promise<AuthSession>;
}

const UNAVAILABLE: AuthResult = Object.freeze({ ok: false, failure: "unavailable" });

/**
 * Placeholder adapter (D-08-4, owner 2026-11-23): it fails closed.
 *
 * Every operation resolves to `unavailable` and `getSession()` resolves to `null`. It makes no
 * network request, reads and writes no storage or cookie, and ignores its input: no account,
 * session or credential can ever be created through it.
 */
export const placeholderAuthAdapter: AuthAdapter = Object.freeze({
  signIn: () => Promise.resolve(UNAVAILABLE),
  register: () => Promise.resolve(UNAVAILABLE),
  requestPasswordReset: () => Promise.resolve(UNAVAILABLE),
  resetPassword: () => Promise.resolve(UNAVAILABLE),
  getSession: () => Promise.resolve(null),
});
