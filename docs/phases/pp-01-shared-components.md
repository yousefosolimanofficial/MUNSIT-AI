# PP-01 — Shared Components & Design System

Status: CLOSED — PR #136 squash-merged as `c8cc0fc` (main CI green). Scope: obligations O-1…O-7 (Phase 03 deferral, ADR-002), safe
adoption, Light-theme small-text contrast. Not a visual redesign: no new aesthetics, motion,
gradients, typography or dependencies (visual design freeze; PP-04 needs owner-provided references).

## 1. Contract source

No Figma component set exists for these seven. Each contract reuses values already approved and
shipped: the Input contract (`Settings / Profile Input` 2461:591) for text fields, the Settings
Toggle (2461:564) for Switch, the Choice List mark (2391:3821) for Radio, the Folders selection box
for Checkbox, the Performance Chart tooltip surface (design-values) for Tooltip, and the chip
repeated across Collections, Favorites and Question Bank for the generic Badge. Nothing invented.

All live in `src/shared/ui`; shared field pieces in `src/shared/ui/internal/field.tsx`. Tests:
`src/shared/ui/FormControls.test.tsx`, `tests/e2e/pp-01-shared-components.spec.ts`. Preview:
`/dev/components` (section "PP-01 shared components").

## 2. Textarea (O-1)

`label` (accessible name), `description?`, `error?`, all native textarea props (controlled or
uncontrolled), `rows` default 3, resize vertical. Input field surface: Surface / Ink, 1px Text /
Muted border (Coral 70% in error), radius 12, padding 10 / 14, Sky 25% focus glow, disabled 60%.
Description and error linked with `aria-describedby`; error sets `aria-invalid`.

## 3. Select (O-2)

Native `<select>` on the same surface, 46 high; options are children. Same label / description /
error API. Platform arrow kept (no chevron in the approved icon set). Menu is not a Select.

## 4. Checkbox (O-3)

Native checkbox (visually hidden, focusable, form-submitted) + 18px box (radius 5, 2px Text / Muted
border; checked: Electric Sky border, Sky 14% fill, check 14). `label`, `hideLabel?`,
`description?`, `error?`. Named by its label only (`aria-labelledby`). `CheckboxMark` is exported
for selectable rows whose layout is not a plain label.

## 5. Radio / RadioGroup (O-4)

`RadioGroup`: `<fieldset>` + `<legend>`, `value`/`onValueChange` or `defaultValue`, `name?`,
`disabled?`, `error?`, `description?`, `orientation` column | row. `Radio`: `value`, `label`,
`description?`, `disabled?`; must be inside a group. Native arrow-key selection. Mark: 18px ring,
2px border, 8px Sky dot. `RadioMark` is shared with `ChoiceList`. A Tabs filter group is not Radio.

## 6. Switch (O-5)

`role="switch"` button, `checked`/`onCheckedChange` or `defaultChecked`, `disabled`. Exactly the
Settings toggle: 44 × 24 track, 18px thumb at the inline start (mirrors in RTL), Sky when on, Text
Primary 20% when off, 2px Sky focus outline, disabled 60%. Named with `aria-labelledby` or
`aria-label`. For a form-submitted choice use Checkbox.

## 7. Tooltip (O-6)

Render-prop trigger receives `aria-describedby`. Opens on mouse hover and keyboard focus; closes
on Escape, blur and pointer leave; hoverable (WCAG 1.4.13). Supplementary only; the trigger keeps
its own name. Surface: Graphite, 1px Sky 50%, radius 10, padding 8 / 12, shadow 0 6 16 Void Black
45%; `side` top | bottom. No entry animation. No product screen adopted it yet (no consumer needs
one); available for the first.

## 8. Generic Badge (O-7)

`Badge` in `Badge.tsx` next to `StatusBadge` (which it does not replace). `tone` sky | info |
success | danger | warning | neutral (default), `icon?`. Radius 8, padding 3 / 10, 1px tone 26%
border, tone 12% fill, Dashboard/Caption. Light only: info, success, danger and warning drop the
fill (their text measured 4.19–4.26:1 on the tint).

## 9. Adoption (existing controls migrated)

| Screen                                                     | Before                       | After                       |
| ---------------------------------------------------------- | ---------------------------- | --------------------------- |
| Settings notification toggles                              | local `role="switch"` button | `Switch` (identical visual) |
| Choice List (Summaries, Notes dialogs)                     | local radio mark             | `RadioMark` (identical)     |
| Collections / Favorites type chip                          | local chip                   | `Badge`                     |
| Question Bank difficulty, status, mode, type, review chips | local chips                  | `Badge`                     |
| Folders create dialog description                          | native textarea              | `Textarea` (matches Input)  |
| Folder "add items" picker                                  | native accent checkbox       | `CheckboxMark`              |
| Presentation Coach setup                                   | native input + 2 selects     | `Input` + `Select`          |
| Live Recording header                                      | native input + select        | `Input` + `Select`          |
| Flashcards create                                          | native select + input        | `Select` + `Input`          |

Visual deltas, all toward the approved Input contract: field height 44 → 46, border Text / Muted,
focus border + glow instead of an outline. Not migrated on purpose: AI Tutor composer and Notes
editor body (chat / document canvases, not form fields), Notes editor compact sidebar fields (40px
on Void Black, no contract variant), Lecture notes form (unavailable demo), segmented radio cards
and chip filters (native radios already, card visuals are the design), interactive chips (timer,
toggle buttons), Folder row selection button.

## 10. Theme consistency (Light)

Axe sweep of every `/dev/fixtures/*` page in ar / en × Light / Dark. Dark and Arabic Light were
clean; English Light had 22 small-text failures (3.89–4.36:1), all tone text on its own 10–14%
tint. Fixed Light-only with the FC-02 `light:` variant (`light:bg-transparent`, border kept) in:
StatusBadge ready / failed, Dashboard course and goal chips, Lecture chips and favorite button,
Flashcards status, subject, deck and rating chips, Notes save status, Settings plan chips,
Summaries type chips and reader term chip, AI Tutor warning chip, Question Bank answer and timer
chips, Presentation Coach level chips. After: 0 violations on every fixture page in all four
combinations. Icon tiles (non-text, 3:1) unchanged. Dark unchanged everywhere.

## 11. Remaining (not done here)

- States only reachable by interaction (quiz review, study session) were not swept page by page;
  they share the fixed chips.
- Visual polish (button, card, motion, hover, typography refinements) is PP-04 and needs
  owner-provided external references first. Nothing visual was redesigned here.
- Checkbox indeterminate state not built (no consumer).
