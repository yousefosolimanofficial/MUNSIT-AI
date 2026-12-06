import type { ReactNode } from "react";

import { BfcacheRecheck } from "@/app/[locale]/_components/BfcacheRecheck";
import { routeGuardActive } from "@/app/[locale]/_components/route-guard";
import { AppShell } from "@/shared/layout/AppShell";

/**
 * `(app)` route group: every module route renders inside the shared app shell (Phase 05).
 * `(focus)` and the other groups stay shell-less. While the development route guard is active,
 * a page restored from the back/forward cache reloads so the guard checks the session again (A4).
 */
export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      {routeGuardActive() ? <BfcacheRecheck /> : null}
      {children}
    </AppShell>
  );
}
