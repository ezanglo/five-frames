/**
 * Supabase Auth email template variables (Go template syntax). The React Email templates in
 * `emails/` render these placeholders verbatim; Supabase fills them in when it sends the email.
 * See https://supabase.com/docs/guides/auth/auth-email-templates.
 */
export const SITE_URL = "{{ .SiteURL }}";
export const TOKEN_HASH = "{{ .TokenHash }}";
export const EMAIL = "{{ .Email }}";

/**
 * Email links land on our own /auth/confirm route with a `token_hash`, not on Supabase's
 * `{{ .ConfirmationURL }}`: the link shows fiveframes.app, and `verifyOtp` works in any browser
 * (a PKCE `code` only works in the browser that started the flow). `next`/`flow` are the same
 * values `lib/auth/actions.ts` passes as its redirect.
 */
export const CONFIRM_SIGNUP_URL = `${SITE_URL}/auth/confirm?token_hash=${TOKEN_HASH}&type=email&next=/dashboard&flow=signup`;
export const RESET_PASSWORD_URL = `${SITE_URL}/auth/confirm?token_hash=${TOKEN_HASH}&type=recovery&next=/reset-password`;
export const FORGOT_PASSWORD_URL = `${SITE_URL}/forgot-password`;

/** Served from `public/email/`; written by `pnpm email:export` from lib/brand/logo.ts. */
export const LOGO_URL = `${SITE_URL}/email/fiveframes-logo.png`;
export const LOGO_FILE = "public/email/fiveframes-logo.png";
/** Display size in the email; the PNG is drawn at 2× for sharp screens. */
export const LOGO_HEIGHT = 28;
