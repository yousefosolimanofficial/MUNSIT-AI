import { handleResendVerification } from "@/api/bff/handlers";

import { bffDeps, notFound } from "../_lib/bff";

/** `POST /api/auth/resend-verification` — BFF (ADR-005; Phase 21 A2). 404 unless the development
 * BFF is enabled. */
export async function POST(request: Request): Promise<Response> {
  const deps = await bffDeps();
  return deps ? handleResendVerification(request, deps) : notFound();
}
