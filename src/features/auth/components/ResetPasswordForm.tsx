"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";

import { placeholderAuthAdapter, type AuthAdapter } from "@/api/adapters/auth";
import { ROUTES } from "@/i18n/routes";
import type { AuthFailure } from "@/types/auth";

import { evaluatePasswordRules, type PasswordRuleId } from "../model/password-rules";
import {
  RESET_CODE_LENGTH,
  emptyCode,
  firstEmptyIndex,
  isCodeComplete,
} from "../model/verify-code";
import {
  resetPasswordSchema,
  type ResetPasswordOutput,
  type ResetPasswordValidationKey,
  type ResetPasswordValues,
} from "../schemas/reset-password";
import { AuthButtonLink } from "./AuthButtonLink";
import { AuthCodeInput } from "./AuthCodeInput";
import { AuthFormCard } from "./AuthFormCard";
import { AuthPasswordField } from "./AuthPasswordField";
import { AuthResultView, type AuthResultTone } from "./AuthResultView";
import { AuthStatusBanner } from "./AuthStatusBanner";
import { AuthSubmitButton } from "./AuthSubmitButton";
import { AuthTextLink } from "./AuthTextLink";
import { PasswordRuleList, type PasswordRuleState } from "./PasswordRule";

/*
 * Reset Password (Phase 08 Recovery UI, START_HERE §2.2 / §2.3 / §5; Figma Default `2480:345`,
 * Shown both `2480:403`, new only `2550:2872`, confirm only `2550:2927`, Required `2480:461`,
 * Mismatch `2480:535`, Loading `2480:601`, Error `2480:659`, Invalid link `2480:724`, Expired link
 * `2480:770`, Updated `2480:816`, each at 1440 / 768 / 390). "UI-complete, not functional": the
 * adapter receives `{ token, password }` and never the confirmation. In production code the
 * adapter is always the fail-closed `placeholderAuthAdapter`, so a valid submit shows Loading, then
 * "إعادة تعيين كلمة المرور غير متاحة حاليًا." in the status banner with the button label unchanged
 * (RC-1). Nothing navigates, stores or logs a value.
 *
 * RC-4 (owner, 2026-11-26): no reset-token handling yet. The route reads nothing from the URL; the
 * optional `token` prop is passed through as `token ?? ""` and is never parsed, shown, logged or
 * stored.
 *
 * Card (gap 28): header, the status banner (above the fields), Fields (gap 14: new password, the
 * rules row, confirm), the button ("إعادة المحاولة" after `rejected`), the centred "back to
 * login" link. The Updated, Invalid link and Expired link views replace the card and are reachable
 * only with preview adapter fixtures (RC-2); each heading takes focus.
 *
 * Phase 21 A3 (owner decision: emailed six-digit code). The card adds the existing code boxes
 * (`AuthCodeInput`, the Verify Email interaction) above the password fields; the adapter receives
 * `{ otp, password }` (the code as a string, leading zeroes kept) and never the confirmation or an
 * email (the BFF keeps it in the reset context). RC-4's link token is gone. Submit with an
 * incomplete code moves focus to the first empty box and checks the passwords; no message is
 * invented. Results:
 * - `invalid-code` → the approved "invalid or expired code" helper under the boxes;
 * - `rate-limited`, `password-rejected`, `unavailable`, `rejected` → the status banner;
 * - `no-context` → `onMissingContext` (the route goes back to Forgot Password), else "unavailable";
 * - `ok` → the Updated view with the Login action. Nobody is signed in.
 * The Invalid link and Expired link views remain for the development preview only.
 *
 * Rules (Register R-2): all Neutral while the field is empty; met rules turn Valid while typing;
 * unmet rules stay Neutral until the field has been checked (blur or submit), then turn Error. The
 * Figma drawing of the length rule as Valid while empty is ignored (RC-5).
 */

export interface ResetPasswordFormCopy {
  heading: string;
  description: string;
  /** Visible label of the code boxes, and each box's name template (`{n}`, `{total}`). */
  codeLabel: string;
  boxLabel: string;
  password: string;
  confirm: string;
  /** Placeholder while a password is hidden ("••••••••") and shown ("اكتب كلمة المرور"). */
  passwordPlaceholderHidden: string;
  passwordPlaceholderShown: string;
  /** Constant toggle name; `aria-pressed` gives the state, the field label describes it. */
  showPassword: string;
  submit: string;
  submitting: string;
  retry: string;
  back: string;
  rules: Readonly<Record<PasswordRuleId, ReactNode>>;
  ruleStatus: { met: string; notMet: string };
  updated: { heading: string; body: string };
  invalidLink: { heading: string; body: string; request: string };
  expiredLink: { heading: string; body: string; request: string };
  validation: Record<ResetPasswordValidationKey, string>;
  /** Status-banner message per adapter failure (resolved by the screen). */
  failures: Record<AuthFailure, string>;
}

