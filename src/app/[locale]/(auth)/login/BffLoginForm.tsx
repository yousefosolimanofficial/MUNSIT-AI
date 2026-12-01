"use client";

import { createBffAuthAdapter } from "@/api/adapters/bff";
import { LoginForm, type LoginFormCopy } from "@/features/auth";

/*
 * Login through the development-only BFF (ADR-005; Phase 21). Rendered by the route only when the
 * BFF is enabled, never in production. The same approved form and states. On success the browser
 * loads `destination`: a localized internal path validated on the server (`safeNextPath`), the
 * Dashboard by default (the Figma Login → Dashboard flow). A full load lets the proxy authorize
 * the destination with the new session cookie.
 */

const adapter = createBffAuthAdapter();

export function BffLoginForm(props: {
  copy: LoginFormCopy;
  headingId: string;
  destination: string;
}) {
  const { destination, ...form } = props;
  return (
    <LoginForm
      {...form}
      adapter={adapter}
      onSignedIn={() => window.location.replace(destination)}
    />
  );
}
