import type { ComponentPropsWithRef, ReactNode } from "react";

import type { IconName } from "@/design-system/icons/manifest";

import { Icon } from "./Icon";

/*
 * MUNSIT AI — Status Badge (Phase 03). Contract: docs/phases/phase-03-badge-contract.md.
 * Figma: component set `Status Badge` 2258:1026 — Status (Ready | Processing | Pending | Failed).
 *
 * - Server Component: no state or effects, so no "use client".
 * - Static label: no hover, focus, motion or interaction (event handlers, role and tabIndex are
 *   rejected by the type). The caller passes the localized label as children.
 * - Colors come only from tokens and opacity modifiers. No literal hex values.
 *
 * Tailwind reads class names from source text, so every class below is written in full.
 */

/** Figma `Status` variants (contract §1; Failed approved in D-BG1). */
export type StatusBadgeStatus = "ready" | "processing" | "pending" | "failed";

/** Removes every React event handler (`onClick`, `onKeyDown`, …): the badge is static. */
type WithoutEventHandlers<P> = { [K in keyof P as K extends `on${string}` ? never : K]: P[K] };

export type StatusBadgeProps = {
  /** Figma `Status` variant. */
  status: StatusBadgeStatus;
  /** Visible label, localized by the caller. */
  children: ReactNode;
  /** Layout only (margin, alignment), merged last. Never color, size or radius. */
  className?: string;
} & Omit<
  WithoutEventHandlers<ComponentPropsWithRef<"span">>,
  "className" | "children" | "role" | "tabIndex" | "dangerouslySetInnerHTML"
>;

/** Component padding, not a token (contract §2): 5 block, 10 inline. With the 1px border and the
 * 18px caption line height this gives the Figma height of 30. */
const BADGE_PADDING = "px-[10px] py-[5px]";

/** Component gap, not a token (contract §2): dot / label. */
const BADGE_GAP = "gap-[6px]";

/** Dot, not a token (contract §2): 6×6 in the label color. */
const DOT_CLASSES = "size-[6px] shrink-0 rounded-full bg-current";

const BASE_CLASSES = [
  "inline-flex items-center",
  BADGE_GAP,
  BADGE_PADDING,
  "rounded-sm border whitespace-nowrap",
  "text-dashboard-caption",
].join(" ");

/** Fill, border and text color per status (contract §2). */
const STATUS_CLASSES: Record<StatusBadgeStatus, string> = {
  ready:
    "bg-accent-success-green/12 light:bg-transparent border-accent-success-green/26 text-accent-success-green",
  processing: "bg-accent-electric-sky/12 border-accent-electric-sky/26 text-accent-electric-sky",
  pending: "bg-text-primary/6 border-text-primary/12 text-text-secondary",
  failed:
    "bg-accent-coral-pulse/12 light:bg-transparent border-accent-coral-pulse/26 text-accent-coral-pulse",
};

export function StatusBadge({ status, children, className, ...rest }: StatusBadgeProps) {
  const classes = [BASE_CLASSES, STATUS_CLASSES[status], className].filter(Boolean).join(" ");

  return (
    <span {...rest} className={classes}>
      {/* Decorative: the label carries the meaning. First child = inline start (right in RTL). */}
      <span aria-hidden="true" className={DOT_CLASSES} />
      <span>{children}</span>
    </span>
  );
}

/*
 * MUNSIT AI — generic Badge (PP-01, obligation O-7). Contract:
 * docs/phases/pp-01-shared-components.md §8. A static label chip for categories (content type,
 * difficulty, counts). StatusBadge stays the processing-status badge; this does not replace it.
 * Values are the chip already repeated across Collections, Favorites and Question Bank: radius 8,
 * padding 3 / 10, 1px tone 26% border, tone 12% fill, Dashboard/Caption in the tone.
 * Light theme: Info, Success, Danger and Warning text sit below 4.5:1 on their 12% tint (measured
 * 4.19–4.26:1), so their fill is removed in Light only (A-11, FC-02 / PP-01). Dark is unchanged.
 */

export type BadgeTone = "sky" | "info" | "success" | "danger" | "warning" | "neutral";

export type BadgeProps = {
  tone?: BadgeTone;
  /** Optional decorative icon at the inline start (size 14). */
  icon?: IconName;
  children: ReactNode;
  /** Layout only. */
  className?: string;
} & Omit<
  WithoutEventHandlers<ComponentPropsWithRef<"span">>,
  "className" | "children" | "role" | "tabIndex" | "dangerouslySetInnerHTML"
>;

const TONE_CLASSES: Record<BadgeTone, string> = {
  sky: "border-accent-electric-sky/26 bg-accent-electric-sky/12 text-accent-electric-sky",
  info: "border-accent-info-blue/26 bg-accent-info-blue/12 light:bg-transparent text-accent-info-blue",
  success:
    "border-accent-success-green/26 bg-accent-success-green/12 light:bg-transparent text-accent-success-green",
  danger:
    "border-accent-coral-pulse/26 bg-accent-coral-pulse/12 light:bg-transparent text-accent-coral-pulse",
  warning:
    "border-semantic-warning/30 bg-semantic-warning/12 light:bg-transparent text-semantic-warning",
  neutral: "border-text-primary/12 bg-text-primary/4 text-text-secondary",
};

const CHIP_CLASSES =
  "inline-flex shrink-0 items-center gap-[6px] rounded-sm border px-[10px] py-[3px] text-dashboard-caption";

export function Badge({ tone = "neutral", icon, children, className, ...rest }: BadgeProps) {
  return (
    <span
      {...rest}
      className={[CHIP_CLASSES, TONE_CLASSES[tone], className].filter(Boolean).join(" ")}
    >
      {icon ? <Icon name={icon} size={14} /> : null}
      {children}
    </span>
  );
}
