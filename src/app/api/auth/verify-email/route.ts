import { handleVerifyEmail } from "@/api/bff/handlers";

import { bffDeps, notFound } from "../_lib/bff";

/** `POST /api/auth/verify-email` — BFF (ADR-005; Phase 21 A1). 404 unless the development BFF is
 * enabled. */
export async function POST(request: Request): Promise<Response> {
  const deps = await bffDeps();
  return deps ? handleVerifyEmail(request, deps) : notFound();
}
