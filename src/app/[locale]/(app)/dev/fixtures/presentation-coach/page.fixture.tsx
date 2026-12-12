import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import { FixtureBanner } from "../Batch02Banner";

import { PresentationCoachDemo } from "./PresentationCoachDemo";

/*
 * Development-only demo for the AI Presentation Coach (Batch 06). The camera is real (explicit
 * permission, local preview only). Indicators, the report, tips and the calibration demonstration
 * use SAMPLE data and are labelled as such; they are not computed from the camera.
 */

export const metadata: Metadata = {
  title: "Fixture · Presentation Coach",
  robots: { index: false, follow: false },
};

export default async function PresentationCoachFixturePage() {
  if (process.env.NODE_ENV === "production") notFound();
  const [locale, messages] = await Promise.all([getLocale(), getMessages()]);
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      <PresentationCoachDemo copy={messages.presentationCoach} locale={locale} />
    </div>
  );
}
