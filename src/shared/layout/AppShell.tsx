import type { ReactNode } from "react";

import { getBackendConfig } from "@/config/backend";
import { publicEnv } from "@/config/env";
import { getSessionConfig, resolveGuardMode } from "@/config/session";

import { AppShellView } from "./AppShellView";
import { getShellLabels } from "./shell-labels";

/**
 * MUNSIT AI app shell (Phase 05): the `(app)` route group layout renders this once, so module
 * phases only render content inside it. Resolves the shell copy on the server, then renders
 * the layout (`AppShellView`).
 *
 * The user menu offers Sign out only while the development-only BFF is enabled and fully
 * configured (ADR-005, D-02 amendment). Disabled (always in production) or misconfigured: no item.
 */
export async function AppShell({ children }: { children: ReactNode }) {
  const signOut =
    resolveGuardMode(() => getSessionConfig(publicEnv.appEnv), getBackendConfig).mode === "enabled";
  const labels = await getShellLabels({ signOut });
  return <AppShellView labels={labels}>{children}</AppShellView>;
}
