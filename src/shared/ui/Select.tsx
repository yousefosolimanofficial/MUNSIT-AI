import { useId, type ReactNode, type Ref, type SelectHTMLAttributes } from "react";

import {
  describedBy,
  FIELD_BORDER,
  FIELD_DESCRIPTION,
  FIELD_LABEL,
  FIELD_SURFACE,
  FIELD_WRAPPER,
  FieldError,
  hasMessage,
} from "./internal/field";

/*
 * MUNSIT AI — Select (PP-01, obligation O-2). Contract: docs/phases/pp-01-shared-components.md §3.
 * A native <select> on the Input field surface (46 high). Native on purpose: platform keyboard,
 * type-ahead, mobile pickers and screen-reader support, and Menu is not a Select (Phase 03 §2.1).
 * The platform arrow is kept (no chevron icon exists in the approved set). Options are children.
 */

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "multiple"> {
  label: ReactNode;
  description?: ReactNode;
  error?: string;
  /** `<option>` / `<optgroup>` elements. */
  children: ReactNode;
  ref?: Ref<HTMLSelectElement>;
  /** Layout only, on the outer wrapper. */
  className?: string;
}

export function Select({
  label,
  description,
  error,
  id,
  className,
  children,
  ref,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const descriptionId = `${fieldId}-description`;
  const messageId = `${fieldId}-message`;
  const isError = hasMessage(error);

  return (
    <div className={[FIELD_WRAPPER, className].filter(Boolean).join(" ")}>
      <label htmlFor={fieldId} className={FIELD_LABEL}>
        {label}
      </label>
      {description ? (
        <p id={descriptionId} className={FIELD_DESCRIPTION}>
          {description}
        </p>
      ) : null}
      <select
        {...rest}
        ref={ref}
        id={fieldId}
        className={`${FIELD_SURFACE} h-[46px] cursor-pointer ${isError ? FIELD_BORDER.error : FIELD_BORDER.default}`}
        aria-describedby={describedBy(
          ariaDescribedBy,
          description ? descriptionId : false,
          isError && messageId,
        )}
        aria-invalid={isError ? true : ariaInvalid}
      >
        {children}
      </select>
      {isError ? <FieldError id={messageId}>{error}</FieldError> : null}
    </div>
  );
}
