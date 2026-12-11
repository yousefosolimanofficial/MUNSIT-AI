"use client";

import { Icon } from "@/shared/ui/Icon";
import { Menu, MenuItemRadio, MenuRadioGroup } from "@/shared/ui/Menu";

/*
 * Filter Dropdown (Figma `2261:1387`, Default `2261:1379` / Open `2261:1383`) with its Filter
 * Menu (`2261:1430`). The menu is the shared `Menu` (context variant: 220 wide, radius 14,
 * padding 6, gap 2 — the Figma Filter Menu values) with radio items; the shared item draws the
 * Figma check (16, Electric Sky) on the selected option.
 *
 * Trigger: 44 high, radius 12, padding 16, gap 12, white 4% fill, Sky 12% border; Open: Sky 6% fill,
 * Sky 50% border. Value `Dashboard/Body Medium`; chevron 18 at the inline end. Its accessible name
 * is "<field>، <value>", so it contains the visible value (WCAG 2.5.3).
 *
 * Shared by Lectures, Summaries and Notes (moved from the Lectures feature in Batch 01).
 */

export interface FilterOption {
  value: string;
  label: string;
  /** Status dot colour class (Status Filter Menu: 8px dots). */
  dotClassName?: string;
  /** Latin course names render in Inter, isolated LTR. */
  latin?: boolean;
}

export interface FilterDropdownProps {
  /** Field name, e.g. "المقرر". */
  fieldLabel: string;
  value: string;
  options: readonly FilterOption[];
  onValueChange: (value: string) => void;
  /** Trigger text when the first option is selected, if it differs from the menu label
   * (Figma: trigger "كل الحالات", menu item "الكل"). */
  firstOptionTriggerLabel?: string;
  /** Width / layout only. */
  className?: string;
}

const TRIGGER =
  "flex h-[44px] min-w-0 cursor-pointer items-center gap-[12px] rounded-[12px] border border-accent-electric-sky/12 bg-text-primary/4 px-[16px] text-start text-dashboard-body-medium text-text-primary transition-colors duration-fast ease-standard aria-expanded:border-accent-electric-sky/50 aria-expanded:bg-accent-electric-sky/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-electric-sky";

export function FilterDropdown({
  fieldLabel,
  value,
  options,
  onValueChange,
  firstOptionTriggerLabel,
  className,
}: FilterDropdownProps) {
  const selected = options.find((option) => option.value === value) ?? options[0];
  const triggerLabel =
    selected === options[0] && firstOptionTriggerLabel ? firstOptionTriggerLabel : selected?.label;
  return (
    <Menu
      label={fieldLabel}
      align="start"
      trigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={`${fieldLabel}، ${triggerLabel ?? ""}`}
          data-filter={fieldLabel}
          className={`${TRIGGER} ${className ?? ""}`}
        >
          <span className="min-w-0 flex-1 truncate">
            <bdi dir="auto">{triggerLabel}</bdi>
          </span>
          <span className="flex shrink-0 text-text-secondary">
            <Icon name="chevDown" size={18} />
          </span>
        </button>
      )}
    >
      <MenuRadioGroup value={value} onValueChange={onValueChange} label={fieldLabel}>
        {options.map((option) => (
          <MenuItemRadio key={option.value} value={option.value}>
            <span className="flex min-w-0 items-center gap-[10px]">
              {option.dotClassName ? (
                <span
                  aria-hidden="true"
                  className={`size-[8px] shrink-0 rounded-full ${option.dotClassName}`}
                />
              ) : null}
              <span className={`truncate ${option.latin ? "font-sans" : ""}`}>
                <bdi dir="auto">{option.label}</bdi>
              </span>
            </span>
          </MenuItemRadio>
        ))}
      </MenuRadioGroup>
    </Menu>
  );
}
