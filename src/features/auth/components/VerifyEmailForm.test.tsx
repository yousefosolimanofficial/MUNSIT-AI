// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { NextIntlClientProvider } from "next-intl";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import arAuth from "@/i18n/messages/ar/authentication.json";
import enAuth from "@/i18n/messages/en/authentication.json";
import type { ResendVerificationOutcome, VerifyEmailOutcome } from "@/types/auth";

import { splitEmailTemplate } from "../model/verify-code";
import { AuthCodeInput } from "./AuthCodeInput";
import {
  VerifyEmailForm,
  type VerifyEmailFormCopy,
  type VerifyEmailPreview,
} from "./VerifyEmailForm";

/*
 * Verify Email (Phase 21 Increment C, UI only). Geometry, breakpoints and colours are checked in
 * Chromium (tests/e2e/auth-verify-email.spec.ts); axe's colour-contrast rule is disabled in jsdom.
 */

const AXE_OPTIONS = { rules: { "color-contrast": { enabled: false } } };
const MASKED = "m•••@example.com";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function copyFor(auth: typeof arAuth): VerifyEmailFormCopy {
  return {
    heading: auth.verify.heading,
    body: splitEmailTemplate(auth.verify.body),
    codeLabel: auth.verify.codeLabel,
    boxLabel: auth.verify.boxLabel,
    submit: auth.verify.submit,
    resend: auth.verify.resend,
    differentEmail: auth.verify.differentEmail,
    fallback: auth.verify.fallback,
    resendResult: auth.verify.resendResult,
    email: auth.forgot.email,
    emailPlaceholder: auth.placeholders.email,
    login: auth.register.login,
    success: auth.verify.success,
    invalidCode: auth.errors.invalidCode,
    rateLimited: auth.errors.rateLimited,
    unavailable: auth.errors.unavailable.verify,
    validation: {
      "validation.emailRequired": auth.validation.emailRequired,
      "validation.emailInvalid": auth.validation.emailInvalid,
    },
  };
}

const AR = copyFor(arAuth);

function renderForm({
  maskedEmail = MASKED,
  codeLength = 6,
  preview,
  copy = AR,
  locale = "ar",
  onVerify,
  onResend,
}: {
  onVerify?: (otp: string) => Promise<VerifyEmailOutcome>;
  onResend?: () => Promise<ResendVerificationOutcome>;
  maskedEmail?: string | null;
  codeLength?: number;
  preview?: VerifyEmailPreview;
  copy?: VerifyEmailFormCopy;
  locale?: "ar" | "en";
} = {}) {
  const user = userEvent.setup();
  const view = render(
    <NextIntlClientProvider locale={locale} messages={null}>
      <div dir={locale === "ar" ? "rtl" : "ltr"}>
        <VerifyEmailForm
          copy={copy}
          maskedEmail={maskedEmail}
          codeLength={codeLength}
          preview={preview}
          onVerify={onVerify}
          onResend={onResend}
        />
      </div>
    </NextIntlClientProvider>,
  );
  const boxes = () =>
    screen.queryAllByRole("textbox").filter((el) => el.closest("[data-auth-code]"));
  return { user, view, boxes };
}

const values = (boxes: HTMLElement[]) => boxes.map((box) => (box as HTMLInputElement).value);

function spyNetwork() {
  const fetchSpy = vi.fn();
  vi.stubGlobal("fetch", fetchSpy);
  return fetchSpy;
}

