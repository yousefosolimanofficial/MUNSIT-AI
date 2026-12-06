import type { StatusBadgeStatus } from "@/shared/ui/Badge";

import type { SectionState } from "./activity-goals";

/*
 * Recent Lectures model (Dashboard D2; row delivered as package M-02). Presentation types only: no
 * backend contract exists, so the production route never builds this state and shows no lectures.
 * Dates arrive already formatted for the locale; nothing here formats or invents them.
 */

export interface RecentLecture {
  readonly id: string;
  readonly title: string;
  readonly status: StatusBadgeStatus;
  readonly courseLabel?: string;
  /** Localized display date, e.g. "28 أكتوبر 2026". */
  readonly dateLabel?: string;
  /** Machine date for `<time dateTime>`, e.g. "2026-10-28". */
  readonly dateTime?: string;
}

export type RecentLecturesState = SectionState<RecentLecture>;
