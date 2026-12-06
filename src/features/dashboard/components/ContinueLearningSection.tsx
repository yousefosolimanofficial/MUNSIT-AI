import { useId } from "react";

import { ErrorCard } from "@/shared/patterns/ErrorCard";
import { Skeleton, SkeletonRegion } from "@/shared/patterns/Skeleton";
import { Card } from "@/shared/ui/Card";

import type { ContinueLearningState } from "../model/continue-learning";
import { ContinueLearningCard, type ContinueLearningCopy } from "./ContinueLearningCard";

/*
 * Continue Learning section (Dashboard D2; Figma `2217:178` / `2224:441` / `2238:790`). The parent
 * of Mariam's `ContinueLearningCard` (package M-01), which is used unchanged for `ready`.
 *
 * Figma defines no loading or error frame for this card, so both reuse the Dashboard patterns:
 * - loading: the `surface` Card with the heading and skeleton blocks (thumbnail 300 × 168 from
 *   `rail:`, text lines, the action), busy and labelled by the heading;
 * - unavailable: the `surface` Card with the heading and the D1-4 ErrorCard `section` layout.
 * The production route passes no state (no contract), so nothing renders there.
 */

export interface ContinueLearningSectionCopy extends ContinueLearningCopy {
  unavailable: string;
}

export function ContinueLearningSection({
  state,
  copy,
}: {
  state: ContinueLearningState;
  copy: ContinueLearningSectionCopy;
}) {
  const headingId = useId();
  if (state.status === "ready") {
    return (
      <ContinueLearningCard
        copy={{ heading: copy.heading, actionLabel: copy.actionLabel }}
        {...state.lecture}
      />
    );
  }
  return (
    <Card
      as="section"
      aria-labelledby={headingId}
      data-dashboard-continue-learning-state={state.status}
      className="flex min-w-0 flex-col gap-[16px]"
    >
      <h2 id={headingId} className="text-dashboard-title-m text-text-primary">
        {copy.heading}
      </h2>
      {state.status === "loading" ? (
        <SkeletonRegion label={copy.heading}>
          <span className="flex flex-col gap-[18px] rail:flex-row rail:items-center rail:gap-[28px]">
            <span className="block aspect-[300/168] w-full max-w-[300px] self-center rail:h-[168px] rail:w-[300px] rail:max-w-none rail:aspect-auto">
              <Skeleton height="100%" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-[12px]">
              <Skeleton width="40%" height={14} />
              <Skeleton width="80%" height={20} />
              <Skeleton height={6} />
              <Skeleton width={190} height={44} />
            </span>
          </span>
        </SkeletonRegion>
      ) : (
        <ErrorCard layout="section" title={copy.unavailable} headingLevel={3} />
      )}
    </Card>
  );
}
