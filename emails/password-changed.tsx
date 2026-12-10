import { Address, AuthEmail, Paragraph } from "./_shared/layout";
import { EMAIL, FORGOT_PASSWORD_URL } from "./_shared/supabase";

/**
 * Supabase "Password changed" security notification. Sent only if the notification is turned on
 * for the project (Authentication → Email Templates → Security notifications).
 */
export const subject = "Your FiveFrames password was changed";

export default function PasswordChangedEmail() {
  return (
    <AuthEmail
      preview="The password for your FiveFrames account was just changed."
      heading="Your password was changed"
      action={{ label: "Reset password", href: FORGOT_PASSWORD_URL }}
      note="You’re getting this email because the password on your FiveFrames account changed."
    >
      <Paragraph>
        The password for <Address>{EMAIL}</Address> was just changed. If that was you, there’s nothing
        else to do.
      </Paragraph>
      <Paragraph>If it wasn’t you, reset your password now to secure your account.</Paragraph>
    </AuthEmail>
  );
}
