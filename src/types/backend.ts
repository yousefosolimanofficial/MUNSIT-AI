/*
 * Munsit Backend API types — Auth v1 (`/api/v1/auth/*`).
 *
 * Source of truth: the backend source at `ysalama4625-ship-it/Munsit-backend` commit `abb0713`
 * (2026-11-30), files `app/routers/main.py` and `app/routers/auth.py` (Pydantic models and route
 * handlers), read on 2026-11-30. There is no published OpenAPI document for this version and the
 * live server was not reachable: these shapes are VERIFIED AGAINST SOURCE, NOT AGAINST A RUNNING
 * SERVER (docs/api/backend/v1-auth-2026-11-30/CONTRACT.md).
 *
 * Field names are the backend's, unchanged. Do not add fields the source does not declare.
 */

/** `UserCreate`: body of `POST /register` (JSON). The backend enforces the password policy. */
export interface BackendUserCreate {
  readonly full_name: string;
  readonly email: string;
  readonly password: string;
}

/** `RegisterResponse`: `POST /register` 201. The account is created unverified. */
export interface BackendRegisterResponse {
  readonly message: string;
  readonly email: string;
}

/** `VerifyEmailRequest`: body of `POST /verify-email`. `otp` is the 6-digit emailed code. */
export interface BackendVerifyEmailRequest {
  readonly email: string;
  readonly otp: string;
}

/** `ResendVerificationRequest` and `ForgotPasswordRequest`: a body with only the email. */
export interface BackendEmailRequest {
  readonly email: string;
}

/** `ResetPasswordRequest`: body of `POST /reset-password` (OTP-based, not a link token). */
export interface BackendResetPasswordRequest {
  readonly email: string;
  /** Exactly 6 characters. */
  readonly otp: string;
  /** At least 8 characters; upper case, lower case and a digit (backend-enforced). */
  readonly new_password: string;
}

/** `MessageResponse`: verify-email, resend-verification, forgot, reset and logout 200 bodies. */
export interface BackendMessageResponse {
  readonly message: string;
}

/**
 * Body of `POST /login` (`application/x-www-form-urlencoded`, OAuth2 password form). `username`
 * carries the email. A JSON body is rejected.
 */
export interface BackendLoginForm {
  readonly username: string;
  readonly password: string;
}

/** `RefreshTokenRequest`: body of `POST /refresh`. */
export interface BackendRefreshRequest {
  readonly refresh_token: string;
}

/**
 * `Token`: `POST /login` and `POST /refresh` 200. Bearer JWTs (HS256): access 30 minutes
 * (`expires_in` 1800), refresh 7 days. Never sent to the browser or stored in browser storage.
 */
export interface BackendToken {
  readonly access_token: string;
  readonly refresh_token: string;
  readonly token_type: string;
  /** Access-token lifetime in seconds. */
  readonly expires_in: number;
  readonly role: string;
}

/** `UserResponse`: `GET /me` and `PATCH /me` 200. */
export interface BackendUserResponse {
  readonly id: number;
  readonly full_name: string;
  readonly email: string;
  readonly is_verified: boolean;
  /** "student" by default; "admin" for administrators. */
  readonly role: string;
}

/** `UpdateProfileRequest`: body of `PATCH /me`. `new_password` requires `current_password`. */
export interface BackendUpdateProfileRequest {
  /** At least 2 characters. */
  readonly full_name?: string;
  readonly current_password?: string;
  readonly new_password?: string;
}

/**
 * Error codes the backend's exception handlers emit (`main.py`). They are derived from the HTTP
 * status, not from the cause: the same code covers several situations (for example
 * `BAD_REQUEST` for a verified duplicate email and for a wrong OTP).
 */
export const BACKEND_ERROR_CODES = [
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMIT_EXCEEDED",
  "INTERNAL_SERVER_ERROR",
  "VALIDATION_ERROR",
  "API_ERROR",
  // Planned distinct codes (interim contract confirmed by the owner, 2026-12-05). NOT assumed to be
  // deployed: they are only recognised when a response carries them, and every caller also handles
  // the current generic codes above.
  "EMAIL_NOT_VERIFIED",
  "OTP_INVALID",
  "OTP_EXPIRED",
  "OTP_NOT_REQUESTED",
  "OTP_ATTEMPTS_EXCEEDED",
  // Backend v2 documented codes (MUNSIT_API_Reference_v2, 2026-12-07): DOCUMENTED / NOT
  // SOURCE-VERIFIED / NOT LIVE-TESTED. Recognised only when a response carries them; callers keep
  // the status-based fallbacks above.
  "INVALID_OTP",
  "OTP_COOLDOWN",
  "EMAIL_EXISTS",
  "INVALID_CREDENTIALS",
  "INVALID_CURRENT_PASSWORD",
] as const;
export type BackendErrorCode = (typeof BACKEND_ERROR_CODES)[number];

/** Error envelope for every handled error (HTTPException, request validation, rate limit). */
export interface BackendErrorEnvelope {
  readonly success: false;
  readonly error_code: string;
  /** Arabic text written by the backend. Never shown to users or logged by the frontend. */
  readonly message: string;
}
