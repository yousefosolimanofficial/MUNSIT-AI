/*
 * Lectures unavailable-action look: the Dashboard precedent (owner decision D1-6, 2026-12-05)
 * applied to Lecture Library actions whose destination or backend does not exist yet (D-P10-4).
 * Feature-local copy, because features never import each other.
 *
 * Apply to a shared `Button` with `aria-disabled="true"` and no handler, so it stays focusable and
 * announces the state. The classes give it the Button's own approved Disabled colours (Figma
 * `2210:89`, State = Disabled) and a `not-allowed` cursor. The focus ring is untouched.
 */
export const UNAVAILABLE_ACTION = {
  primary: "cursor-not-allowed! bg-neutral-slate! text-text-muted! shadow-none!",
  secondary:
    "cursor-not-allowed! bg-transparent! border-accent-electric-sky/20! text-text-muted! shadow-none!",
} as const;

/**
 * `aria-disabled` + `aria-description` for native controls whose backend does not exist yet
 * (ARIA 1.3 `aria-description`, the same pair the shared Button receives as props).
 */
export function unavailableProps(copy: { unavailableAction: string }) {
  return { "aria-disabled": true, "aria-description": copy.unavailableAction } as const;
}
