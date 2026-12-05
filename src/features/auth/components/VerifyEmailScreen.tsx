import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { splitEmailTemplate, VERIFY_CODE_LENGTH } from "../model/verify-code";
import { AuthLayout } from "./AuthLayout";
import { VerifyEmailForm, type VerifyEmailFormCopy } from "./VerifyEmailForm";

/*
 * The Verify Email screen (Phase 21, Increment C: UI only). The shared Auth layout with the recovery
 * photo (D-3, provisional) and the approved Verify marketing copy (D-4: heading and body, no lead;
 * centred, D-5), and the Verify Email form. Copy comes from `authentication.json` (contract §2.2,
 * EV-16) and reaches the client form as resolved strings.
 *
 * `maskedEmail` is masked on the server (EV-13) by the route; `null` shows the fallback form.
 * `renderForm` is used by the development preview and the development BFF route (A1).
 */

export interface VerifyEmailScreenProps {
  maskedEmail: string | null;
  renderForm?: (props: {
    copy: VerifyEmailFormCopy;
    maskedEmail: string | null;
    codeLength: number;
  }) => ReactNode;
}

export async function VerifyEmailScreen({ maskedEmail, renderForm }: VerifyEmailScreenProps) {
  const t = await getTranslations("authentication");

  const copy: VerifyEmailFormCopy = {
    heading: t("verify.heading"),
    body: splitEmailTemplate(t.raw("verify.body") as string),
    codeLabel: t("verify.codeLabel"),
    boxLabel: t.raw("verify.boxLabel") as string,
    submit: t("verify.submit"),
    resend: t("verify.resend"),
    differentEmail: t("verify.differentEmail"),
    fallback: t("verify.fallback"),
    resendResult: t("verify.resendResult"),
    email: t("forgot.email"),
    emailPlaceholder: t("placeholders.email"),
    login: t("register.login"),
    success: { heading: t("verify.success.heading"), body: t("verify.success.body") },
    invalidCode: t("errors.invalidCode"),
    rateLimited: t("errors.rateLimited"),
    unavailable: t("errors.unavailable.verify"),
    validation: {
      "validation.emailRequired": t("validation.emailRequired"),
      "validation.emailInvalid": t("validation.emailInvalid"),
    },
  };

  const marketing = {
    heading: t("marketing.verify.heading"),
    body: t.raw("marketing.verify.body") as string[],
  };

  const props = { copy, maskedEmail, codeLength: VERIFY_CODE_LENGTH };

  return (
    <AuthLayout family="recovery" marketing={marketing}>
      {renderForm ? renderForm(props) : <VerifyEmailForm {...props} />}
    </AuthLayout>
  );
}