/** Development preview only: start values, visibility and an immediate check. */
export interface ResetPasswordInitialState {
  values?: Partial<ResetPasswordValues>;
  visible?: { newPassword?: boolean; confirmPassword?: boolean };
  validate?: boolean;
  /** One digit or "" per box (the code length). */
  code?: readonly string[];
}

export interface ResetPasswordFormProps {
  copy: ResetPasswordFormCopy;
  /** Defaults to the fail-closed placeholder. The development BFF and preview pass their own. */
  adapter?: AuthAdapter;
  /** Development preview only; the route passes none. */
  initialState?: ResetPasswordInitialState;
  /** Called when the BFF has no usable reset context (the route goes back to Forgot Password). */
  onMissingContext?: () => void;
}

type ResultView = "updated" | "invalid-link" | "expired-link";

function isValidationKey(
  key: string | undefined,
  copy: ResetPasswordFormCopy,
): key is ResetPasswordValidationKey {
  return key !== undefined && Object.hasOwn(copy.validation, key);
}

export function ResetPasswordForm({
  copy,
  adapter = placeholderAuthAdapter,
  initialState,
  onMissingContext,
}: ResetPasswordFormProps) {
  const [code, setCode] = useState<string[]>(() =>
    initialState?.code && initialState.code.length === RESET_CODE_LENGTH
      ? [...initialState.code]
      : emptyCode(RESET_CODE_LENGTH),
  );
  const [newVisible, setNewVisible] = useState(initialState?.visible?.newPassword ?? false);
  const [confirmVisible, setConfirmVisible] = useState(
    initialState?.visible?.confirmPassword ?? false,
  );
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [view, setView] = useState<ResultView | null>(null);
  const inFlight = useRef(false);
  // Only while the adapter call runs (not during validation), so a code box can still take focus.
  const [requesting, setRequesting] = useState(false);
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const resultHeadingId = `${baseId}-result-heading`;
  const bannerId = `${baseId}-banner`;
  const rulesId = `${baseId}-rules`;

  const {
    register,
    handleSubmit,
    trigger,
    control,
    getFieldState,
    setFocus,
    formState: { errors, isSubmitting, isSubmitted, touchedFields },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onTouched",
    reValidateMode: "onChange",
    // Focus is set by `focusFirstProblem`, so the code boxes come first.
    shouldFocusError: false,
    defaultValues: { newPassword: "", confirmPassword: "", ...initialState?.values },
  });

  const newPassword = useWatch({ control, name: "newPassword" });

  const validateOnMount = initialState?.validate === true;
  useEffect(() => {
    if (validateOnMount) void trigger();
  }, [validateOnMount, trigger]);

  // Each result view moves focus to its heading (START_HERE §5).
  useEffect(() => {
    if (view) document.getElementById(resultHeadingId)?.focus();
  }, [view, resultHeadingId]);

  const errorText = (key: string | undefined) =>
    isValidationKey(key, copy) ? copy.validation[key] : undefined;

  // Unmet rules turn Error once the field has been checked: blurred, submitted, or validated.
  const rulesChecked =
    Boolean(touchedFields.newPassword) || isSubmitted || Boolean(errors.newPassword);
  const rules = evaluatePasswordRules(newPassword).map(({ id, met }) => {
    const state: PasswordRuleState =
      newPassword === "" ? "neutral" : met ? "valid" : rulesChecked ? "error" : "neutral";
    return {
      id,
      label: copy.rules[id],
      state,
      statusLabel: met ? copy.ruleStatus.met : copy.ruleStatus.notMet,
    };
  });

  const resetPassword = async ({ newPassword: password }: ResetPasswordOutput) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRequesting(true);
    setFailure(null);
    try {
      // Only the code and the new password: the confirmation never leaves the form (§5). The code
      // stays a string, so leading zeroes are kept.
      const result = await adapter.resetPassword({ otp: code.join(""), password });
      if (result.ok) setView("updated");
      else if (result.failure === "invalid-link" || result.failure === "expired-link")
        setView(result.failure);
      else if (result.failure === "no-context" && onMissingContext) onMissingContext();
      else setFailure(result.failure === "no-context" ? "unavailable" : result.failure);
    } catch {
      // Fail closed: an unexpected adapter error is shown as "unavailable", never as success.
      setFailure("unavailable");
    } finally {
      inFlight.current = false;
      setRequesting(false);
    }
  };

  if (view) {
    const backLink = (
      <p className="flex justify-center">
        <AuthTextLink href={ROUTES["auth.login"]}>{copy.back}</AuthTextLink>
      </p>
    );
    const views: Record<
      ResultView,
      {
        tone: AuthResultTone;
        heading: string;
        body: string;
        actions: ReactNode;
        footer?: ReactNode;
      }
    > = {
      updated: {
        tone: "success",
        heading: copy.updated.heading,
        body: copy.updated.body,
        actions: <AuthButtonLink href={ROUTES["auth.login"]}>{copy.back}</AuthButtonLink>,
      },
      "invalid-link": {
        tone: "danger",
        heading: copy.invalidLink.heading,
        body: copy.invalidLink.body,
        actions: (
          <AuthButtonLink href={ROUTES["auth.forgotPassword"]}>
            {copy.invalidLink.request}
          </AuthButtonLink>
        ),
        footer: backLink,
      },
      "expired-link": {
        tone: "warning",
        heading: copy.expiredLink.heading,
        body: copy.expiredLink.body,
        actions: (
          <AuthButtonLink href={ROUTES["auth.forgotPassword"]}>
            {copy.expiredLink.request}
          </AuthButtonLink>
        ),
        footer: backLink,
      },
    };
    const current = views[view];
    return (
      <AuthResultView
        tone={current.tone}
        heading={current.heading}
        body={current.body}
        headingId={resultHeadingId}
        actions={current.actions}
        footer={current.footer}
      />
    );
  }

  // A rejected code is shown under the boxes, every other failure in the banner.
  const codeRejected = failure === "invalid-code";
  const message = failure && !codeRejected ? copy.failures[failure] : null;

  /**
   * Focus follows the visual order: the first empty code box (the code comes first), otherwise the
   * first invalid password field. An incomplete code shows no message (none is approved).
   */
  const focusFirstProblem = (passwordErrors: {
    newPassword?: unknown;
    confirmPassword?: unknown;
  }) => {
    if (!isCodeComplete(code)) {
      document
        .querySelector<HTMLInputElement>(
          `[data-reset-form="${baseId}"] [data-auth-code-box="${firstEmptyIndex(code)}"]`,
        )
        ?.focus();
    } else if (passwordErrors.newPassword) setFocus("newPassword");
    else if (passwordErrors.confirmPassword) setFocus("confirmPassword");
  };

  const submit = (event: FormEvent<HTMLFormElement>) =>
    void handleSubmit(
      async (values) => {
        if (!isCodeComplete(code)) {
          focusFirstProblem({});
          return;
        }
        await resetPassword(values);
      },
      (passwordErrors) => {
        setFailure(null);
        focusFirstProblem(passwordErrors);
      },
    )(event);

  return (
    <AuthFormCard
      heading={copy.heading}
      description={copy.description}
      headingId={headingId}
      footer={
        <p className="flex justify-center">
          <AuthTextLink href={ROUTES["auth.login"]}>{copy.back}</AuthTextLink>
        </p>
      }
    >
      <form
        noValidate
        aria-labelledby={headingId}
        onSubmit={submit}
        data-reset-form={baseId}
        className="flex flex-col gap-7"
      >
        <AuthStatusBanner id={bannerId} message={message} />
        <AuthCodeInput
          value={code}
          onChange={(next) => {
            setCode(next);
            if (codeRejected) setFailure(null);
          }}
          label={copy.codeLabel}
          boxLabelTemplate={copy.boxLabel}
          error={codeRejected ? copy.failures["invalid-code"] : undefined}
          disabled={requesting}
          autoFocus={initialState === undefined}
        />
        {/* Fields gap 14, as drawn in Figma (rules at y 95 = 81 + 14; owner decision 2026-11-28,
            design-values.md §17). Keeps the Reset card at the Figma 434. */}
        <div className="flex flex-col gap-3.5">
          <AuthPasswordField
            {...register("newPassword", {
              // Register R-9: once the confirmation has been touched, a change to the new
              // password re-checks the match.
              onChange: () => {
                if (getFieldState("confirmPassword").isTouched) void trigger("confirmPassword");
              },
            })}
            label={copy.password}
            autoComplete="new-password"
            placeholder={
              newVisible ? copy.passwordPlaceholderShown : copy.passwordPlaceholderHidden
            }
            visible={newVisible}
            onVisibleChange={setNewVisible}
            toggleLabel={copy.showPassword}
            aria-describedby={rulesId}
            error={errorText(errors.newPassword?.message)}
          />
          <PasswordRuleList id={rulesId} rules={rules} />
          <AuthPasswordField
            {...register("confirmPassword")}
            label={copy.confirm}
            autoComplete="new-password"
            placeholder={
              confirmVisible ? copy.passwordPlaceholderShown : copy.passwordPlaceholderHidden
            }
            visible={confirmVisible}
            onVisibleChange={setConfirmVisible}
            toggleLabel={copy.showPassword}
            error={errorText(errors.confirmPassword?.message)}
          />
        </div>
        <AuthSubmitButton loading={isSubmitting} loadingLabel={copy.submitting}>
          {failure === "rejected" ? copy.retry : copy.submit}
        </AuthSubmitButton>
      </form>
    </AuthFormCard>
  );
}
