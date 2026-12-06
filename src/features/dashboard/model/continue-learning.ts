import type { ContinueLearningThumbnail } from "../components/ContinueLearningCard";

/*
 * Continue Learning model (Dashboard D2; card delivered as package M-01). Presentation types only:
 * no backend contract exists, so the production route never builds this state and shows no
 * lecture. Missing data is never shown as a lecture at 0%.
 */

export interface ContinueLearningLecture {
  readonly lectureTitle: string;
  readonly courseLabel?: string;
  readonly progress?: number;
  readonly durationLabel?: string;
  readonly thumbnail?: ContinueLearningThumbnail;
}

export type ContinueLearningState =
  | { readonly status: "loading" }
  | { readonly status: "unavailable" }
  | { readonly status: "ready"; readonly lecture: ContinueLearningLecture };
