"use client";

import { createBffAuthAdapter } from "@/api/adapters/bff";
import { ForgotPasswordForm, type ForgotPasswordFormCopy } from "@/features/auth";

/*
 * Forgot Password through the development-only BFF (ADR-005; Phase 21 A3). Rendered by the route
 * only when the BFF is enabled, never in production. The same approved form. A neutral result (the
 * BFF answers the same whether or not the account exists) continues to Reset Password
 * (`resetPath`, localized on the server); the email stays in the sealed `HttpOnly` reset context and
 * never travels in the URL.
 */

const adapter = createBffAuthAdapter();

export function BffForgotPasswordForm(props: { copy: ForgotPasswordFormCopy; resetPath: string }) {
  const { resetPath, ...form } = props;
  return (
    <ForgotPasswordForm
      {...form}
      adapter={adapter}
      onRequested={() => window.location.assign(resetPath)}
    />
  );
}
