import type { ComponentType } from "react";
import ConfirmSignupEmail, { subject as confirmSignupSubject } from "../confirm-signup";
import PasswordChangedEmail, { subject as passwordChangedSubject } from "../password-changed";
import ResetPasswordEmail, { subject as resetPasswordSubject } from "../reset-password";

/**
 * Every Supabase Auth email FiveFrames sends. `pnpm email:export` renders each to
 * `supabase/templates/<file>`; `supabase/config.toml` points at those files for local Supabase,
 * and production gets the same HTML and subject pasted in (docs/runbooks/auth-emails.md).
 */
export type AuthEmailTemplate = {
  /** Supabase dashboard name (Authentication → Email Templates). */
  dashboardName: string;
  /** The `supabase/config.toml` table that uses it. */
  configTable: string;
  file: string;
  subject: string;
  Component: ComponentType;
};

export const AUTH_EMAILS: readonly AuthEmailTemplate[] = [
  {
    dashboardName: "Confirm sign up",
    configTable: "auth.email.template.confirmation",
    file: "confirmation.html",
    subject: confirmSignupSubject,
    Component: ConfirmSignupEmail,
  },
  {
    dashboardName: "Reset password",
    configTable: "auth.email.template.recovery",
    file: "recovery.html",
    subject: resetPasswordSubject,
    Component: ResetPasswordEmail,
  },
  {
    dashboardName: "Password changed (security notification)",
    configTable: "auth.email.notification.password_changed",
    file: "password-changed.html",
    subject: passwordChangedSubject,
    Component: PasswordChangedEmail,
  },
];

export const TEMPLATES_DIR = "supabase/templates";
