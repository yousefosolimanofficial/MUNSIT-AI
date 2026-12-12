"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

/*
 * MUNSIT AI — Tooltip (PP-01, obligation O-6). Contract: docs/phases/pp-01-shared-components.md §7.
 * A short supplementary description for a control, shown on pointer hover and on keyboard focus,
 * hidden on Escape, blur and pointer leave (WCAG 1.4.13: dismissible, hoverable, persistent).
 * The trigger keeps its own accessible name; the tooltip is linked with aria-describedby, so it
 * never carries essential information. Not for touch-only content or interactive content.
 * Surface from the approved chart tooltip (design-values, Performance Chart): Graphite, 1px Sky
 * 50% border, radius 10, padding 8 / 12, shadow 0 6 16 Void Black 45%. No entry animation.
 */

export interface TooltipTriggerProps {
  "aria-describedby": string;
}

export interface TooltipProps {
  /** Tooltip text. */
  content: ReactNode;
  /** Renders the trigger; spread the props on the focusable element. */
  children: (props: TooltipTriggerProps) => ReactNode;
  /** Block side, default `top`. Inline position is centred on the trigger. */
  side?: "top" | "bottom";
}

const SIDE = {
  top: "bottom-full mb-[8px]",
  bottom: "top-full mt-[8px]",
} as const;

export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  const id = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <span
      className="relative inline-flex"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setOpen(true);
      }}
      onPointerLeave={() => setOpen(false)}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) setOpen(true);
      }}
      onBlur={() => setOpen(false)}
    >
      {children({ "aria-describedby": id })}
      <span
        id={id}
        role="tooltip"
        hidden={!open}
        className={`absolute start-1/2 z-50 w-max max-w-[240px] -translate-x-1/2 rtl:translate-x-1/2 rounded-[10px] border border-accent-electric-sky/50 bg-color-surface-graphite px-[12px] py-[8px] text-dashboard-caption text-text-primary shadow-[0_6px_16px_color-mix(in_oklab,var(--color-surface-void-black)_45%,transparent)] ${SIDE[side]}`}
      >
        {content}
      </span>
    </span>
  );
}
