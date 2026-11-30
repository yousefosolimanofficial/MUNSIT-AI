import { handleLogout } from "@/api/bff/handlers";

import { bffDeps, notFound } from "../_lib/bff";

/** `POST /api/auth/logout` — BFF (ADR-005). 404 unless the development BFF is enabled. */
export async function POST(request: Request): Promise<Response> {
  const deps = await bffDeps();
  return deps ? handleLogout(request, deps) : notFound();
}
