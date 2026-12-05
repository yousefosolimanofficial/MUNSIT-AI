import { EmptyState } from "@/shared/patterns/EmptyState";
import { Button } from "@/shared/ui/Button";

import { UNAVAILABLE_ACTION } from "./unavailable-action";

/*
 * First-Time Empty State (Figma `2482:2130`, Tablet `2482:2661`, Mobile `2482:3155`): the shared
 * `EmptyState` `compact` variant with the approved copy.
 *
 * Shown only for the `first-time` state, which needs a backend confirmation that the account has
 * no data (owner decision 2026-12-04). Missing data never renders it.
 *
 * Both actions are UNAVAILABLE (upload: Phase 10; live recording: Phase 12): shared Buttons with
 * `aria-disabled="true"` and no handler, so they stay focusable and announce the state. Their
 * look is the Dashboard unavailable-action style (owner decision D1-6, `unavailable-action.ts`).
 */

export interface FirstTimeCopy {
  title: string;
  body: string;
  addFirst: string;
  record: string;
  footnote: string;
}

export function FirstTimeState({ copy }: { copy: FirstTimeCopy }) {
  return (
    <div data-dashboard-first-time="">
      <EmptyState
        variant="compact"
        icon="upload"
        title={copy.title}
        description={copy.body}
        footnote={copy.footnote}
        actions={
          <>
            <Button
              aria-disabled="true"
              data-dashboard-first-upload=""
              className={UNAVAILABLE_ACTION.primary}
            >
              {copy.addFirst}
            </Button>
            <Button
              variant="secondary"
              aria-disabled="true"
              data-dashboard-first-record=""
              className={UNAVAILABLE_ACTION.secondary}
            >
              {copy.record}
            </Button>
          </>
        }
      />
    </div>
  );
}
