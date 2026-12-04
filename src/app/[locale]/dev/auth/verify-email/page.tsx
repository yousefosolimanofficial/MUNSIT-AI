import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { VerifyEmailForm, VerifyEmailScreen, type VerifyEmailPreview } from "@/features/auth";

/*
 * Development-only preview of the Verify Email states (Phase 21 Increment C, UI only). Like every
 * `/dev/*` route it returns 404 in production builds. Query `state` selects an isolated visual
 * fixture: it sets the view, status and code the form starts from. Nothing here calls a backend or
 * simulates one; the fixtures are looks for visual review only, not evidence of working
 * verification. Masked emails and digits are fixtures, not user data. Preview labels are development
 * fixtures, kept here (not product copy).
 */

export const metadata: Metadata = { robots: { index: false, follow: false } };

const SAMPLE = "m•••@example.com";
const SHORT = "•••@example.com";
const LONG = "m•••@mail.students.faculty-of-engineering.university-example.edu.eg";
const FILLED = ["4", "8", "1", "5", "2", "9"] as const;

/** Kept here, not in a client module: a Server Component reads this table. */
const STATES = {
  default: { email: SAMPLE, preview: {} },
  "short-email": { email: SHORT, preview: {} },
  "long-domain": { email: LONG, preview: {} },
  filled: { email: SAMPLE, preview: { code: FILLED } },
  verifying: { email: SAMPLE, preview: { status: "verifying", code: FILLED } },
  invalid: { email: SAMPLE, preview: { status: "invalid", code: FILLED } },
  "rate-limited": { email: SAMPLE, preview: { status: "rate-limited" } },
  unavailable: { email: SAMPLE, preview: { status: "unavailable" } },
  resent: { email: SAMPLE, preview: { status: "resent" } },
  fallback: { email: null, preview: {} },
  success: { email: SAMPLE, preview: { view: "success" } },
} as const satisfies Record<string, { email: string | null; preview: VerifyEmailPreview }>;

type PreviewState = keyof typeof STATES;

const BANNER = {
  ar: "معاينة تطوير فقط — ليست مصادقة فعّالة. لا يتم تأكيد أي بريد إلكتروني.",
  en: "Development preview only — not functional authentication. No email is verified.",
} as const;

export default async function DevAuthVerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ state: stateParam }, locale] = await Promise.all([searchParams, getLocale()]);
  const state: PreviewState =
    (Object.keys(STATES) as PreviewState[]).find((s) => s === stateParam) ?? "default";
  const fixture = STATES[state];

  return (
    <main data-verify-preview={state}>
      <p
        role="note"
        data-auth-preview-banner=""
        className="sticky top-0 z-10 bg-semantic-warning px-md py-xs text-center text-dashboard-button text-surface-void-black"
      >
        {locale === "en" ? BANNER.en : BANNER.ar}
      </p>
      <VerifyEmailScreen
        maskedEmail={fixture.email}
        renderForm={(props) => <VerifyEmailForm {...props} key={state} preview={fixture.preview} />}
      />
    </main>
  );
}
