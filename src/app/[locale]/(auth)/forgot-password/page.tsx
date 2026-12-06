import type { Metadata } from "next";
import { getLocale } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { localize } from "@/api/bff/guard";
import { ForgotPasswordScreen } from "@/features/auth";
import { ROUTES } from "@/i18n/routes";

import { assertAuthRouteAvailable } from "../_lib/availability";
import { isAuthBffEnabled } from "../_lib/bff";

import { BffForgotPasswordForm } from "./BffForgotPasswordForm";

/** Forgot Password (route key `auth.forgotPassword`; Phase 08 Recovery UI, Phase 21 A3 code-based
 * reset). Without the development BFF the form uses the fail-closed placeholder adapter and always
 * ends with "unavailable". With it (ADR-005, never in production) a neutral result continues to
 * Reset Password. Production returns 404 until Authentication is available (P07-D25). The metadata
 * keeps the route title and `noindex, nofollow`. */
export function generateMetadata(): Promise<Metadata> {
  assertAuthRouteAvailable();
  return placeholderMetadata("auth.forgotPassword");
}

export default async function Page() {
  assertAuthRouteAvailable();
  const bff = isAuthBffEnabled();
  const resetPath = bff
    ? localize((await getLocale()) === "en" ? "en" : "ar", ROUTES["auth.resetPassword"])
    : "";
  return (
    <main>
      <ForgotPasswordScreen
        renderForm={
          bff ? (props) => <BffForgotPasswordForm {...props} resetPath={resetPath} /> : undefined
        }
      />
    </main>
  );
}
