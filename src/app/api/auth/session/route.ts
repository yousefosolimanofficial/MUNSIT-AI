import { handleSession } from "@/api/bff/handlers";

import { bffDeps, notFound } from "../_lib/bff";

/** `GET /api/auth/session` — BFF (ADR-005): `{ authenticated, role, name }`, never a token. */
export async function GET(request: Request): Promise<Response> {
  const deps = await bffDeps();
  return deps ? handleSession(request, deps) : notFound();
}
