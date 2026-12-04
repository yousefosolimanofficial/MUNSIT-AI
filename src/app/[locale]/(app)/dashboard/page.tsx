import type { Metadata } from "next";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { getBackendConfig } from "@/config/backend";
import { publicEnv } from "@/config/env";
import { getSessionConfig, resolveGuardMode } from "@/config/session";
import {
  DashboardHome,
  resolveHomeState,
  UNAVAILABLE_DASHBOARD_SOURCE,
} from "@/features/dashboard";

/*
 * Dashboard (Roadmap Phase 09, Increment D1). Inside the app shell; route protection is unchanged.
 * No Dashboard data source exists yet, so the state is always `unavailable`: the approved static
 * UI, no statistics or lecture data, and never the First-Time state (owner decision 2026-12-04).
 * The greeting may show the signed-in name only when the development BFF is enabled.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("dashboard");
}

export default async function DashboardPage() {
  const state = await resolveHomeState(UNAVAILABLE_DASHBOARD_SOURCE);
  const sessionEnabled =
    resolveGuardMode(() => getSessionConfig(publicEnv.appEnv), getBackendConfig).mode === "enabled";
  return <DashboardHome state={state} sessionEnabled={sessionEnabled} />;
}
