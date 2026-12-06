import type { ReactNode } from "react";

import { BfcacheRecheck } from "@/app/[locale]/_components/BfcacheRecheck";
import { routeGuardActive } from "@/app/[locale]/_components/route-guard";

/**
 * `(focus)` route group (Phase 04): focused workflows without global navigation — Flashcards
 * Study Mode only (ADR-003: folder workflows are dialogs, not focus routes). Minimal by design;
 * the focus chrome (a working Exit control) comes with the module. While the development route
 * guard is active, a page restored from the back/forward cache reloads so the guard checks the
 * session again (A4).
 */
export default function FocusGroupLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {routeGuardActive() ? <BfcacheRecheck /> : null}
      {children}
    </>
  );
}