describe("VerifyEmailForm: code view", () => {
  it("renders the approved copy, the masked email in an LTR isolate and the actions", () => {
    const { view, boxes } = renderForm();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(AR.heading);
    const email = view.container.querySelector("bdi[data-verify-email]");
    expect(email?.textContent).toBe(MASKED);
    expect(email?.getAttribute("dir")).toBe("ltr");
    expect(email?.closest("p")?.textContent).toBe(`${AR.body?.before}${MASKED}${AR.body?.after}`);
    expect(screen.getByRole("group", { name: AR.codeLabel })).toBeTruthy();
    expect(boxes()).toHaveLength(6);
    expect(screen.getByRole("button", { name: AR.submit })).toBeTruthy();
    expect(screen.getByRole("button", { name: AR.resend })).toBeTruthy();
    expect(screen.getByRole("button", { name: AR.differentEmail })).toBeTruthy();
  });

  it("the full email is never rendered (only the masked string reaches the component)", () => {
    const { view } = renderForm();
    expect(view.container.innerHTML).not.toMatch(/mona|•{4}/);
  });

  it("default focus: the first empty box", () => {
    const { boxes } = renderForm();
    expect(document.activeElement).toBe(boxes()[0]);
  });

  it.each([4, 6, 8])("configurable length: %i boxes with matching labels", (length) => {
    const { boxes } = renderForm({ codeLength: length });
    expect(boxes()).toHaveLength(length);
    expect(boxes()[length - 1]?.getAttribute("aria-label")).toBe(`الرقم ${length} من ${length}`);
  });

  it("boxes run left to right in Arabic, with numeric one-time-code input", () => {
    const { view, boxes } = renderForm();
    expect(view.container.querySelector("[data-auth-code-boxes]")?.getAttribute("dir")).toBe("ltr");
    const first = boxes()[0];
    expect(first?.getAttribute("inputmode")).toBe("numeric");
    expect(first?.getAttribute("autocomplete")).toBe("one-time-code");
    expect(boxes()[1]?.getAttribute("autocomplete")).toBe("off");
  });

  it("typing digits advances; letters are ignored", async () => {
    const { user, boxes } = renderForm();
    await user.keyboard("1a2");
    expect(values(boxes())).toEqual(["1", "2", "", "", "", ""]);
    expect(document.activeElement).toBe(boxes()[2]);
  });

  it("Backspace clears the box, then the previous one; arrows follow the physical direction", async () => {
    const { user, boxes } = renderForm();
    await user.keyboard("123");
    expect(document.activeElement).toBe(boxes()[3]);
    await user.keyboard("{Backspace}");
    expect(values(boxes())).toEqual(["1", "2", "", "", "", ""]);
    expect(document.activeElement).toBe(boxes()[2]);
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(boxes()[1]);
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(boxes()[0]);
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(boxes()[2]);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(boxes()[2]); // never past the first empty box
  });

  it("focus never lands past the first empty box", async () => {
    const { user, boxes } = renderForm();
    await user.click(boxes()[4] as HTMLElement);
    expect(document.activeElement).toBe(boxes()[0]);
  });

  it("a full-code paste fills every box, wherever it is pasted", async () => {
    const { user, boxes } = renderForm();
    await user.paste("482 159");
    expect(values(boxes())).toEqual(["4", "8", "2", "1", "5", "9"]);
    expect(document.activeElement).toBe(boxes()[5]);
  });

  it("one-time-code autofill into the first box fills the code", () => {
    const { boxes } = renderForm();
    fireEvent.change(boxes()[0] as HTMLElement, { target: { value: "731904" } });
    expect(values(boxes())).toEqual(["7", "3", "1", "9", "0", "4"]);
  });

  it("Verify with an incomplete code only moves focus: no message, no request", async () => {
    const fetchSpy = spyNetwork();
    const { user, boxes } = renderForm();
    await user.keyboard("12");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    expect(document.activeElement).toBe(boxes()[2]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Verify with a complete code: 'unavailable', never success, no request", async () => {
    const fetchSpy = spyNetwork();
    const { user } = renderForm();
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    expect(screen.getByRole("alert").textContent).toContain(AR.unavailable);
    expect(screen.queryByText(AR.success.heading)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Resend: 'unavailable', no request, no 'sent' claim", async () => {
    const fetchSpy = spyNetwork();
    const { user } = renderForm();
    await user.click(screen.getByRole("button", { name: AR.resend }));
    expect(screen.getByRole("alert").textContent).toContain(AR.unavailable);
    expect(screen.queryByText(AR.resendResult)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Use a different email opens the fallback form", async () => {
    const { user } = renderForm();
    await user.click(screen.getByRole("button", { name: AR.differentEmail }));
    expect(screen.getByText(AR.fallback)).toBeTruthy();
    expect(screen.getByLabelText(AR.email)).toBeTruthy();
  });

  it("no console output", async () => {
    const spies = [vi.spyOn(console, "log"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    const { user } = renderForm();
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it("axe: default and unavailable", async () => {
    const { view, user } = renderForm();
    expect((await axe(view.container, AXE_OPTIONS)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: AR.resend }));
    expect((await axe(view.container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("VerifyEmailForm: resend through the development BFF (A2)", () => {
  const deferred = () => {
    let resolve: (value: ResendVerificationOutcome) => void = () => undefined;
    const promise = new Promise<ResendVerificationOutcome>((r) => {
      resolve = r;
    });
    return { promise, resolve };
  };

  it("one request at a time; the typed code is kept; the neutral result is announced", async () => {
    const pending = deferred();
    const onResend = vi.fn(() => pending.promise);
    const { user, boxes } = renderForm({ onResend });
    await user.paste("12");
    const resend = screen.getByRole("button", { name: AR.resend });
    await user.click(resend);
    await user.click(resend);
    await user.click(resend);
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(resend.getAttribute("aria-busy")).toBe("true");
    expect(document.activeElement).toBe(resend);
    pending.resolve("resent");
    expect((await screen.findByRole("status")).textContent).toBe(AR.resendResult);
    expect(values(boxes()).join("")).toBe("12");
    expect(resend.getAttribute("aria-busy")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it.each([
    ["rate-limited", () => AR.rateLimited],
    ["unavailable", () => AR.unavailable],
  ] as const)(
    "%s → the approved banner only, no countdown, no result claim",
    async (outcome, text) => {
      const { user } = renderForm({ onResend: () => Promise.resolve(outcome) });
      await user.click(screen.getByRole("button", { name: AR.resend }));
      expect((await screen.findByRole("alert")).textContent).toContain(text());
      expect(screen.queryByText(AR.resendResult)).toBeNull();
      expect(document.body.textContent).not.toMatch(/\d+\s*(s|sec|ثانية)/);
    },
  );

  it("a rejected promise ends in 'unavailable'", async () => {
    const { user } = renderForm({ onResend: () => Promise.reject(new Error("boom")) });
    await user.click(screen.getByRole("button", { name: AR.resend }));
    expect((await screen.findByRole("alert")).textContent).toContain(AR.unavailable);
  });

  it("no context → the fallback form, whose resend stays unavailable without a request", async () => {
    const onResend = vi.fn(() => Promise.resolve<ResendVerificationOutcome>("no-context"));
    const { user } = renderForm({ onResend });
    await user.click(screen.getByRole("button", { name: AR.resend }));
    expect(await screen.findByText(AR.fallback)).toBeTruthy();
    onResend.mockClear();
    const fallbackResend = screen.queryByRole("button", { name: AR.resend });
    if (fallbackResend) await user.click(fallbackResend);
    expect(onResend).not.toHaveBeenCalled();
  });

  it("keyboard: Enter on Resend sends one request", async () => {
    const onResend = vi.fn(() => Promise.resolve<ResendVerificationOutcome>("resent"));
    const { user } = renderForm({ onResend });
    screen.getByRole("button", { name: AR.resend }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("status")).toBeTruthy();
    expect(onResend).toHaveBeenCalledTimes(1);
  });

  it("axe: the resent result", async () => {
    const { view, user } = renderForm({ onResend: () => Promise.resolve("resent") });
    await user.click(screen.getByRole("button", { name: AR.resend }));
    await screen.findByRole("status");
    expect((await axe(view.container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("VerifyEmailForm: verify through the development BFF (A1)", () => {
  const deferred = () => {
    let resolve: (value: VerifyEmailOutcome) => void = () => undefined;
    const promise = new Promise<VerifyEmailOutcome>((r) => {
      resolve = r;
    });
    return { promise, resolve };
  };

  it("sends the complete code once, as a string with leading zeroes, and shows Verifying", async () => {
    const pending = deferred();
    const onVerify = vi.fn(() => pending.promise);
    const { user, boxes } = renderForm({ onVerify });
    await user.paste("000123");
    const submit = screen.getByRole("button", { name: AR.submit });
    await user.click(submit);
    await user.click(submit);
    expect(onVerify).toHaveBeenCalledTimes(1);
    expect(onVerify).toHaveBeenCalledWith("000123");
    expect(boxes().every((box) => (box as HTMLInputElement).disabled)).toBe(true);
    pending.resolve("invalid-code");
    expect(await screen.findByText(AR.invalidCode)).toBeTruthy();
  });

  it("an incomplete code is never sent", async () => {
    const onVerify = vi.fn(() => Promise.resolve<VerifyEmailOutcome>("verified"));
    const { user } = renderForm({ onVerify });
    await user.keyboard("123");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    expect(onVerify).not.toHaveBeenCalled();
  });

  it("verified → the success view with the Login action; the user is not signed in", async () => {
    const { user } = renderForm({ onVerify: () => Promise.resolve("verified") });
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    const heading = await screen.findByRole("heading", { name: AR.success.heading });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByRole("link", { name: AR.login }).getAttribute("href")).toContain("/login");
  });

  it("invalid-code → the shared 'invalid or expired' message; editing clears it", async () => {
    const { user, boxes } = renderForm({ onVerify: () => Promise.resolve("invalid-code") });
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    expect(await screen.findByText(AR.invalidCode)).toBeTruthy();
    expect(boxes()[0]?.getAttribute("aria-invalid")).toBe("true");
    await user.click(boxes()[5] as HTMLElement);
    await user.keyboard("{Backspace}");
    expect(screen.queryByText(AR.invalidCode)).toBeNull();
  });

  it.each([
    ["rate-limited", AR.rateLimited],
    ["unavailable", AR.unavailable],
  ] as const)("%s → the approved banner, never success", async (outcome, message) => {
    const { user } = renderForm({ onVerify: () => Promise.resolve(outcome) });
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    expect((await screen.findByRole("alert")).textContent).toContain(message);
    expect(screen.queryByText(AR.success.heading)).toBeNull();
  });

  it("a rejected promise fails closed as 'unavailable'", async () => {
    const { user } = renderForm({ onVerify: () => Promise.reject(new Error("boom")) });
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    expect((await screen.findByRole("alert")).textContent).toContain(AR.unavailable);
  });

  it("no-context → the fallback form (the context expired or was cleared)", async () => {
    const { user } = renderForm({ onVerify: () => Promise.resolve("no-context") });
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    expect(await screen.findByText(AR.fallback)).toBeTruthy();
    expect(screen.queryByText(MASKED)).toBeNull();
  });

  it("axe: invalid and success", async () => {
    const outcomes: VerifyEmailOutcome[] = ["invalid-code", "verified"];
    const { user, view } = renderForm({
      onVerify: () => Promise.resolve(outcomes.shift() ?? "unavailable"),
    });
    await user.paste("123456");
    await user.click(screen.getByRole("button", { name: AR.submit }));
    await screen.findByText(AR.invalidCode);
    expect((await axe(view.container, AXE_OPTIONS)).violations).toEqual([]);
    await user.click(screen.getByRole("button", { name: AR.submit }));
    await screen.findByRole("heading", { name: AR.success.heading });
    expect((await axe(view.container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("VerifyEmailForm: missing verification context (fallback)", () => {
  it("no masked email → the fallback text, email field, resend action and Login link", () => {
    const { boxes } = renderForm({ maskedEmail: null });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(AR.heading);
    expect(screen.getByText(AR.fallback)).toBeTruthy();
    expect(boxes()).toHaveLength(0);
    expect(screen.getByRole("button", { name: AR.resend })).toBeTruthy();
    expect(screen.getByRole("link", { name: AR.login })).toBeTruthy();
  });

  it("validates on blur with the existing email copy", async () => {
    const { user } = renderForm({ maskedEmail: null });
    await user.click(screen.getByLabelText(AR.email));
    await user.tab();
    expect(await screen.findByText(AR.validation["validation.emailRequired"])).toBeTruthy();
  });

  it("a valid email: 'unavailable', no request; the email is not shown back", async () => {
    const fetchSpy = spyNetwork();
    const { user, view } = renderForm({ maskedEmail: null });
    await user.type(screen.getByLabelText(AR.email), "mona@example.com");
    await user.click(screen.getByRole("button", { name: AR.resend }));
    expect((await screen.findByRole("alert")).textContent).toContain(AR.unavailable);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(within(view.container).queryByText(/mona@example\.com/)).toBeNull();
  });

  it("a malformed body template also falls back (never renders a broken sentence)", () => {
    renderForm({ copy: { ...AR, body: null } });
    expect(screen.getByText(AR.fallback)).toBeTruthy();
  });

  it("axe: fallback", async () => {
    const { view } = renderForm({ maskedEmail: null });
    expect((await axe(view.container, AXE_OPTIONS)).violations).toEqual([]);
  });
});

describe("VerifyEmailForm: preview fixtures (development preview only)", () => {
  const FILLED = ["4", "8", "1", "5", "2", "9"];

  it("verifying: loading button, boxes and links disabled", () => {
    const { boxes } = renderForm({ preview: { status: "verifying", code: FILLED } });
    const button = screen.getByRole("button", { name: AR.submit });
    expect((button as HTMLInputElement).disabled).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    for (const box of boxes()) expect((box as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: AR.resend }) as HTMLInputElement).disabled).toBe(
      true,
    );
  });

  it("invalid: every box invalid, helper linked; typing clears it", async () => {
    const { user, boxes } = renderForm({ preview: { status: "invalid", code: FILLED } });
    const group = screen.getByRole("group", { name: AR.codeLabel });
    const helper = screen.getByText(AR.invalidCode);
    expect(group.getAttribute("aria-describedby")).toBe(helper.id);
    for (const box of boxes()) expect(box.getAttribute("aria-invalid")).toBe("true");
    await user.click(boxes()[5] as HTMLElement);
    await user.keyboard("{Backspace}");
    expect(screen.queryByText(AR.invalidCode)).toBeNull();
  });

  it("rate-limited and resent use the approved copy", () => {
    renderForm({ preview: { status: "rate-limited" } });
    expect(screen.getByRole("alert").textContent).toContain(AR.rateLimited);
    cleanup();
    renderForm({ preview: { status: "resent" } });
    expect(screen.getByRole("status").textContent).toContain(AR.resendResult);
  });

  it("success: result view with the Login action, heading focused", () => {
    renderForm({ preview: { view: "success" } });
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toContain(AR.success.heading);
    expect(document.activeElement).toBe(heading);
    expect(screen.getByRole("link", { name: AR.login })).toBeTruthy();
  });

  it("preview does not steal focus on mount", () => {
    const { boxes } = renderForm({ preview: {} });
    expect(document.activeElement).not.toBe(boxes()[0]);
  });
});

describe("VerifyEmailForm: English", () => {
  it("renders the English copy LTR with the same structure", () => {
    const EN = copyFor(enAuth as typeof arAuth);
    const { boxes } = renderForm({ copy: EN, locale: "en" });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Verify your email");
    expect(boxes()[0]?.getAttribute("aria-label")).toBe("Digit 1 of 6");
    expect(screen.getByRole("button", { name: "Resend code" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Use a different email" })).toBeTruthy();
  });
});

describe("AuthCodeInput (isolated)", () => {
  function Harness({ length = 6 }: { length?: number }) {
    const [value, setValue] = useState<string[]>(Array.from({ length }, () => ""));
    return (
      <AuthCodeInput
        value={value}
        onChange={setValue}
        label="label"
        boxLabelTemplate="Digit {n} of {total}"
      />
    );
  }

  it("Delete clears the focused box without moving", async () => {
    const user = userEvent.setup();
    render(<Harness length={4} />);
    const boxes = screen.getAllByRole("textbox");
    await user.click(boxes[0] as HTMLElement);
    await user.keyboard("12");
    await user.keyboard("{ArrowLeft}{Delete}");
    expect(values(boxes)).toEqual(["1", "", "", ""]);
    expect(document.activeElement).toBe(boxes[1]);
  });

  it("typing over a filled box replaces its digit", async () => {
    const user = userEvent.setup();
    render(<Harness length={4} />);
    const boxes = screen.getAllByRole("textbox");
    await user.click(boxes[0] as HTMLElement);
    await user.keyboard("12{Home}9");
    expect(values(boxes)).toEqual(["9", "2", "", ""]);
  });
});
