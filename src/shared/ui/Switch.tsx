"use client";

import { useState, type ButtonHTMLAttributes, type Ref } from "react";

/*
 * MUNSIT AI — Switch (PP-01, obligation O-5). Contract: docs/phases/pp-01-shared-components.md §6.
 * A `role="switch"` button (Space and Enter toggle it, `aria-checked` carries the state), drawn
 * exactly as the approved Settings toggle: 44 × 24 track, 18px thumb, Electric Sky when on.
 * An on/off setting that applies at once; for a choice submitted with a form, use Checkbox.
 * Name it with `aria-labelledby` (a visible row label) or `aria-label`.
 */

export interface SwitchProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "type" | "role" | "onChange" | "children" | "aria-checked" | "defaultChecked"
> {
  /** Controlled state. Omit it (and pass `defaultChecked`) for uncontrolled use. */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  ref?: Ref<HTMLButtonElement>;
  /** Layout only. */
  className?: string;
}

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";

export function Switch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  onClick,
  className,
  ref,
  ...rest
}: SwitchProps) {
  const [inner, setInner] = useState(defaultChecked);
  const controlled = checked !== undefined;
  const on = controlled ? checked : inner;

  return (
    <button
      {...rest}
      ref={ref}
      type="button"
      role="switch"
      aria-checked={on}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (!controlled) setInner(!on);
        onCheckedChange?.(!on);
      }}
      className={[
        "relative inline-flex h-[24px] w-[44px] shrink-0 items-center rounded-full transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-60",
        on ? "bg-accent-electric-sky" : "bg-text-primary/20",
        FOCUS,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span
        aria-hidden="true"
        className={`absolute top-[3px] size-[18px] rounded-full bg-text-primary shadow transition-[inset-inline-start] ${
          on ? "start-[23px]" : "start-[3px]"
        }`}
      />
    </button>
  );
}
