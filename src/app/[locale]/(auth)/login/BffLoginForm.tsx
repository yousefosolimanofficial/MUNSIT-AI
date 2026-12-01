"use client";

import { createBffAuthAdapter } from "@/api/adapters/bff";
import { LoginForm, type LoginFormCopy } from "@/features/auth";
import { useGuardedRouter } from "@/shared/hooks/useNavigationGuard";
import { ROUTES } from "@/i18n/routes";

/*
 * Login through the development-only BFF (ADR-005; Phase 21). Rendered by the route only when the
 * BFF is enabled, never in production. The same approved form and states; on success the user
 * goes to the Dashboard (the Figma Login → Dashboard flow).
 */

const adapter = createBffAuthAdapter();

export function BffLoginForm(props: { copy: LoginFormCopy; headingId: string }) {
  const router = useGuardedRouter();
  return (
    <LoginForm {...props} adapter={adapter} onSignedIn={() => router.replace(ROUTES.dashboard)} />
  );
}
