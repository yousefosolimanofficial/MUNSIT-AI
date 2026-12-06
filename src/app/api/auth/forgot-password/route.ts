import { handleForgotPassword } from "@/api/bff/handlers";

import { bffDeps, notFound } from "../_lib/bff";

/** `POST /api/auth/forgot-password` — BFF (ADR-005; Phase 21 A3). 404 unless the development BFF
 * is enabled. */
export async function POST(request: Request): Promise<Response> {
  const deps = await bffDeps();
  return deps ? handleForgotPassword(request, deps) : notFound();
}
