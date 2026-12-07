import {
  BACKEND_ERROR_CODES,
  type BackendEmailRequest,
  type BackendErrorCode,
  type BackendLoginForm,
  type BackendMessageResponse,
  type BackendRegisterResponse,
  type BackendResetPasswordRequest,
  type BackendToken,
  type BackendUpdateProfileRequest,
  type BackendUserCreate,
  type BackendUserResponse,
  type BackendVerifyEmailRequest,
} from "@/types/backend";

/*
 * Typed client for the Munsit Backend Auth v1 API (`/api/v1/auth/*`), verified against the backend
 * source at commit `abb0713` (docs/api/backend/v1-auth-2026-11-30/CONTRACT.md). Live behaviour is
 * NOT verified: no stable server was reachable.
 *
 * SERVER-SIDE ONLY (the BFF route handlers). It:
 * - never reads or writes browser storage or cookies;
 * - never logs request bodies, responses, tokens or credentials;
 * - never exposes backend message text: callers get a normalized `BackendError`;
 * - applies one deadline to the whole exchange, body included;
 * - never retries (every operation here is either a mutation or token-bearing);
 * - refuses redirects (`redirect: "error"`), so a request can never be forwarded to another host.
 *
 * The base URL is injected (src/config/backend.ts reads it from the server environment).
 */

export type BackendErrorKind =
  /** 422 `VALIDATION_ERROR`: the backend rejected the body (format, password policy, OTP length). */
  | "validation"
  /** 400 `BAD_REQUEST`: meaning depends on the operation (see CONTRACT.md §3). */
  | "bad-request"
  /** 401 `UNAUTHORIZED`: wrong credentials, or a missing, invalid, expired or revoked token. */
  | "unauthorized"
  /** 403 `FORBIDDEN`: login with an unverified email, or a non-admin on an admin route. */
  | "forbidden"
  /** 404 `NOT_FOUND`: no account for the email (verify, resend, forgot, reset). */
  | "not-found"
  /** 409 `CONFLICT`: register with an email that exists but is not verified. */
  | "conflict"
  /** 429 `RATE_LIMIT_EXCEEDED`: rate limit, OTP cooldown or OTP attempt limit. */
  | "rate-limited"
  /** Any other 4xx. */
  | "rejected"
  /** 5xx (including a failed verification email after the account was created). */
  | "server"
  /** The request did not complete (DNS, TLS, connection, refused redirect). */
  | "network"
  /** No complete response within the timeout. */
  | "timeout"
  /** A 2xx body that does not match the contract. */
  | "unexpected";

export class BackendError extends Error {
  readonly kind: BackendErrorKind;
  readonly status: number | null;
  /** The backend `error_code` when it is one of the verified codes; otherwise `null`. */
  readonly code: BackendErrorCode | null;

  constructor(kind: BackendErrorKind, status: number | null, code: BackendErrorCode | null = null) {
    // The message holds only the kind and status: never a token, credential or backend text.
    super(`Backend request failed: ${kind}${status === null ? "" : ` (${status})`}`);
    this.name = "BackendError";
    this.kind = kind;
    this.status = status;
    this.code = code;
  }
}

export interface BackendClientConfig {
  /** Absolute http(s) base URL of the backend (the API root, without `/api/v1`). */
  readonly baseUrl: string;
  /** Deadline for one complete exchange, body included. Default 10 000 ms. */
  readonly timeoutMs?: number;
  /** Injected for tests. Default: the global `fetch`. */
  readonly fetch?: typeof fetch;
}

export interface BackendClient {
  register(body: BackendUserCreate): Promise<BackendRegisterResponse>;
  verifyEmail(body: BackendVerifyEmailRequest): Promise<BackendMessageResponse>;
  resendVerification(body: BackendEmailRequest): Promise<BackendMessageResponse>;
  login(form: BackendLoginForm): Promise<BackendToken>;
  refresh(refreshToken: string): Promise<BackendToken>;
  /**
   * Ends the backend session. Sends the access token as Bearer and, when given, the refresh token
   * in the JSON body (`{ refresh_token }`; Backend v2 documents that both are revoked; NOT
   * live-tested). Server-side only: the refresh token never reaches the browser.
   */
  logout(accessToken: string, refreshToken?: string): Promise<BackendMessageResponse>;
  me(accessToken: string): Promise<BackendUserResponse>;
  updateMe(accessToken: string, body: BackendUpdateProfileRequest): Promise<BackendUserResponse>;
  forgotPassword(body: BackendEmailRequest): Promise<BackendMessageResponse>;
  resetPassword(body: BackendResetPasswordRequest): Promise<BackendMessageResponse>;
}

const DEFAULT_TIMEOUT_MS = 10_000;

/** Paths relative to the base URL, so a base path is kept and nothing resolves to an app route. */
const PREFIX = "api/v1/auth/";
const PATHS = {
  register: `${PREFIX}register`,
  verifyEmail: `${PREFIX}verify-email`,
  resendVerification: `${PREFIX}resend-verification`,
  login: `${PREFIX}login`,
  refresh: `${PREFIX}refresh`,
  logout: `${PREFIX}logout`,
  me: `${PREFIX}me`,
  forgotPassword: `${PREFIX}forgot-password`,
  resetPassword: `${PREFIX}reset-password`,
} as const;
type BackendPath = (typeof PATHS)[keyof typeof PATHS];

const STATUS_KIND: Readonly<Record<number, BackendErrorKind>> = {
  400: "bad-request",
  401: "unauthorized",
  403: "forbidden",
  404: "not-found",
  409: "conflict",
  422: "validation",
  429: "rate-limited",
};

