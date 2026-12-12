import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";

import { Icon } from "./Icon";
import {
  CHOICE_FOCUS,
  describedBy,
  FIELD_DESCRIPTION,
  FieldError,
  hasMessage,
} from "./internal/field";

/*
 * MUNSIT AI — Checkbox (PP-01, obligation O-3). Contract: docs/phases/pp-01-shared-components.md §4.
 * A native checkbox (visually hidden, still focusable and form-submitted) drawn as an 18px box.
 * The drawing follows the native state through `peer-checked:` / `peer-disabled:`, so controlled
 * (`checked`) and uncontrolled (`defaultChecked`) use work the same, with no client JavaScript.
 * Visual language: the Folders selection box (Electric Sky border, Sky 14% fill, check icon).
 */

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "children" | "className"
> {
  /** Visible label (the accessible name). Use `hideLabel` only where context names it visually. */
  label: ReactNode;
  hideLabel?: boolean;
  description?: ReactNode;
  error?: string;
  ref?: Ref<HTMLInputElement>;
  /** Layout and row container (e.g. a selectable card row), on the outer label. */
  className?: string;
}

/** Component constant: radius 5 on the 18px box (not a token). */
const BOX = [
  "flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border-2",
  "text-accent-electric-sky transition-colors duration-fast ease-standard",
  "[&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100",
  "peer-checked:border-accent-electric-sky peer-checked:bg-accent-electric-sky/14",
].join(" ");

/**
 * The 18px box. Must directly follow a `peer` checkbox input: it draws checked and focus from the
 * native state. Exported for selectable rows whose layout is not a plain label (Folders picker).
 */
export function CheckboxMark({
  invalid = false,
  focusRing = true,
  className,
}: {
  invalid?: boolean;
  /** False when the surrounding row already draws the focus ring. */
  focusRing?: boolean;
  /** Layout only. */
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={[
        BOX,
        invalid ? "border-accent-coral-pulse" : "border-text-muted",
        focusRing && CHOICE_FOCUS,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Icon name="check" size={14} />
    </span>
  );
}

export function Checkbox({
  label,
  hideLabel = false,
  description,
  error,
  id,
  className,
  ref,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const labelId = `${inputId}-label`;
  const messageId = `${inputId}-message`;
  const isError = hasMessage(error);

  return (
    <div className="flex flex-col gap-[6px]">
      <label
        htmlFor={inputId}
        className={[
          "flex cursor-pointer items-start gap-[12px] has-disabled:cursor-not-allowed has-disabled:opacity-60",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <input
          {...rest}
          ref={ref}
          id={inputId}
          type="checkbox"
          aria-labelledby={labelId}
          className="peer sr-only"
          aria-describedby={describedBy(
            ariaDescribedBy,
            description ? descriptionId : false,
            isError && messageId,
          )}
          aria-invalid={isError ? true : ariaInvalid}
        />
        <CheckboxMark invalid={isError} className="mt-[2px]" />
        <span className={hideLabel ? "sr-only" : "flex min-w-0 flex-1 flex-col gap-[2px]"}>
          <span id={labelId} className="text-dashboard-body text-text-primary">
            {label}
          </span>
          {description ? (
            <span id={descriptionId} className={FIELD_DESCRIPTION}>
              {description}
            </span>
          ) : null}
        </span>
      </label>
      {isError ? <FieldError id={messageId}>{error}</FieldError> : null}
    </div>
  );
}
