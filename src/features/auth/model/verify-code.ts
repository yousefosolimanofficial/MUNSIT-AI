/*
 * Email verification code helpers (Phase 21, Increment C; contract
 * docs/phases/phase-21-verify-email-contract.md). Pure functions, no I/O.
 *
 * The code length is NOT final: the backend has not confirmed the exact OTP format (Q-1). Six is
 * the approved visual default (D-7); every consumer takes the length as a parameter.
 */

/** Approved visual default (six boxes). Configurable everywhere; not a backend contract. */
export const VERIFY_CODE_LENGTH = 6;

/**
 * Password-reset code length (Phase 21 A3): six digits, confirmed by the backend contract
 * (`reset-password` `otp (6)`, CONTRACT.md §2) and the owner's A3 decision.
 */
export const RESET_CODE_LENGTH = 6;

/** One code character: a single ASCII digit (current backend source: a numeric code). */
const DIGIT = /^[0-9]$/;

/** The digits of a typed or pasted value, in order. Anything else is dropped. */
export function codeDigits(value: string): string[] {
  return Array.from(value).filter((char) => DIGIT.test(char));
}

/** An empty code of `length` boxes. */
export function emptyCode(length: number): string[] {
  return Array.from({ length }, () => "");
}

/** Index of the first empty box, or `length - 1` when every box is filled. */
export function firstEmptyIndex(code: readonly string[]): number {
  const index = code.findIndex((char) => char === "");
  return index === -1 ? code.length - 1 : index;
}

/** Whether every box holds one digit. */
export function isCodeComplete(code: readonly string[]): boolean {
  return code.length > 0 && code.every((char) => DIGIT.test(char));
}

/**
 * Applies typed or pasted text at box `index`. A value with at least `length` digits replaces the
 * whole code (a full-code paste, wherever it lands); otherwise the digits fill the boxes from
 * `index` onward. Returns the new code and the box to focus next (the one after the last digit
 * written, or the last box).
 */
export function applyCodeInput(
  code: readonly string[],
  index: number,
  text: string,
): { code: string[]; focus: number } {
  const digits = codeDigits(text);
  const length = code.length;
  if (digits.length === 0) return { code: [...code], focus: index };
  if (digits.length >= length) {
    const next = digits.slice(0, length);
    return { code: next, focus: length - 1 };
  }
  const next = [...code];
  digits.forEach((digit, offset) => {
    const target = index + offset;
    if (target < length) next[target] = digit;
  });
  return { code: next, focus: Math.min(index + digits.length, length - 1) };
}

/** Fills a template such as "الرقم {n} من {total}" with Latin numerals (numerals stay LTR/Latin). */
export function boxLabel(template: string, n: number, total: number): string {
  return template.replace("{n}", String(n)).replace("{total}", String(total));
}

/**
 * Splits the approved body template around its one `{email}` placeholder, so the masked email can be
 * rendered in its own LTR isolate. `null` when the template has no single placeholder.
 */
export function splitEmailTemplate(template: string): { before: string; after: string } | null {
  const parts = template.split("{email}");
  if (parts.length !== 2) return null;
  return { before: parts[0] ?? "", after: parts[1] ?? "" };
}
