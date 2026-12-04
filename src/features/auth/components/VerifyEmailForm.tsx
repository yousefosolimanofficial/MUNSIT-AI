"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";

import { ROUTES } from "@/i18n/routes";

import { emptyCode, isCodeComplete, firstEmptyIndex } from "../model/verify-code";
import { forgotPasswordSchema, type ForgotPasswordValidationKey } from "../schemas/forgot-password";
import { AuthButtonLink } from "./AuthButtonLink";
import { AuthCodeInput } from "./AuthCodeInput";
import { AuthFormCard } from "./AuthFormCard";
import { AuthResultView } from "./AuthResultView";
import { AuthStatusBanner } from "./AuthStatusBanner";
import { AuthSubmitButton } from "./AuthSubmitButton";
import { AuthTextField } from "./AuthTextField";
import { AuthTextLink } from "./AuthTextLink";
import { TEXT_LINK } from "./auth-styles";

/*
 * Verify Email (Phase 21, Increment C: UI only; contract docs/phases/phase-21-verify-email-contract.md,
 * design-values §17.8, owner decisions D-1…D-7). "UI-complete, not functional".
 *
 * NO backend call exists here. Until Increment A1 adds the verify and resend routes, every
 * backend-dependent action ends in the approved "unavailable" message and nothing else:
 * - Verify: with an incomplete code it only moves focus to the first empty box (no message is
 *   invented); with a complete code it shows "تأكيد البريد الإلكتروني غير متاح حاليًا.".
 * - Resend code, and the fallback email form: the same "unavailable" message.
 * Nothing is sent, stored or logged, and no success is ever produced at runtime. The verifying,
 * invalid, rate-limit, resend-result and success looks are reachable only through the
 * development preview (`preview`, `/dev/auth/verify-email`, 404 in production).
 *
 * Views:
 * - `code` (a masked email is available): the body with the masked email in an LTR isolate, the code
 *   boxes, Verify, then the footer links "Resend code" and "Use a different email".
 * - `fallback` (no verification context, or "Use a different email"): the owner fallback text, the
 *   email field and the resend action, with a link back to Login.
 * - `success` (preview only): the result view with the Login action.
 */

export type VerifyEmailStatus =
  "idle" | "verifying" | "invalid" | "rate-limited" | "unavailable" | "resent";

export type VerifyEmailView = "code" | "fallback" | "success";

export interface VerifyEmailFormCopy {
  heading: string;
  /** The approved body around the masked email; `null` if the template is malformed. */
  body: { before: string; after: string } | null;
  codeLabel: string;
  boxLabel: string;
  submit: string;
  resend: string;
  differentEmail: string;
  fallback: string;
  resendResult: string;
  email: string;
  emailPlaceholder: string;
  login: string;
  success: { heading: string; body: string };
  invalidCode: string;
  rateLimited: string;
  unavailable: string;
  validation: Record<ForgotPasswordValidationKey, string>;
}

/** Development preview only: the view, status and code to start from. The route passes none. */
export interface VerifyEmailPreview {
  view?: VerifyEmailView;
  status?: VerifyEmailStatus;
  code?: readonly string[];
}

export interface VerifyEmailFormProps {
  copy: VerifyEmailFormCopy;
  /** Masked on the server (EV-13); the full email never reaches the browser. */
  maskedEmail: string | null;
  codeLength: number;
  preview?: VerifyEmailPreview;
}

function isValidationKey(
  key: string | undefined,
  copy: VerifyEmailFormCopy,
): key is ForgotPasswordValidationKey {
  return key !== undefined && Object.hasOwn(copy.validation, key);
}

