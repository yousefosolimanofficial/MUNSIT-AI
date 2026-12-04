import type { Metadata } from "next";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { VerifyEmailScreen } from "@/features/auth";

import { assertAuthRouteAvailable } from "../_lib/availability";
import { readMaskedVerifyEmail } from "../_lib/verify-context";

/** Verify Email (route key `auth.verifyEmail`; Phase 21 Increment C, UI only). "UI-complete, not
 * functional": no backend call exists; Verify, Resend and the fallback form end in the approved
 * "unavailable" message until Increment A1. Production returns 404 until Authentication is available
 * (P07-D25). The metadata keeps the route title and `noindex, nofollow`. */
export function generateMetadata(): Promise<Metadata> {
  assertAuthRouteAvailable();
  return placeholderMetadata("auth.verifyEmail");
}

export default async function Page() {
  assertAuthRouteAvailable();
  const maskedEmail = await readMaskedVerifyEmail();
  return (
    <main>
      <VerifyEmailScreen maskedEmail={maskedEmail} />
    </main>
  );
}
