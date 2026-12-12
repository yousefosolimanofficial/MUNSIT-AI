import type {
  AnalysisSnapshot,
  PresentationDataSource,
  SessionAnalysis,
  TimelinePoint,
} from "./coach";

/*
 * FIXTURE — development demo only (Batch 06). Illustrative sample values, always labelled
 * "Sample data" in the UI. They are not computed from the camera, are not personal results and
 * must never be imported by a production route (`page.fixture.tsx` is not built in production).
 */

const SAMPLE_ANALYSIS: AnalysisSnapshot = {
  origin: "sample",
  metrics: {
    eyeContact: { status: "available", level: "good" },
    bodyPosture: { status: "available", level: "acceptable" },
    handGestures: { status: "available", level: "needsAttention" },
    headDirection: { status: "available", level: "good" },
    shoulderAlignment: { status: "available", level: "acceptable" },
    bodyMovement: { status: "available", level: "acceptable" },
  },
  coachingTip: "Sample tip — keep your hands visible inside the frame.",
};

const line = (levels: readonly TimelinePoint["level"][]): TimelinePoint[] =>
  levels.map((level, i) => ({ at: i / (levels.length - 1), level }));

const SAMPLE_REPORT: SessionAnalysis = {
  origin: "sample",
  metrics: SAMPLE_ANALYSIS.metrics,
  timeline: {
    eyeContact: line(["acceptable", "good", "good", "good", "acceptable", "good"]),
    bodyPosture: line(["good", "acceptable", "acceptable", "good", "acceptable", "acceptable"]),
    handGestures: line([
      "needsAttention",
      "needsAttention",
      "acceptable",
      "needsAttention",
      "acceptable",
      "acceptable",
    ]),
  },
  strengths: [
    { id: "s1", text: "Sample strength — steady eye contact through the middle of the session." },
  ],
  improvements: [{ id: "i1", text: "Sample improvement — hand gestures were rarely in view." }],
  recommendations: [
    { id: "r1", text: "Sample recommendation — rehearse with your hands raised to chest height." },
  ],
};

export const SAMPLE_SOURCE: PresentationDataSource = {
  analysis: SAMPLE_ANALYSIS,
  report: () => SAMPLE_REPORT,
};
