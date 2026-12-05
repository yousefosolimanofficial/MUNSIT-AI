/*
 * Dashboard unavailable-action look (owner decision D1-6, 2026-12-05), shared by every Dashboard
 * action whose destination does not exist yet. Scoped to the Dashboard; the shared Button is
 * unchanged.
 *
 * Apply to a shared `Button` with `aria-disabled="true"` and no handler, so it stays focusable and
 * announces the state. The classes give it the Button's own approved Disabled colours (Figma
 * `2210:89`, State = Disabled), no hover or pressed feedback and a `not-allowed` cursor. The shared
 * Button applies those only to native `disabled`, which would remove it from the tab order, so they
 * are important overrides here. The focus ring is untouched.
 */
export const UNAVAILABLE_ACTION = {
  primary: "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!",
  secondary:
    "cursor-not-allowed! bg-transparent! border-accent-electric-sky/20! text-text-muted! shadow-none!",
} as const;