export function VerifyEmailForm({ copy, maskedEmail, codeLength, preview }: VerifyEmailFormProps) {
  const canShowCode = maskedEmail !== null && copy.body !== null;
  const [view, setView] = useState<VerifyEmailView>(() => {
    const wanted = preview?.view ?? "code";
    return wanted === "code" && !canShowCode ? "fallback" : wanted;
  });
  const [status, setStatus] = useState<VerifyEmailStatus>(preview?.status ?? "idle");
  const [code, setCode] = useState<string[]>(() =>
    preview?.code && preview.code.length === codeLength ? [...preview.code] : emptyCode(codeLength),
  );
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const resultHeadingId = `${baseId}-result-heading`;

  useEffect(() => {
    if (view === "success") document.getElementById(resultHeadingId)?.focus();
  }, [view, resultHeadingId]);

  if (view === "success") {
    return (
      <AuthResultView
        heading={copy.success.heading}
        body={copy.success.body}
        headingId={resultHeadingId}
        actions={<AuthButtonLink href={ROUTES["auth.login"]}>{copy.login}</AuthButtonLink>}
      />
    );
  }

  const banner =
    status === "unavailable"
      ? copy.unavailable
      : status === "rate-limited"
        ? copy.rateLimited
        : null;

  if (view === "fallback" || !canShowCode || copy.body === null) {
    return (
      <VerifyEmailFallback
        copy={copy}
        headingId={headingId}
        banner={banner}
        onResend={() => setStatus("unavailable")}
      />
    );
  }

  const verifying = status === "verifying";

  const verify = () => {
    if (verifying) return;
    if (!isCodeComplete(code)) {
      document
        .querySelector<HTMLInputElement>(
          `[data-verify-form="${baseId}"] [data-auth-code-box="${firstEmptyIndex(code)}"]`,
        )
        ?.focus();
      return;
    }
    // Increment A1 replaces this with the BFF call. Until then: unavailable, never success.
    setStatus("unavailable");
  };

  const description = (
    <>
      {copy.body.before}
      <bdi dir="ltr" data-verify-email="" className="font-semibold text-text-primary">
        {maskedEmail}
      </bdi>
      {copy.body.after}
    </>
  );

  return (
    <AuthFormCard
      heading={copy.heading}
      description={description}
      headingId={headingId}
      footer={
        <div className="flex flex-col items-center gap-3">
          {status === "resent" ? (
            <p
              role="status"
              data-verify-resend-result=""
              className="text-center text-landing-body-small text-text-secondary"
            >
              {copy.resendResult}
            </p>
          ) : null}
          <button
            type="button"
            data-verify-resend=""
            disabled={verifying}
            onClick={() => setStatus("unavailable")}
            className={`${TEXT_LINK} cursor-pointer disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {copy.resend}
          </button>
          <button
            type="button"
            data-verify-different-email=""
            disabled={verifying}
            onClick={() => {
              setStatus("idle");
              setView("fallback");
            }}
            className={`${TEXT_LINK} cursor-pointer disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {copy.differentEmail}
          </button>
        </div>
      }
    >
      <form
        noValidate
        aria-labelledby={headingId}
        data-verify-form={baseId}
        onSubmit={(event) => {
          event.preventDefault();
          verify();
        }}
        className="flex flex-col gap-7"
      >
        <AuthStatusBanner message={banner} />
        <AuthCodeInput
          value={code}
          onChange={(next) => {
            setCode(next);
            if (status === "invalid") setStatus("idle");
          }}
          label={copy.codeLabel}
          boxLabelTemplate={copy.boxLabel}
          error={status === "invalid" ? copy.invalidCode : undefined}
          disabled={verifying}
          autoFocus={preview === undefined}
        />
        <AuthSubmitButton loading={verifying} loadingLabel={copy.submit}>
          {copy.submit}
        </AuthSubmitButton>
      </form>
    </AuthFormCard>
  );
}

/** The fallback email form (no verification context, or "Use a different email"). */
function VerifyEmailFallback({
  copy,
  headingId,
  banner,
  onResend,
}: {
  copy: VerifyEmailFormCopy;
  headingId: string;
  banner: string | null;
  onResend: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: { email: "" },
  });

  const errorText = (key: string | undefined) =>
    isValidationKey(key, copy) ? copy.validation[key] : undefined;

  return (
    <AuthFormCard
      heading={copy.heading}
      description={copy.fallback}
      headingId={headingId}
      footer={
        <p className="flex justify-center">
          <AuthTextLink href={ROUTES["auth.login"]}>{copy.login}</AuthTextLink>
        </p>
      }
    >
      <form
        noValidate
        aria-labelledby={headingId}
        data-verify-fallback=""
        // Increment A1 replaces this with the BFF call. The email goes nowhere until then.
        onSubmit={(event) => void handleSubmit(() => onResend())(event)}
        className="flex flex-col gap-7"
      >
        <AuthStatusBanner message={banner} />
        <AuthTextField
          {...register("email")}
          label={copy.email}
          type="email"
          ltr
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={copy.emailPlaceholder}
          error={errorText(errors.email?.message)}
        />
        <AuthSubmitButton loadingLabel={copy.resend}>{copy.resend}</AuthSubmitButton>
      </form>
    </AuthFormCard>
  );
}
