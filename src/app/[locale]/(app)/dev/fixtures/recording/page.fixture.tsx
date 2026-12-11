import type { Metadata } from "next";
import { getLocale, getMessages } from "next-intl/server";
import { notFound } from "next/navigation";

import {
  RECORDING_CONTEXT_FIXTURE,
  RECORDING_PREVIEWS,
  RecordingPreview,
  RecordingWorkspace,
} from "@/features/live-recording";
import { ROUTES } from "@/i18n/routes";

import { FixtureBanner } from "../Batch02Banner";

/*
 * Development-only demo for Live Recording (Phase 12, Batch 03). The workspace records real audio
 * locally (explicit microphone permission, no upload, no transcription). `?preview=` renders one
 * designed post-recording state as a static, labelled preview: `saving` | `saved` | `processing`
 * | `save-failed` | `connection`.
 */

export const metadata: Metadata = {
  title: "Fixture · Live Recording",
  robots: { index: false, follow: false },
};

export default async function RecordingFixturePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ preview }, locale, messages] = await Promise.all([
    searchParams,
    getLocale(),
    getMessages(),
  ]);
  const kind = RECORDING_PREVIEWS.find((p) => p === preview);
  return (
    <div className="flex flex-col gap-[16px]">
      <FixtureBanner locale={locale} />
      {kind ? (
        <RecordingPreview kind={kind} copy={messages.liveRecording} />
      ) : (
        <RecordingWorkspace
          copy={messages.liveRecording}
          context={RECORDING_CONTEXT_FIXTURE}
          backPath={ROUTES["dev.lecturesFixture"]}
        />
      )}
    </div>
  );
}
