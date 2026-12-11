"use client";

import { useId, type ReactNode } from "react";

/*
 * Choice List: a native radio group drawn as selectable rows, used by the Create Summary modal
 * (Figma `2391:3821`), Move To Folder (`2432:4265`) and Link Lecture (`2432:4322`) dialogs.
 * Row: radius 12, padding 12 × 14, Sky 12% border, white 3% fill; selected: Sky 50% border,
 * Sky 8% fill, filled 18 px radio dot. Native inputs give arrow-key selection and form semantics.
 */

export interface Choice {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  /** Trailing chip, e.g. "ملخص تفصيلي موجود". */
  badge?: ReactNode;
}

export interface ChoiceListProps {
  legend: string;
  /** Visually hide the legend when the dialog title already names the choice. */
  hideLegend?: boolean;
  choices: readonly Choice[];
  value: string | null;
  onValueChange: (value: string) => void;
  /** Layout: one column (default) or wrapping chips for short options. */
  layout?: "rows" | "inline";
  /** Data attribute set on each input (value = choice value), used by tests. */
  itemAttribute?: `data-${string}`;
}

export function ChoiceList({
  legend,
  hideLegend = false,
  choices,
  value,
  onValueChange,
  layout = "rows",
  itemAttribute = "data-choice",
}: ChoiceListProps) {
  const name = useId();
  return (
    <fieldset className="flex min-w-0 flex-col gap-[10px]">
      <legend
        className={
          hideLegend ? "sr-only" : "mb-[10px] text-dashboard-body-medium text-text-primary"
        }
      >
        {legend}
      </legend>
      <div
        className={
          layout === "inline" ? "grid gap-[10px] rail:grid-cols-3" : "flex flex-col gap-[10px]"
        }
      >
        {choices.map((c) => {
          const checked = value === c.value;
          return (
            <label
              key={c.value}
              className={`flex cursor-pointer items-center gap-[12px] rounded-[12px] border px-[14px] py-[12px] transition-colors duration-fast ease-standard has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent-electric-sky ${
                checked
                  ? "border-accent-electric-sky/50 bg-accent-electric-sky/8"
                  : "border-accent-electric-sky/12 bg-text-primary/3 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-text-primary/5"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={c.value}
                checked={checked}
                onChange={() => onValueChange(c.value)}
                className="peer sr-only"
                {...{ [itemAttribute]: c.value }}
              />
              <span
                aria-hidden="true"
                className={`flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                  checked ? "border-accent-electric-sky" : "border-text-muted"
                }`}
              >
                {checked ? (
                  <span className="size-[8px] rounded-full bg-accent-electric-sky" />
                ) : null}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
                <span className="text-dashboard-body-medium text-text-primary">{c.label}</span>
                {c.description ? (
                  <span className="text-dashboard-caption text-text-secondary">
                    {c.description}
                  </span>
                ) : null}
              </span>
              {c.badge ? (
                <span className="shrink-0 rounded-sm border border-accent-electric-sky/26 bg-accent-electric-sky/10 px-[8px] py-[2px] text-dashboard-caption text-accent-electric-sky">
                  {c.badge}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
