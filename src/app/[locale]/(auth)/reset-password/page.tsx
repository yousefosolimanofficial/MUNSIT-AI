import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { localize } from "@/api/bff/guard";
import { ResetPasswordScreen } from "@/features/auth";
import { ROUTES } from "@/i18n/routes";

import { assertAuthRouteAvailable } from "../_lib/availability";
import { isAuthBffEnabled } from "../_lib/bff";
import { hasResetContext } from "../_lib/reset-context";

import { BffResetPasswordForm } from "./BffResetPasswordForm";

/** Reset Password (route key `auth.resetPassword`; Phase 08 Recovery UI, Phase 21 A3 code-based
 * reset). Without the development BFF the form uses the fail-closed placeholder adapter and always
 * ends with "unavailable". With it (ADR-005, never in production) the page needs the sealed reset
 * context written by Forgot Password; without one it goes back to Forgot Password. The page reads
 * nothing from the URL. Production returns 404 until Authentication is available (P07-D25). The
 * metadata keeps the route title and `noindex, nofollow`. */
export function generateMetadata(): Promise<Metadata> {
  assertAuthRouteAvailable();
  return placeholderMetadata("auth.resetPassword");
}

export default async function Page() {
  assertAuthRouteAvailable();
  const bff = isAuthBffEnabled();
  let forgotPath = "";
  if (bff) {
    forgotPath = localize(
      (await getLocale()) === "en" ? "en" : "ar",
      ROUTES["auth.forgotPassword"],
    );
    if (!(await hasResetContext())) redirect(forgotPath);
  }
  return (
    <main>
      <ResetPasswordScreen
        renderForm={
          bff ? (props) => <BffResetPasswordForm {...props} forgotPath={forgotPath} /> : undefined
        }
      />
    </main>
  );
}
