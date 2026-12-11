"use client";

import { ControlGlyph } from "./ControlGlyph";

/*
 * View Switcher (Figma `2261:1453`): Grid / List toggle used by the Lectures, Summaries and Notes
 * toolbars. 4 padding, radius 12, white 4% fill, Sky 12% border; 36 × 36 items, radius 9; the
 * selected item has a Sky 14% fill and a Sky 32% border.
 *
 * A radio group: one tab stop, arrow keys move and select (WAI-ARIA radio pattern).
 */

export type LibraryView = "grid" | "list";

const VIEWS = ["list", "grid"] as const;

export interface ViewSwitcherProps {
  view: LibraryView;
  onViewChange: (view: LibraryView) => void;
  label: string;
  gridLabel: string;
  listLabel: string;
  /** Data attribute set on each item (value = view), used by tests. */
  itemAttribute?: `data-${string}`;
  /** Layout only. */
  className?: string;
}

export function ViewSwitcher({
  view,
  onViewChange,
  label,
  gridLabel,
  listLabel,
  itemAttribute = "data-view",
  className = "",
}: ViewSwitcherProps) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`flex items-center gap-[4px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 p-[4px] ${className}`}
    >
      {VIEWS.map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={view === v}
          aria-label={v === "grid" ? gridLabel : listLabel}
          {...{ [itemAttribute]: v }}
          onClick={() => onViewChange(v)}
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              const next = v === "grid" ? "list" : "grid";
              onViewChange(next);
              e.currentTarget.parentElement
                ?.querySelector<HTMLButtonElement>(`[${itemAttribute}="${next}"]`)
                ?.focus();
            }
          }}
          tabIndex={view === v ? 0 : -1}
          className={`flex size-[36px] cursor-pointer items-center justify-center rounded-[9px] border transition-colors duration-fast ease-standard focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky ${
            view === v
              ? "border-accent-electric-sky/32 bg-accent-electric-sky/14 text-accent-electric-sky"
              : "border-transparent text-text-secondary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-text-primary/5"
          }`}
        >
          <ControlGlyph name={v} />
        </button>
      ))}
    </div>
  );
}