function statusKind(status: number): BackendErrorKind {
  return STATUS_KIND[status] ?? (status >= 500 ? "server" : "rejected");
}

/** The verified `error_code` from an error envelope, or `null`. The message is ignored. */
function errorCode(body: unknown): BackendErrorCode | null {
  if (typeof body !== "object" || body === null) return null;
  const code = (body as { error_code?: unknown }).error_code;
  return typeof code === "string" && (BACKEND_ERROR_CODES as readonly string[]).includes(code)
    ? (code as BackendErrorCode)
    : null;
}

type Guard<T> = (value: unknown) => value is T;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isMessage: Guard<BackendMessageResponse> = (v): v is BackendMessageResponse =>
  isObject(v) && typeof v.message === "string";

const isRegistered: Guard<BackendRegisterResponse> = (v): v is BackendRegisterResponse =>
  isObject(v) && typeof v.message === "string" && typeof v.email === "string";

const isUser: Guard<BackendUserResponse> = (v): v is BackendUserResponse =>
  isObject(v) &&
  typeof v.id === "number" &&
  typeof v.full_name === "string" &&
  typeof v.email === "string" &&
  typeof v.is_verified === "boolean" &&
  typeof v.role === "string";

const isToken: Guard<BackendToken> = (v): v is BackendToken =>
  isObject(v) &&
  typeof v.access_token === "string" &&
  v.access_token !== "" &&
  typeof v.refresh_token === "string" &&
  v.refresh_token !== "" &&
  // Only a bearer token is usable (`Authorization: Bearer`); anything else fails closed.
  typeof v.token_type === "string" &&
  v.token_type.toLowerCase() === "bearer" &&
  typeof v.expires_in === "number" &&
  Number.isFinite(v.expires_in) &&
  v.expires_in > 0 &&
  typeof v.role === "string" &&
  v.role !== "";

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const bearer = (token: string): Record<string, string> => ({ Authorization: `Bearer ${token}` });

export function createBackendClient(config: BackendClientConfig): BackendClient {
  const base = new URL(config.baseUrl);
  if (base.protocol !== "https:" && base.protocol !== "http:") {
    throw new Error("Backend base URL must be http(s).");
  }
  const root = base.href.endsWith("/") ? base.href : `${base.href}/`;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const doFetch = config.fetch ?? fetch;

  async function request<T>(
    path: BackendPath,
    init: RequestInit,
    guard: Guard<T>,
    expected = 200,
  ): Promise<T> {
    const url = new URL(path, root);
    const controller = new AbortController();
    // One deadline for the whole exchange: it stays armed until the body has been read, so a
    // backend that sends headers and then stalls the body is still aborted.
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    let body: unknown = null;
    try {
      try {
        response = await doFetch(url, {
          ...init,
          headers: { Accept: "application/json", ...init.headers },
          signal: controller.signal,
          cache: "no-store",
          redirect: "error",
        });
      } catch {
        throw new BackendError(controller.signal.aborted ? "timeout" : "network", null);
      }
      try {
        body = await response.json();
      } catch {
        // An aborted body read is a timeout; an empty or non-JSON body is judged below.
        if (controller.signal.aborted) throw new BackendError("timeout", null);
        body = null;
      }
    } finally {
      clearTimeout(timer);
    }

    if (response.status !== expected) {
      if (response.ok) throw new BackendError("unexpected", response.status);
      throw new BackendError(statusKind(response.status), response.status, errorCode(body));
    }
    if (!guard(body)) throw new BackendError("unexpected", response.status);
    return body;
  }

  return {
    register: (b) =>
      request(
        PATHS.register,
        json({ full_name: b.full_name, email: b.email, password: b.password }),
        isRegistered,
        201,
      ),
    verifyEmail: (b) => request(PATHS.verifyEmail, json({ email: b.email, otp: b.otp }), isMessage),
    resendVerification: (b) =>
      request(PATHS.resendVerification, json({ email: b.email }), isMessage),
    login: (form) =>
      request(
        PATHS.login,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            username: form.username,
            password: form.password,
          }).toString(),
        },
        isToken,
      ),
    refresh: (refreshToken) =>
      request(PATHS.refresh, json({ refresh_token: refreshToken }), isToken),
    logout: (accessToken, refreshToken) =>
      request(
        PATHS.logout,
        refreshToken
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json", ...bearer(accessToken) },
              body: JSON.stringify({ refresh_token: refreshToken }),
            }
          : { method: "POST", headers: bearer(accessToken) },
        isMessage,
      ),
    me: (accessToken) => request(PATHS.me, { method: "GET", headers: bearer(accessToken) }, isUser),
    updateMe: (accessToken, b) => {
      // Send only the fields that are set; the backend treats an absent field as "unchanged".
      const body: Record<string, string> = {};
      if (b.full_name !== undefined) body.full_name = b.full_name;
      if (b.current_password !== undefined) body.current_password = b.current_password;
      if (b.new_password !== undefined) body.new_password = b.new_password;
      return request(
        PATHS.me,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...bearer(accessToken) },
          body: JSON.stringify(body),
        },
        isUser,
      );
    },
    forgotPassword: (b) => request(PATHS.forgotPassword, json({ email: b.email }), isMessage),
    resetPassword: (b) =>
      request(
        PATHS.resetPassword,
        json({ email: b.email, otp: b.otp, new_password: b.new_password }),
        isMessage,
      ),
  };
}
