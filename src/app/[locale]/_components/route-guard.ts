import "server-only";

import { getBackendConfig } from "@/config/backend";
import { publicEnv } from "@/config/env";
import { getSessionConfig, resolveGuardMode } from "@/config/session";

/**
 * Whether the proxy route guard runs (ADR-005): the development BFF is enabled, or explicitly
 * enabled but misconfigured (fail closed). Always `false` in production.
 */
export function routeGuardActive(): boolean {
  return (
    resolveGuardMode(() => getSessionConfig(publicEnv.appEnv), getBackendConfig).mode !== "disabled"
  );
}
