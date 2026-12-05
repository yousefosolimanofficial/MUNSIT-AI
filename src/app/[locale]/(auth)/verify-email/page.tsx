import type { Metadata } from "next";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { VerifyEmailScreen } from "@/features/auth";

import { assertAuthRouteAvailable } from "../_lib/availability";
import { isAuthBffEnabled } from "../_lib/bff";
import { readMaskedVerifyEmail } from "../_lib/verify-context";

import { BffVerifyEmailForm } from "./BffVerifyEmailForm";

/** Verify Email (route key `auth.verifyEmail`; Phase 21 Increment C UI, Increment A1 verify).
 * Without the development BFF, Verify, Resend and the fallback form end in the approved
 * "unavailable" message. With it (ADR-005, never in production) Verify goes through
 * `/api/auth/verify-email`; Resend and the fallback form stay "unavailable" (A2). Production returns
 * 404 until Authentication is available (P07-D25). The metadata keeps the route title and
 * `noindex, nofollow`. */
export function generateMetadata(): Promise<Metadata> {
  assertAuthRouteAvailable();
  return placeholderMetadata("auth.verifyEmail");
}

export default async function Page() {
  assertAuthRouteAvailable();
  const maskedEmail = await readMaskedVerifyEmail();
  return (
    <main>
      <VerifyEmailScreen
        maskedEmail={maskedEmail}
        renderForm={isAuthBffEnabled() ? (props) => <BffVerifyEmailForm {...props} /> : undefined}
      />
    </main>
  );
}
