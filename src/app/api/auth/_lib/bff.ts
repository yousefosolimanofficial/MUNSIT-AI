import "server-only";

import { cookies } from "next/headers";

import { createBackendClient } from "@/api/backend/client";
import type { BffDeps, CookieJar } from "@/api/bff/handlers";
import { deriveSessionKey } from "@/api/bff/seal";
import { deriveResetKey } from "@/api/bff/reset-context";
import { deriveVerifyKey } from "@/api/bff/verify-context";
import { getBackendConfig } from "@/config/backend";
import { publicEnv } from "@/config/env";
import { getSessionConfig } from "@/config/session";

/**
 * Builds the BFF dependencies for one request, or returns `null` when the BFF is unavailable
 * (ADR-005): always in production, and elsewhere unless `MUNSIT_AUTH_BFF=enabled` with a backend
 * URL and a session secret. Callers answer 404 for `null`, so a disabled BFF does not exist.
 */
export async function bffDeps(): Promise<BffDeps | null> {
  const session = getSessionConfig(publicEnv.appEnv);
  if (!session) return null;
  const backend = getBackendConfig();
  if (!backend) return null;

  const store = await cookies();
  const jar: CookieJar = {
    get: (name) => store.get(name)?.value,
    set: (name, value, options) => {
      store.set(name, value, options);
    },
  };
  return {
    client: createBackendClient(backend),
    cookies: jar,
    key: deriveSessionKey(session.secret),
    verifyKey: deriveVerifyKey(session.secret),
    resetKey: deriveResetKey(session.secret),
    publicOrigin: session.publicOrigin,
  };
}

export const notFound = () => new Response(null, { status: 404 });
