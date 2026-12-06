import type { DashboardStat } from "./progress-summary";

/*
 * DEVELOPMENT FIXTURE ONLY (Dashboard D3). The Figma sample values of `Section / Progress Summary`
 * (`2219:149`), shown only on the development fixture page with its "sample data" banner. They are
 * NOT user data and must never reach the production Dashboard.
 */
export const PROGRESS_SUMMARY_FIXTURE: Readonly<Record<"ar" | "en", readonly DashboardStat[]>> = {
  ar: [
    { kind: "lecturesStudied", value: "12", delta: { text: "+2 هذا الأسبوع", tone: "success" } },
    { kind: "quizAverage", value: "78%", delta: { text: "+5% عن الشهر", tone: "success" } },
    { kind: "aiQuestions", value: "84", delta: { text: "+12 هذا الأسبوع", tone: "info" } },
    { kind: "weakPoints", value: "6", delta: { text: "تحتاج مراجعة", tone: "coral" } },
  ],
  // English sample chips are PROPOSED translations of the Figma samples (fixture only).
  en: [
    { kind: "lecturesStudied", value: "12", delta: { text: "+2 this week", tone: "success" } },
    { kind: "quizAverage", value: "78%", delta: { text: "+5% vs last month", tone: "success" } },
    { kind: "aiQuestions", value: "84", delta: { text: "+12 this week", tone: "info" } },
    { kind: "weakPoints", value: "6", delta: { text: "Needs review", tone: "coral" } },
  ],
};
