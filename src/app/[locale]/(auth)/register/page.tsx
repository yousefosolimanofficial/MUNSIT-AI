import type { Metadata } from "next";
import { getLocale } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { localize } from "@/api/bff/guard";
import { RegisterScreen } from "@/features/auth";
import { ROUTES } from "@/i18n/routes";

import { assertAuthRouteAvailable } from "../_lib/availability";
import { isAuthBffEnabled } from "../_lib/bff";

import { BffRegisterForm } from "./BffRegisterForm";

/** Register (route key `auth.register`; Phase 08 Increment 3). "UI-complete, not functional": the
 * form uses the fail-closed placeholder adapter and always ends with "unavailable". Production
 * returns 404 until Authentication is available (P07-D25). The metadata keeps the route title and
 * `noindex, nofollow`. Phase 21: with the development-only BFF enabled (ADR-005) the form goes
 * through it instead, and success continues to Verify Email (A1); never in production. */
export function generateMetadata(): Promise<Metadata> {
  assertAuthRouteAvailable();
  return placeholderMetadata("auth.register");
}

export default async function Page() {
  assertAuthRouteAvailable();
  const bff = isAuthBffEnabled();
  const verifyPath = bff
    ? localize((await getLocale()) === "en" ? "en" : "ar", ROUTES["auth.verifyEmail"])
    : "";
  return (
    <main>
      <RegisterScreen
        renderForm={
          bff ? (props) => <BffRegisterForm {...props} verifyPath={verifyPath} /> : undefined
        }
      />
    </main>
  );
}
