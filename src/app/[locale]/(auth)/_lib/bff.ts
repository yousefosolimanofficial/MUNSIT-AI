import "server-only";

import { getBackendConfig } from "@/config/backend";
import { publicEnv } from "@/config/env";
import { getSessionConfig } from "@/config/session";

/**
 * Whether the Login and Register pages use the development-only BFF (ADR-005) instead of the
 * fail-closed placeholder adapter. Always `false` in production. A misconfigured BFF also gives
 * `false` here (the API routes report the configuration error), so a page never breaks over it.
 */
export function isAuthBffEnabled(): boolean {
  try {
    return getSessionConfig(publicEnv.appEnv) !== null && getBackendConfig() !== null;
  } catch {
    return false;
  }
}
