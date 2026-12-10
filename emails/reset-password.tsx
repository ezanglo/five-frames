import { Address, AuthEmail, Paragraph } from "./_shared/layout";
import { EMAIL, RESET_PASSWORD_URL } from "./_shared/supabase";

/** Supabase "Reset password" template. */
export const subject = "Reset your FiveFrames password";

export default function ResetPasswordEmail() {
  return (
    <AuthEmail
      preview="Choose a new password for your FiveFrames account."
      heading="Reset your password"
      action={{ label: "Reset password", href: RESET_PASSWORD_URL }}
      note="If you didn’t ask to reset your password, you can ignore this email. Your password stays the same."
    >
      <Paragraph>
        Someone asked to reset the password for <Address>{EMAIL}</Address>. Tap the button below to
        choose a new one.
      </Paragraph>
      <Paragraph>The link works once.</Paragraph>
    </AuthEmail>
  );
}
