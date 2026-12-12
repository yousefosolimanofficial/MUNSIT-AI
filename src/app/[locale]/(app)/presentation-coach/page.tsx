import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import { PresentationCoach } from "@/features/presentation-coach";

/*
 * AI Presentation Coach (Batch 06, Figma page 15). Production data source: no Computer Vision
 * engine is connected, so every indicator is unavailable and no sample data is imported. The
 * camera is requested only after a user action; no video is recorded or uploaded.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("presentationCoach");
}

export default async function PresentationCoachPage() {
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return <PresentationCoach copy={messages.presentationCoach} locale={locale} />;
}
