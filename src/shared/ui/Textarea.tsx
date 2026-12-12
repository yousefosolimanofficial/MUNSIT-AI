import { useId, type ReactNode, type Ref, type TextareaHTMLAttributes } from "react";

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
 * MUNSIT AI — Textarea (PP-01, obligation O-1). Contract: docs/phases/pp-01-shared-components.md §2.
 * Multi-line sibling of Input: same label, field surface, borders, focus glow and inline error.
 * Server Component (no state). Controlled (`value`) and uncontrolled (`defaultValue`) both work
 * because every native attribute is forwarded.
 */

export interface TextareaProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "children"
> {
  /** Visible label; also the accessible name. */
  label: ReactNode;
  /** Optional help text under the label, linked with aria-describedby. */
  description?: ReactNode;
  /** Inline error. Non-empty → Error state, aria-invalid, aria-describedby. */
  error?: string;
  ref?: Ref<HTMLTextAreaElement>;
  /** Layout only, on the outer wrapper. */
  className?: string;
}

export function Textarea({
  label,
  description,
  error,
  id,
  rows = 3,
  className,
  ref,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  ...rest
}: TextareaProps) {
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
      <textarea
        {...rest}
        ref={ref}
        id={fieldId}
        rows={rows}
        className={`${FIELD_SURFACE} resize-y py-[10px] ${isError ? FIELD_BORDER.error : FIELD_BORDER.default}`}
        aria-describedby={describedBy(
          ariaDescribedBy,
          description ? descriptionId : false,
          isError && messageId,
        )}
        aria-invalid={isError ? true : ariaInvalid}
      />
      {isError ? <FieldError id={messageId}>{error}</FieldError> : null}
    </div>
  );
}
