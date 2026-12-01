import type { Metadata } from "next";
import { getLocale } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { localize, safeNextPath } from "@/api/bff/guard";
import { LoginScreen } from "@/features/auth";
import { ROUTES } from "@/i18n/routes";

import { assertAuthRouteAvailable } from "../_lib/availability";
import { isAuthBffEnabled } from "../_lib/bff";

import { BffLoginForm } from "./BffLoginForm";

/** Login (route key `auth.login`; Phase 08 Increment 2). "UI-complete, not functional": the form
 * uses the fail-closed placeholder adapter and always ends with "unavailable". Production returns
 * 404 until Authentication is available (P07-D25). The metadata keeps the route title and
 * `noindex, nofollow`. Phase 21: with the development-only BFF enabled (ADR-005) the form goes
 * through it instead; never in production. */
export function generateMetadata(): Promise<Metadata> {
  assertAuthRouteAvailable();
  return placeholderMetadata("auth.login");
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  assertAuthRouteAvailable();
  const bff = isAuthBffEnabled();
  let destination = "";
  if (bff) {
    // Post-login destination: a validated internal protected path (no open redirect), localized.
    const raw = (await searchParams).next;
    const next = safeNextPath(typeof raw === "string" ? raw : null, ROUTES) ?? ROUTES.dashboard;
    destination = localize((await getLocale()) === "en" ? "en" : "ar", next);
  }
  return (
    <main>
      <LoginScreen
        renderForm={
          bff ? (props) => <BffLoginForm {...props} destination={destination} /> : undefined
        }
      />
    </main>
  );
}
