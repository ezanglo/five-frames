# Auth emails: Resend SMTP and the branded templates

How FiveFrames' Supabase Auth emails are sent and branded (decision D36). Supabase Auth still
creates, sends and verifies every auth email. Resend only delivers them, as Supabase's custom
SMTP server, from `fiveframes.app`. The email bodies are React Email components in this repo.

| Email | Supabase dashboard template | Source | Exported HTML | Subject |
|---|---|---|---|---|
| Sign-up confirmation (and "Resend") | Confirm sign up | `emails/confirm-signup.tsx` | `supabase/templates/confirmation.html` | Confirm your FiveFrames account |
| Password reset | Reset password | `emails/reset-password.tsx` | `supabase/templates/recovery.html` | Reset your FiveFrames password |
| Password changed (optional) | Security notifications → Password changed | `emails/password-changed.tsx` | `supabase/templates/password-changed.html` | Your FiveFrames password was changed |

The app triggers no other auth email (no magic link, invite or email change), so those
templates stay as Supabase's defaults.

## Changing a template

1. Edit the component in `emails/`. Preview it with `pnpm email:dev` (http://localhost:3030).
   The preview shows the Supabase placeholders (`{{ .SiteURL }}`, `{{ .Email }}`,
   `{{ .TokenHash }}`) as literal text, and the logo won't load there. That's expected.
2. Run `pnpm email:export`. It rewrites `supabase/templates/*.html` and
   `public/email/fiveframes-logo.png`. Never edit the HTML by hand. `pnpm test` fails if the
   committed HTML is out of date or a subject differs from `supabase/config.toml`.
3. Commit, then deploy (the logo must be live before the email that uses it).
4. Update production (next section). Local Supabase picks the files up on the next
   `supabase start`.

## Updating production (manual, by the user)

In the Supabase dashboard → **Authentication → Email Templates**, for each changed template:

1. Set the **Subject** to the value in the table above.
2. Open the exported file in `supabase/templates/`, copy its whole contents, and paste it into
   the **Message body**, replacing what's there.
3. Save, then send yourself that email (sign up with a fresh address, or use "Forgot password")
   and check it.

## One-time production settings

The user connected Resend as the SMTP server on 2026-12-10. Confirm each item below once, and
recheck after any change to the project's auth settings.

- **Custom SMTP** (Authentication → SMTP Settings): host `smtp.resend.com`, port `465`, username
  `resend`, password a Resend API key with **sending access only**, limited to
  `fiveframes.app`. Sender name `FiveFrames`, sender address on `fiveframes.app`.
- **Resend domain:** `fiveframes.app` verified (SPF and DKIM), with **click and open tracking
  off**. Tracking rewrites links, which breaks them.
- **Rate limit** (Authentication → Rate Limits, "emails sent per hour"): **100**. It's a
  project-wide cap on abuse, not capacity: only hosts receive auth emails. Resend's own plan
  limits apply as well (the free plan has a daily cap).
- **Site URL** (Authentication → URL Configuration): `https://www.fiveframes.app`. The emails
  build every link and the logo URL from it (`{{ .SiteURL }}`), so a wrong Site URL means broken
  links and no logo.
- **Password changed notification** (optional; Authentication → Email Templates → Security
  notifications): if you turn it on, use the subject and HTML from the table above.

## How the links work

The buttons link to our own route rather than Supabase's `{{ .ConfirmationURL }}`:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard&flow=signup
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password
```

`app/auth/confirm/route.ts` calls `verifyOtp` with the token hash. Unlike the PKCE `code` a
`{{ .ConfirmationURL }}` delivers, a token hash works in any browser. A host who signed up on a
laptop and opens the email in their phone's mail app is signed in on the phone, instead of seeing
"confirmed, sign in". Each link works once. Links always go to the Site URL, even when the request
came from a preview deployment.

## Troubleshooting

- **No email arrives:** check Resend → Emails (was it sent? bounced?), then Supabase → Logs →
  Auth for the send attempt, then the spam folder.
- **"We can't send another email right now":** the hourly email rate limit was hit (a 429 from
  Supabase). Raise it, or wait.
- **Link says expired / sends you back to sign in:** the link was already used (some mail
  scanners open links before the user does) or the token expired. Request a new email.
- **Logo missing:** the Site URL is wrong, or `public/email/fiveframes-logo.png` isn't deployed.
