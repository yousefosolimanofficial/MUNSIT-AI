"use client";

import {
  useEffect,
  useId,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";

import { applyCodeInput, boxLabel, firstEmptyIndex } from "../model/verify-code";
import { CODE_BOX, FIELD_DEFAULT, FIELD_DISABLED, FIELD_ERROR } from "./auth-styles";

/*
 * `Auth / Code Box` group (Phase 21 Increment C; design-values §17.8). Presentational and controlled:
 * the form owns the value and validation, this component owns typing, paste and keyboard movement.
 *
 * - Length = `value.length`: configurable, never fixed at six (Q-1 is open).
 * - The boxes run left to right in both locales (`dir="ltr"`, contract §5). Arrow keys follow the
 *   physical direction: Left = previous box, Right = next box. Home and End jump to the first box and
 *   the first empty box.
 * - Focus never lands past the first empty box: focusing a later box moves focus back to it, and
 *   those later boxes are out of the Tab order (`tabIndex=-1`), so Tab moves on to the next control.
 * - Typing a digit fills the box and moves on; non-digits are ignored. Backspace clears the box, or
 *   the previous one when the box is already empty. Delete clears the box.
 * - Paste: a value with at least `length` digits fills the whole code wherever it is pasted;
 *   a shorter one fills the boxes from the focused box onward. One-time-code autofill (the first
 *   box) is handled the same way.
 * - One visible group label (`aria-labelledby`); each box is named "الرقم n من total". The error
 *   helper is linked with `aria-describedby`, and every box is `aria-invalid` while it shows.
 */

export interface AuthCodeInputProps {
  /** One string per box: "" or one digit. Its length is the code length. */
  value: readonly string[];
  onChange: (next: string[]) => void;
  /** Visible group label ("كود التأكيد"). */
  label: string;
  /** Screen-reader name template for each box, with `{n}` and `{total}`. */
  boxLabelTemplate: string;
  /** Inline error. Non-empty → every box in the Error state. */
  error?: string;
  disabled?: boolean;
  /** Focus the first empty box on mount (the screen's default focus). */
  autoFocus?: boolean;
}

export function AuthCodeInput({
  value,
  onChange,
  label,
  boxLabelTemplate,
  error,
  disabled = false,
  autoFocus = false,
}: AuthCodeInputProps) {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const length = value.length;
  const hasError = Boolean(error);

  const focusBox = (index: number) => {
    const target = boxes.current[Math.max(0, Math.min(index, length - 1))];
    target?.focus();
    target?.select();
  };

  // Focus that depends on a new value is applied after the render that shows it, so the
  // "never past the first empty box" rule reads the updated value.
  const pendingFocus = useRef<number | null>(null);
  useEffect(() => {
    if (pendingFocus.current === null) return;
    const index = pendingFocus.current;
    pendingFocus.current = null;
    focusBox(index);
  });

  useEffect(() => {
    if (!autoFocus) return;
    boxes.current[firstEmptyIndex(value)]?.focus();
    // Mount only: later focus follows the user's input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const write = (index: number, text: string) => {
    const result = applyCodeInput(value, index, text);
    pendingFocus.current = result.focus;
    onChange(result.code);
  };

  const clear = (index: number) => {
    const next = [...value];
    next[index] = "";
    onChange(next);
  };

  const handleInput = (index: number) => (event: ChangeEvent<HTMLInputElement>) => {
    const text = event.currentTarget.value;
    if (text === "") {
      clear(index);
      return;
    }
    // A filled box receives its old digit plus the new one when the caret was not on a selection:
    // keep only the new characters.
    const current = value[index] ?? "";
    const typed = current !== "" && text.length > 1 ? text.replace(current, "") : text;
    write(index, typed);
  };

  const handleKeyDown = (index: number) => (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case "Backspace":
        event.preventDefault();
        if ((value[index] ?? "") !== "") clear(index);
        else if (index > 0) {
          pendingFocus.current = index - 1;
          clear(index - 1);
        }
        break;
      case "Delete":
        event.preventDefault();
        clear(index);
        break;
      case "ArrowLeft":
        event.preventDefault();
        focusBox(index - 1);
        break;
      case "ArrowRight":
        event.preventDefault();
        focusBox(Math.min(index + 1, firstEmptyIndex(value)));
        break;
      case "Home":
        event.preventDefault();
        focusBox(0);
        break;
      case "End":
        event.preventDefault();
        focusBox(firstEmptyIndex(value));
        break;
      default:
        break;
    }
  };

  const handlePaste = (index: number) => (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    write(index, event.clipboardData.getData("text"));
  };

  const handleFocus = (index: number) => () => {
    const allowed = firstEmptyIndex(value);
    if (index > allowed) focusBox(allowed);
    else boxes.current[index]?.select();
  };

  const state = disabled ? FIELD_DISABLED : hasError ? FIELD_ERROR : FIELD_DEFAULT;

  return (
    <div data-auth-code="" className="flex flex-col gap-2">
      <p id={labelId} className="text-auth-form-label text-text-primary text-start">
        {label}
      </p>
      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={hasError ? errorId : undefined}
        dir="ltr"
        data-auth-code-boxes=""
        className="grid justify-center gap-2 rail:gap-3"
        style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 60px))` }}
      >
        {value.map((char, index) => (
          <input
            // The boxes are positional: their order never changes.
            key={index}
            ref={(node) => {
              boxes.current[index] = node;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            spellCheck={false}
            value={char}
            disabled={disabled}
            // Boxes past the first empty one are out of the Tab order, so Tab leaves the group
            // instead of being sent back by the focus rule (no forward keyboard dead end).
            tabIndex={index > firstEmptyIndex(value) ? -1 : undefined}
            aria-label={boxLabel(boxLabelTemplate, index + 1, length)}
            aria-invalid={hasError || undefined}
            data-auth-code-box={index}
            onChange={handleInput(index)}
            onKeyDown={handleKeyDown(index)}
            onPaste={handlePaste(index)}
            onFocus={handleFocus(index)}
            className={`${CODE_BOX} ${state}`}
          />
        ))}
      </div>
      {hasError ? (
        <p id={errorId} className="text-auth-form-helper text-accent-coral-pulse text-start">
          {error}
        </p>
      ) : null}
    </div>
  );
}
