"use client";

import { createBffAuthAdapter } from "@/api/adapters/bff";
import { RegisterForm, type RegisterFormCopy } from "@/features/auth";

/*
 * Register through the development-only BFF (ADR-005; Phase 21). Rendered by the route only when
 * the BFF is enabled, never in production. The same approved form and states. The backend creates
 * an unverified account and emails a code; the BFF stores the email in the sealed verification
 * context, and the browser continues to Verify Email (`verifyPath`, localized on the server; EV-7,
 * EV-14). The email never travels in the URL.
 */

const adapter = createBffAuthAdapter();

export function BffRegisterForm(props: { copy: RegisterFormCopy; verifyPath: string }) {
  const { verifyPath, ...form } = props;
  return (
    <RegisterForm
      {...form}
      adapter={adapter}
      onRegistered={() => window.location.assign(verifyPath)}
    />
  );
}
