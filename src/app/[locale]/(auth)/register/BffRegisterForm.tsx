"use client";

import { createBffAuthAdapter } from "@/api/adapters/bff";
import { RegisterForm, type RegisterFormCopy } from "@/features/auth";

/*
 * Register through the development-only BFF (ADR-005; Phase 21). Rendered by the route only when
 * the BFF is enabled, never in production. The same approved form and states. The backend creates
 * an unverified account and emails a code; there is no designed verification screen yet (I-03).
 */

const adapter = createBffAuthAdapter();

export function BffRegisterForm(props: { copy: RegisterFormCopy }) {
  return <RegisterForm {...props} adapter={adapter} />;
}
