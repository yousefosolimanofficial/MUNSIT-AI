/**
 * Authentication BFF configuration — SERVER ONLY (ADR-005).
 *
 * None of these variables has a `NEXT_PUBLIC_` prefix, so Next.js never inlines them into the
 * browser bundle; `import "server-only"` fails the build if a Client Component imports this module.
 *
 * The BFF is **development-only** until the owner approves ADR-005: it is disabled in production
 * whatever the variables say, and elsewhere only when it is explicitly enabled and fully configured.
 */

import "server-only";

import type { AppEnv } from "./env";

export interface SessionConfig {
  /** Raw secret, at least 32 bytes. Never logged. */
  readonly secret: string;
  /** The app's public origin, e.g. `http://localhost:3000`; POSTs must come from it. */
  readonly publicOrigin: string;
}

type RawSessionEnv = {
  MUNSIT_AUTH_BFF?: string | undefined;
  MUNSIT_SESSION_SECRET?: string | undefined;
  MUNSIT_PUBLIC_ORIGIN?: string | undefined;
};

const MIN_SECRET_BYTES = 32;

/**
 * `null` when the BFF is disabled (`MUNSIT_AUTH_BFF` is not `enabled`, or the app env is
 * `production`). Throws when it is enabled but misconfigured, so a half-configured BFF never runs.
 */
export function parseSessionEnv(
  raw: RawSessionEnv,
  appEnv: AppEnv,
  /** The raw `NEXT_PUBLIC_APP_ENV`. It must be set explicitly: the app defaults to development. */
  declaredAppEnv?: string,
): SessionConfig | null {
  if (appEnv === "production") return null;
  // Defence in depth: a build that forgot NEXT_PUBLIC_APP_ENV must not enable the BFF.
  const declared = declaredAppEnv?.trim();
  if (declared !== "development" && declared !== "test") return null;
  if (raw.MUNSIT_AUTH_BFF?.trim() !== "enabled") return null;

  const secret = raw.MUNSIT_SESSION_SECRET ?? "";
  if (Buffer.byteLength(secret, "utf8") < MIN_SECRET_BYTES) {
    throw new Error(`MUNSIT_SESSION_SECRET must be at least ${MIN_SECRET_BYTES} bytes.`);
  }

  let origin: URL;
  try {
    origin = new URL(raw.MUNSIT_PUBLIC_ORIGIN?.trim() ?? "");
  } catch {
    throw new Error("Invalid MUNSIT_PUBLIC_ORIGIN: expected an absolute http(s) origin.");
  }
  if (
    (origin.protocol !== "https:" && origin.protocol !== "http:") ||
    origin.origin !== (raw.MUNSIT_PUBLIC_ORIGIN?.trim() ?? "").replace(/\/$/, "")
  ) {
    throw new Error("Invalid MUNSIT_PUBLIC_ORIGIN: expected an origin only (scheme, host, port).");
  }
  return { secret, publicOrigin: origin.origin };
}

/** Reads the server environment. Throws if called in a browser. */
export function getSessionConfig(appEnv: AppEnv): SessionConfig | null {
  if (typeof window !== "undefined") {
    throw new Error("getSessionConfig() is server-only.");
  }
  return parseSessionEnv(
    {
      MUNSIT_AUTH_BFF: process.env.MUNSIT_AUTH_BFF,
      MUNSIT_SESSION_SECRET: process.env.MUNSIT_SESSION_SECRET,
      MUNSIT_PUBLIC_ORIGIN: process.env.MUNSIT_PUBLIC_ORIGIN,
    },
    appEnv,
    process.env.NEXT_PUBLIC_APP_ENV,
  );
}

export type GuardMode<B> =
  | { readonly mode: "disabled" }
  | { readonly mode: "enabled"; readonly session: SessionConfig; readonly backend: B }
  | { readonly mode: "misconfigured" };

/**
 * Route-protection mode (ADR-005):
 * - `disabled`: the BFF is not enabled (or this is production) — existing behaviour, no guard;
 * - `enabled`: fully configured — the guard runs;
 * - `misconfigured`: explicitly enabled but invalid or incomplete (bad secret or origin, missing or
 *   invalid backend URL) — protected routes must fail closed, never open.
 */
export function resolveGuardMode<B>(
  readSession: () => SessionConfig | null,
  readBackend: () => B | null,
): GuardMode<B> {
  let session: SessionConfig | null;
  try {
    session = readSession();
  } catch {
    return { mode: "misconfigured" };
  }
  if (!session) return { mode: "disabled" };
  try {
    const backend = readBackend();
    return backend ? { mode: "enabled", session, backend } : { mode: "misconfigured" };
  } catch {
    return { mode: "misconfigured" };
  }
}
