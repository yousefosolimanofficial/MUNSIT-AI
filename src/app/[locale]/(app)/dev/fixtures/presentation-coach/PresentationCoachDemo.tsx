"use client";

import { PresentationCoach } from "@/features/presentation-coach";
import { SAMPLE_SOURCE } from "@/features/presentation-coach/model/coach.fixture";
import type { AppMessages } from "@/i18n/messages";

/*
 * Development-only client wrapper: the sample data source holds a function, which cannot cross
 * the server → client boundary, so it is imported here. Only `page.fixture.tsx` imports this file,
 * and that page is not built in production, so the sample data never reaches a production bundle.
 */
export function PresentationCoachDemo({
  copy,
  locale,
}: {
  copy: AppMessages["presentationCoach"];
  locale: string;
}) {
  return <PresentationCoach copy={copy} locale={locale} source={SAMPLE_SOURCE} demoCalibration />;
}
