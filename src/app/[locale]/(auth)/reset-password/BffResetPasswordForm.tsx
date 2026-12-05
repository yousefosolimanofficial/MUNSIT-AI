"use client";

import { createBffAuthAdapter } from "@/api/adapters/bff";
import { ResetPasswordForm, type ResetPasswordFormCopy } from "@/features/auth";

/*
 * Reset Password through the development-only BFF (ADR-005; Phase 21 A3). Rendered by the route
 * only when the BFF is enabled, never in production. The code and the new password go to
 * `/api/auth/reset-password`; the email stays in the sealed `HttpOnly` reset context. When the
 * context is gone (expired, tampered or never set) the browser goes back to Forgot Password
 * (`forgotPath`, localized on the server). Success never signs in.
 */

const adapter = createBffAuthAdapter();

export function BffResetPasswordForm(props: { copy: ResetPasswordFormCopy; forgotPath: string }) {
  const { forgotPath, ...form } = props;
  return (
    <ResetPasswordForm
      {...form}
      adapter={adapter}
      onMissingContext={() => window.location.assign(forgotPath)}
    />
  );
}
