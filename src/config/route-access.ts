import type { RouteKey } from "@/i18n/routes";

/**
 * Route keys that require the `admin` role (ADR-005 route protection, development only).
 *
 * EMPTY on purpose: no admin-only screen exists in the approved route registry, Figma or the
 * Handoff, and none is invented here. The owner adds keys when admin routes are approved. Every
 * other protected route is open to any signed-in role (student or admin).
 */
export const ADMIN_ONLY_ROUTES: readonly RouteKey[] = [];
