import type { Metadata } from "next";
import { getMessages } from "next-intl/server";

import { placeholderMetadata } from "@/app/[locale]/_components/RoutePlaceholder";
import {
  RecordingUnavailable,
  resolveRecording,
  UNAVAILABLE_RECORDING_SOURCE,
} from "@/features/live-recording";

/*
 * Live Recording (Roadmap Phase 12, Batch 03). No backend contract exists for saving, uploading or
 * transcribing a recording, so the source is always `UNAVAILABLE_RECORDING_SOURCE`: the page
 * header and an honest unavailable notice. The microphone is never requested here. The working
 * local-only recorder is previewed on the development fixture route.
 */

export function generateMetadata(): Promise<Metadata> {
  return placeholderMetadata("lectures.record");
}

export default async function LiveRecordingPage() {
  const [state, messages] = await Promise.all([
    resolveRecording(UNAVAILABLE_RECORDING_SOURCE),
    getMessages(),
  ]);
  // `ready` needs a verified backend contract; until then every state renders the notice.
  return <RecordingUnavailable copy={messages.liveRecording} state={state.kind} />;
}
