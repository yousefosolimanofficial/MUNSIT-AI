"use client";

import { useEffect, useState } from "react";

import { getSessionView } from "@/api/adapters/bff";

import { splitGreeting } from "../model/home-state";

/*
 * The Welcome Hero greeting (Dashboard D1, owner decision 2026-12-04).
 *
 * - The name is the signed-in user's real name, read for display only from the existing
 *   development BFF session view (`GET /api/auth/session`, as the User menu header does). It is
 *   requested only when `sessionEnabled` (the BFF is enabled and configured; never in production).
 * - No name (disabled, signed out, outage, no name): the greeting without a name. No name is ever
 *   invented at runtime. `previewName` exists for the development fixture route only.
 * - The server and the first client render are identical (no name, no clock), so there is no
 *   hydration mismatch. The greeting copy is the approved Figma text; no time-of-day logic.
 */

export interface DashboardGreetingProps {
  /** Template with exactly one `{name}`. */
  withName: string;
  withoutName: string;
  sessionEnabled: boolean;
  /** Development fixture only: a labelled sample name. */
  previewName?: string;
  className: string;
}

export function DashboardGreeting({
  withName,
  withoutName,
  sessionEnabled,
  previewName,
  className,
}: DashboardGreetingProps) {
  const [sessionName, setSessionName] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionEnabled || previewName !== undefined) return;
    let active = true;
    void getSessionView().then((view) => {
      const name = view?.authenticated ? view.name?.trim() : undefined;
      if (active && name) setSessionName(name);
    });
    return () => {
      active = false;
    };
  }, [sessionEnabled, previewName]);

  const name = previewName ?? sessionName;
  const parts = name ? splitGreeting(withName) : null;

  return (
    <h1 data-dashboard-greeting={name ? "named" : "plain"} className={className}>
      {parts && name ? (
        <>
          {parts.before}
          {/* A Latin name stays LTR inside the Arabic sentence. */}
          <bdi>{name}</bdi>
          {parts.after}
        </>
      ) : (
        withoutName
      )}
    </h1>
  );
}
