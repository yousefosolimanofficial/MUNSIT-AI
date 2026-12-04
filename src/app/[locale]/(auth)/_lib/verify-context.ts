import "server-only";

import { cookies } from "next/headers";

import type { CookieJar } from "@/api/bff/handlers";
import { deriveVerifyKey, maskEmail, readVerifyContext } from "@/api/bff/verify-context";
import { publicEnv } from "@/config/env";
import { getSessionConfig } from "@/config/session";

import { isAuthBffEnabled } from "./bff";

/**
 * The masked email for the Verify Email page (contract §2.4 and §4; Increment C), or `null` for the
 * fallback form.
 *
 * - Only when the development BFF is enabled (never in production); otherwise `null`, and the page
 *   stays static.
 * - Reads `__Host-munsit_verify` on the server, unseals it with its own key and returns only the
 *   masked string: the full email never reaches the browser.
 * - Read-only: a Server Component cannot write cookies, so an invalid or expired cookie is treated as
 *   absent here and cleared later by the Increment A1 routes.
 * - Nothing sets this cookie until Increment A1 (Register and Login hooks), so in practice the page
 *   shows the fallback form today.
 */
export async function readMaskedVerifyEmail(): Promise<string | null> {
  if (!isAuthBffEnabled()) return null;
  try {
    const session = getSessionConfig(publicEnv.appEnv);
    if (!session) return null;
    const store = await cookies();
    const jar: CookieJar = {
      get: (name) => store.get(name)?.value,
      set: () => undefined,
    };
    const context = readVerifyContext(jar, deriveVerifyKey(session.secret), Date.now());
    return context ? maskEmail(context.email) : null;
  } catch {
    return null;
  }
}
