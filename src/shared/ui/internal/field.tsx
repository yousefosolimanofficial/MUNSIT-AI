import type { ReactNode } from "react";

import { Icon } from "../Icon";

/*
 * Field pieces shared by Textarea and Select (PP-01). Values are the approved Input contract
 * (docs/phases/phase-03-input-contract.md §2–§4, Figma `Settings / Profile Input` 2461:591), so
 * every text-entry control looks the same. Input itself is unchanged and keeps its own copy.
 *
 * Tailwind reads class names from source text, so every class is written in full.
 */

/** Label, field and message stacked with gap 6; disabled dims the whole block to 60%. */
export const FIELD_WRAPPER = "flex flex-col gap-[6px] has-disabled:opacity-60";

/** Label: Dashboard/Caption, Text / Secondary. */
export const FIELD_LABEL = "text-dashboard-caption text-text-secondary";

/** Description: Dashboard/Caption, Text / Muted Readable (>= 4.5:1 in both themes). */
export const FIELD_DESCRIPTION = "text-dashboard-caption text-text-muted-readable";

/**
 * Field surface shared by every state: radius 12, 1px border, Surface / Ink, Dashboard/Body in
 * Text / Primary, Muted Readable placeholder, Electric Sky 25% focus glow (D-I2), motion tokens.
 */
export const FIELD_SURFACE = [
  "block w-full min-w-0 px-[14px]",
  "rounded-md border",
  "bg-surface-ink",
  "text-dashboard-body text-text-primary text-start",
  "placeholder:text-text-muted-readable",
  "focus-visible:outline-hidden",
  "focus-visible:shadow-[0_0_6px_2px_rgba(99,161,255,0.25)]",
  "transition-[border-color,box-shadow] duration-base ease-standard",
  "disabled:cursor-not-allowed disabled:border-accent-electric-sky/14",
].join(" ");

/** Border per state: Text / Muted by default (D-I3), Coral Pulse 70% in error. */
export const FIELD_BORDER = {
  default: "border-text-muted focus-visible:border-accent-electric-sky/70",
  error: "border-accent-coral-pulse/70 focus-visible:border-accent-coral-pulse/70",
} as const;

/** Inline error: alert icon 14 + gap 6 + Dashboard/Caption in Coral Pulse. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p
      id={id}
      className="flex items-center gap-[6px] text-dashboard-caption text-accent-coral-pulse"
    >
      <Icon name="alert" size={14} className="shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** True only for a non-empty message (whitespace shows nothing, so it is not an error). */
export function hasMessage(message: string | undefined): message is string {
  return message !== undefined && message.trim() !== "";
}

/** Joins the caller's `aria-describedby` with the description and error ids that are rendered. */
export function describedBy(...ids: (string | false | undefined)[]): string | undefined {
  const value = ids.filter(Boolean).join(" ");
  return value === "" ? undefined : value;
}

/** Keyboard focus ring used by the choice controls (Checkbox, Radio, Switch): Electric Sky 2px. */
export const CHOICE_FOCUS =
  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-solid peer-focus-visible:outline-accent-electric-sky";
