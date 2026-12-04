import { describe, expect, it } from "vitest";

import arAuth from "@/i18n/messages/ar/authentication.json";
import enAuth from "@/i18n/messages/en/authentication.json";

import {
  applyCodeInput,
  boxLabel,
  codeDigits,
  emptyCode,
  firstEmptyIndex,
  isCodeComplete,
  splitEmailTemplate,
  VERIFY_CODE_LENGTH,
} from "./verify-code";

/* Verify Email code helpers (Phase 21 Increment C). The length is a parameter (Q-1 is open). */

describe("verify code helpers", () => {
  it("the visual default is six, and nothing else is assumed", () => {
    expect(VERIFY_CODE_LENGTH).toBe(6);
    expect(emptyCode(4)).toEqual(["", "", "", ""]);
    expect(emptyCode(8)).toHaveLength(8);
  });

  it("codeDigits keeps ASCII digits only", () => {
    expect(codeDigits(" 12-3a4\n56 ")).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(codeDigits("١٢٣")).toEqual([]); // Arabic-Indic digits are not the code's charset
    expect(codeDigits("abc")).toEqual([]);
  });

  it("firstEmptyIndex and isCodeComplete", () => {
    expect(firstEmptyIndex(["1", "", "3"])).toBe(1);
    expect(firstEmptyIndex(["1", "2", "3"])).toBe(2);
    expect(isCodeComplete(["1", "2", "3"])).toBe(true);
    expect(isCodeComplete(["1", "", "3"])).toBe(false);
    expect(isCodeComplete([])).toBe(false);
  });

  it.each([4, 6, 8])("a full-code paste fills all %i boxes wherever it lands", (length) => {
    const pasted = "98765432109".slice(0, length);
    const result = applyCodeInput(emptyCode(length), length - 1, ` ${pasted} `);
    expect(result.code.join("")).toBe(pasted);
    expect(result.focus).toBe(length - 1);
  });

  it("a longer paste keeps the first `length` digits", () => {
    expect(applyCodeInput(emptyCode(4), 0, "123456").code).toEqual(["1", "2", "3", "4"]);
  });

  it("a partial value fills from the box onward and focuses the next box", () => {
    const result = applyCodeInput(["1", "", "", "", "", ""], 1, "23");
    expect(result.code).toEqual(["1", "2", "3", "", "", ""]);
    expect(result.focus).toBe(3);
  });

  it("typing in the last box stays on the last box", () => {
    expect(applyCodeInput(["1", "2", "3", ""], 3, "4").focus).toBe(3);
  });

  it("a value without digits changes nothing", () => {
    const result = applyCodeInput(["1", "", ""], 1, "x");
    expect(result.code).toEqual(["1", "", ""]);
    expect(result.focus).toBe(1);
  });

  it("boxLabel fills the template with Latin numerals", () => {
    expect(boxLabel(arAuth.verify.boxLabel, 2, 6)).toBe("الرقم 2 من 6");
    expect(boxLabel(enAuth.verify.boxLabel, 1, 4)).toBe("Digit 1 of 4");
  });

  it("the approved body templates have exactly one {email}", () => {
    expect(splitEmailTemplate(arAuth.verify.body)).toEqual({
      before: "بعتنا كود تأكيد على ",
      after: ". اكتبه هنا علشان نفعّل حسابك.",
    });
    expect(splitEmailTemplate(enAuth.verify.body)).toEqual({
      before: "We sent a verification code to ",
      after: ". Enter it below to activate your account.",
    });
    expect(splitEmailTemplate("no placeholder")).toBeNull();
    expect(splitEmailTemplate("{email} {email}")).toBeNull();
  });

  it("D-1: the description does not hard-code a code length", () => {
    for (const body of [arAuth.verify.body, enAuth.verify.body]) {
      expect(body).not.toMatch(/[0-9٠-٩]/);
    }
  });
});
