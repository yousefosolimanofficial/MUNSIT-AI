import "server-only";

import { cookies } from "next/headers";

import type { CookieJar } from "@/api/bff/handlers";
import { deriveResetKey, readResetContext } from "@/api/bff/reset-context";
import { publicEnv } from "@/config/env";
import { getSessionConfig } from "@/config/session";

import { isAuthBffEnabled } from "./bff";

/**
 * Whether the Reset Password page has a usable reset context (Phase 21 A3). Only meaningful with the
 * development BFF enabled; callers check `isAuthBffEnabled()` first. Read-only: a Server Component
 * cannot write cookies, so an invalid or expired cookie is treated as absent here and cleared by
 * the next BFF request. Nothing about the email reaches the page.
 */
export async function hasResetContext(): Promise<boolean> {
  if (!isAuthBffEnabled()) return false;
  try {
    const session = getSessionConfig(publicEnv.appEnv);
    if (!session) return false;
    const store = await cookies();
    const jar: CookieJar = {
      get: (name) => store.get(name)?.value,
      set: () => undefined,
    };
    return readResetContext(jar, deriveResetKey(session.secret), Date.now()) !== null;
  } catch {
    return false;
  }
}
