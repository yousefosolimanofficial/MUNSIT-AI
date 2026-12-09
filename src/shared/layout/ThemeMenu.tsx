"use client";

import type { KeyboardEvent } from "react";

import { THEME_PREFERENCES, type ThemePreference } from "@/shared/theme/theme";
import { useThemePreference } from "@/shared/theme/useTheme";
import { Menu, MenuItemRadio, MenuRadioGroup } from "@/shared/ui/Menu";
import { NavigationIconButton } from "@/shared/ui/NavigationIconButton";

/*
 * MUNSIT AI — appearance (theme) controls (Phase 05 D-S3; enabled by ADR-007).
 * Figma: `Theme Toggle` `2211:187`.
 *
 * ThemeMenu (Desktop / Tablet top bar):
 * - O-8 `NavigationIconButton` (`moon`, 40) opens a Phase 03 `Menu` with radio items: Light,
 *   Dark, System (default). Choosing one stores it (`munsit-theme`) and applies it at once.
 * - Keyboard (Phase 03 Menu contract §3.3): Enter, Space or ArrowDown open the menu on the first
 *   item; ArrowUp opens it on the last. The O-8 API takes no key handler, so the Menu's trigger
 *   `onKeyDown` sits on a `display: contents` wrapper: key events bubble to it from the button.
 *
 * ThemeSegments (Mobile More sheet): a radio group of three segments with roving focus (arrow
 * keys move and select, Home / End), styled like the More sheet's language switch.
 */

export interface ThemeMenuProps {
  labels: {
    appearance: string;
    theme: { dark: string; light: string; system: string };
  };
}

export function ThemeMenu({ labels }: ThemeMenuProps) {
  const [preference, setPreference] = useThemePreference();
  return (
    <Menu
      label={labels.appearance}
      trigger={(props) => (
        <span className="contents" onKeyDown={props.onKeyDown}>
          <NavigationIconButton
            ref={props.ref}
            icon="moon"
            label={labels.appearance}
            aria-haspopup={props["aria-haspopup"]}
            aria-expanded={props["aria-expanded"]}
            aria-controls={props["aria-controls"]}
            onClick={props.onClick}
          />
        </span>
      )}
    >
      <MenuRadioGroup
        value={preference}
        onValueChange={(value) => setPreference(value as ThemePreference)}
      >
        {THEME_PREFERENCES.map((value) => (
          <MenuItemRadio key={value} value={value} data-theme-option={value}>
            {labels.theme[value]}
          </MenuItemRadio>
        ))}
      </MenuRadioGroup>
    </Menu>
  );
}

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-accent-electric-sky";
const GROUP =
  "flex h-[38px] shrink-0 items-center gap-[2px] rounded-md border border-accent-electric-sky/12 bg-text-primary/4 p-xs";
const SEGMENT = [
  "flex h-[28px] items-center justify-center rounded-[9px] px-[10px] text-dashboard-caption whitespace-nowrap",
  "cursor-pointer transition-colors duration-base ease-standard",
  FOCUS_RING,
].join(" ");
const SEGMENT_CURRENT = "bg-accent-electric-sky/20 text-text-primary";
const SEGMENT_OTHER = "text-text-secondary";

export function ThemeSegments({ labels }: ThemeMenuProps) {
  const [preference, setPreference] = useThemePreference();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = THEME_PREFERENCES.indexOf(preference);
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const step: Record<string, number> = {
      ArrowDown: 1,
      ArrowUp: -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
    };
    let next: number | null = null;
    if (event.key in step) next = (index + (step[event.key] ?? 0) + 3) % 3;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = 2;
    if (next === null) return;
    event.preventDefault();
    const value = THEME_PREFERENCES[next] ?? "system";
    setPreference(value);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-theme-option="${value}"]`)?.focus();
  };

  return (
    <div role="radiogroup" aria-label={labels.appearance} className={GROUP} onKeyDown={onKeyDown}>
      {THEME_PREFERENCES.map((value) => {
        const checked = value === preference;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            data-theme-option={value}
            onClick={() => setPreference(value)}
            className={`${SEGMENT} ${checked ? SEGMENT_CURRENT : SEGMENT_OTHER}`}
          >
            {labels.theme[value]}
          </button>
        );
      })}
    </div>
  );
}
