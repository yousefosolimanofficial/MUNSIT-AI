"use client";

import { verifyEmail } from "@/api/adapters/bff";
import { VerifyEmailForm, type VerifyEmailFormCopy } from "@/features/auth";

/*
 * Verify Email through the development-only BFF (ADR-005; Phase 21 A1). Rendered by the route only
 * when the BFF is enabled, never in production. The same approved form and states; the code goes
 * to `/api/auth/verify-email`, and the email stays in the sealed `HttpOnly` verification context.
 */

export function BffVerifyEmailForm(props: {
  copy: VerifyEmailFormCopy;
  maskedEmail: string | null;
  codeLength: number;
}) {
  return <VerifyEmailForm {...props} onVerify={(otp) => verifyEmail(otp)} />;
}
