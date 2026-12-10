# ADR-007: Light, Dark and System themes (replaces dark-only)

- **Status:** **Implemented and closed** (PR #124, merged 2026-12-10 as `02d008c`). The Light
  palette was **approved by the owner** after visual and browser review (2026-12-10). Figma has no
  Light mode, so no Light value is Figma-verified ([design-values §21](../design-values.md#21-theme-system-adr-007--token-audit-and-proposed-light-palette)).
- **Supersedes:** the "dark-only" rule in `CLAUDE.md`, README §Design and ADR-001 context. The
  read-only Design System Reference is unchanged and still defines the Dark values.

## Decision

1. Three preferences: `light`, `dark`, `system`. Default `system`, which follows
   `prefers-color-scheme` live.
2. Stored in `localStorage["munsit-theme"]`. A missing or invalid value means `system`. Storage
   failures fall back to memory for the session.
3. **Dark stays the Figma source of truth and must not change visually.** The `@theme static`
   values remain the Figma Dark values; `[data-theme="dark"]` re-declares them so a subtree can
   force Dark inside a Light page.
4. **Light is a semantic override, not an inversion.** `[data-theme="light"]` overrides the same
   variable names with values chosen for WCAG 2.2 AA. Two role tokens were added because their
   meaning differs per theme: `--color-on-accent` (text on accent fills; was `void-black`) and
   `--color-scrim` (overlay backdrop; always near-black).
5. **Brand panels stay dark** in Light (`data-theme="dark"` on the Welcome hero, Upgrade card and
   upload quick action). In Light, the Horizontal logo uses a derived asset (owner request 2026-12-09): the original with only the wordmark set to Light text-primary `#0d1117`, the gradient symbol untouched, same size, no plate or filter.
6. **Scope:** App Shell (Sidebar, Rail, Drawer, top bars, bottom bar, More sheet), the shared
   components they use, Dashboard and (after #122 is integrated) Lecture Library.
7. **Excluded, Dark-only on purpose:** Landing, Authentication (`/login`, `/register`,
   `/forgot-password`, `/reset-password`, `/verify-email`) and the full-screen flashcard study
   route, in both locales. The excluded list is derived from `ROUTES`, so it cannot drift.
   Limitation: the development previews under `/dev/auth…` follow the user preference.
8. **Selectors:** desktop ThemeMenu (radio menu), and a three-way radio segment in the mobile More
   sheet. Both are labelled in Arabic and English and operable by keyboard.
9. **No theme-transition animation.**

## Applying the theme before first paint

An inline script (`THEME_INIT_SCRIPT`, `src/shared/theme/theme.ts`), written into the server HTML with
`useServerInsertedHTML` (never rendered as a client `<script>`, so a locale switch that re-mounts the
root layout does not warn), reads the
preference and the media query and sets `html[data-theme]` before the body paints, so there is no
flash. The app has no Content Security Policy today. If one is added, this script needs a nonce or
a hash; it has no external inputs.

After hydration, `ThemeController` keeps the attribute in sync with the preference, the OS and
route changes (`useSyncExternalStore` over `localStorage`, `storage` events and `matchMedia`).

`suppressHydrationWarning` is set on `<html>` only. It covers the one attribute the script sets
on purpose before React hydrates. It is one level deep, so every child still reports hydration
mismatches; it is not used to hide any other difference. Theme-dependent UI (the selected option)
renders from the server snapshot (`system`) and updates after hydration.

## Consequences

- Every new colour must use the semantic variables. Light values live only in `tokens.css`.
- New brand surfaces that must stay dark use `data-theme="dark"`.
- Visual review of Light is required for each new screen in scope.
