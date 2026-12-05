import { EmptyState } from "@/shared/patterns/EmptyState";
import { Button } from "@/shared/ui/Button";

/*
 * First-Time Empty State (Figma `2482:2130`, Tablet `2482:2661`, Mobile `2482:3155`): the shared
 * `EmptyState` `compact` variant with the approved copy.
 *
 * Shown only for the `first-time` state, which needs a backend confirmation that the account has
 * no data (owner decision 2026-12-04). Missing data never renders it.
 *
 * Both actions are UNAVAILABLE (upload: Phase 10; live recording: Phase 12): shared Buttons with
 * `aria-disabled="true"` and no handler, so they stay focusable and announce the state.
 *
 * Unavailable look (owner decision D1-6, 2026-12-05), scoped to these two buttons; the shared
 * Button is unchanged. They take the Button's own approved Disabled colours (Figma `2210:89`,
 * State = Disabled), no hover or pressed feedback and a `not-allowed` cursor. The shared Button
 * applies those only to native `disabled`, which would remove them from the tab order, so the
 * classes are applied here as important overrides. The focus ring is untouched.
 */
const UNAVAILABLE = {
  primary: "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!",
  secondary:
    "cursor-not-allowed! bg-transparent! border-accent-electric-sky/20! text-text-muted! shadow-none!",
} as const;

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
              className={UNAVAILABLE.primary}
            >
              {copy.addFirst}
            </Button>
            <Button
              variant="secondary"
              aria-disabled="true"
              data-dashboard-first-record=""
              className={UNAVAILABLE.secondary}
            >
              {copy.record}
            </Button>
          </>
        }
      />
    </div>
  );
}
