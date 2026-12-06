"use client";

import { useEffect } from "react";

/**
 * Phase 21 A4 safeguard, rendered on protected pages only while the development route guard is
 * active. A page the browser restores from the back/forward cache never reaches the server, so the
 * proxy guard cannot check the session (for example after Logout → Back). The proxy already sends
 * `Cache-Control: private, no-store`, but not every browser evicts such pages (Safari has kept
 * them), so a restored page reloads: the request passes the guard again, which redirects to Login
 * when the session has ended. A normal page load is never reloaded.
 */
export function BfcacheRecheck() {
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  return null;
}
