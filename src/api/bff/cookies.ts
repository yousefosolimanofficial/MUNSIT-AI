/*
 * Cookie types shared by the BFF modules (session and verification context). Kept apart from
 * handlers.ts so verify-context.ts can use them without an import cycle.
 */

export interface CookieOptions {
  readonly httpOnly: true;
  readonly secure: true;
  readonly sameSite: "lax";
  readonly path: "/";
  readonly maxAge: number;
}

/** The subset of Next's cookie store the BFF uses. */
export interface CookieJar {
  get(name: string): string | undefined;
  set(name: string, value: string, options: CookieOptions): void;
}
