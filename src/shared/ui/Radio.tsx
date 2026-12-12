"use client";

import {
  createContext,
  use,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

import {
  CHOICE_FOCUS,
  describedBy,
  FIELD_DESCRIPTION,
  FieldError,
  hasMessage,
} from "./internal/field";

/*
 * MUNSIT AI — Radio and RadioGroup (PP-01, obligation O-4).
 * Contract: docs/phases/pp-01-shared-components.md §5.
 * Native radios in a <fieldset> with a <legend>: arrow keys move the selection, Tab enters and
 * leaves the group, the form submits the value. A Tabs filter group is not a Radio group.
 * Visual language: the Choice List mark (18px ring, 2px border, 8px Electric Sky dot).
 */

/**
 * The 18px mark. Must directly follow a `peer` radio input: it draws checked, focus and disabled
 * from the native state, so it never needs a `checked` prop. Also used by `ChoiceList`.
 */
export function RadioMark({
  invalid = false,
  focusRing = true,
  className,
}: {
  invalid?: boolean;
  /** False when the surrounding row already draws the focus ring (Choice List). */
  focusRing?: boolean;
  /** Layout only (e.g. a top offset). */
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={[
        "flex size-[18px] shrink-0 items-center justify-center rounded-full border-2",
        invalid ? "border-accent-coral-pulse" : "border-text-muted",
        "peer-checked:border-accent-electric-sky",
        "[&>span]:hidden peer-checked:[&>span]:block",
        focusRing && CHOICE_FOCUS,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span className="size-[8px] rounded-full bg-accent-electric-sky" />
    </span>
  );
}

interface GroupContext {
  name: string;
  value: string | undefined;
  setValue: (value: string) => void;
  disabled: boolean;
  invalid: boolean;
}

const RadioGroupContext = createContext<GroupContext | null>(null);

export interface RadioGroupProps {
  /** Visible legend: the group's accessible name. */
  legend: ReactNode;
  hideLegend?: boolean;
  description?: ReactNode;
  error?: string;
  /** Controlled value. Omit it (and pass `defaultValue`) for uncontrolled use. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Form field name; generated when omitted. */
  name?: string;
  disabled?: boolean;
  /** `column` (default) or `row` (wraps). */
  orientation?: "column" | "row";
  children: ReactNode;
  /** Layout only. */
  className?: string;
}

export function RadioGroup({
  legend,
  hideLegend = false,
  description,
  error,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled = false,
  orientation = "column",
  children,
  className,
}: RadioGroupProps) {
  const generatedName = useId();
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const isError = hasMessage(error);
  const descriptionId = `${generatedName}-description`;
  const messageId = `${generatedName}-message`;

  const setValue = (next: string) => {
    if (!controlled) setInner(next);
    onValueChange?.(next);
  };

  return (
    <fieldset
      disabled={disabled}
      aria-describedby={describedBy(description ? descriptionId : false, isError && messageId)}
      aria-invalid={isError || undefined}
      className={["flex min-w-0 flex-col gap-[10px]", className].filter(Boolean).join(" ")}
    >
      <legend
        className={hideLegend ? "sr-only" : "mb-[4px] text-dashboard-body-medium text-text-primary"}
      >
        {legend}
      </legend>
      {description ? (
        <p id={descriptionId} className={FIELD_DESCRIPTION}>
          {description}
        </p>
      ) : null}
      <div
        className={
          orientation === "row"
            ? "flex flex-wrap gap-x-[20px] gap-y-[10px]"
            : "flex flex-col gap-[10px]"
        }
      >
        <RadioGroupContext
          value={{
            name: name ?? generatedName,
            value: current,
            setValue,
            disabled,
            invalid: isError,
          }}
        >
          {children}
        </RadioGroupContext>
      </div>
      {isError ? <FieldError id={messageId}>{error}</FieldError> : null}
    </fieldset>
  );
}

export interface RadioProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "children" | "className" | "value" | "name" | "checked" | "defaultChecked"
> {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  ref?: Ref<HTMLInputElement>;
  /** Layout only, on the outer label. */
  className?: string;
}

/** One option. Must sit inside a RadioGroup, which owns the name, value and change handling. */
export function Radio({
  value,
  label,
  description,
  id,
  className,
  ref,
  onChange,
  ...rest
}: RadioProps) {
  const group = use(RadioGroupContext);
  if (!group) throw new Error("Radio must be rendered inside a RadioGroup");
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const labelId = `${inputId}-label`;

  return (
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
        type="radio"
        aria-labelledby={labelId}
        name={group.name}
        value={value}
        checked={group.value === value}
        onChange={(event) => {
          onChange?.(event);
          group.setValue(value);
        }}
        aria-describedby={description ? descriptionId : undefined}
        className="peer sr-only"
      />
      <RadioMark invalid={group.invalid} className="mt-[2px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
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
  );
}
