import { Address, AuthEmail, Paragraph } from "./_shared/layout";
import { CONFIRM_SIGNUP_URL, EMAIL } from "./_shared/supabase";

/** Supabase "Confirm sign up" template — sent on sign-up and on "Resend". */
export const subject = "Confirm your FiveFrames account";

export default function ConfirmSignupEmail() {
  return (
    <AuthEmail
      preview="Confirm your email to finish creating your FiveFrames account."
      heading="Confirm your email"
      action={{ label: "Confirm email", href: CONFIRM_SIGNUP_URL }}
      note="If you didn’t create a FiveFrames account, you can ignore this email."
    >
      <Paragraph>
        Tap the button below to confirm <Address>{EMAIL}</Address> and finish creating your FiveFrames
        account.
      </Paragraph>
      <Paragraph>The link works once.</Paragraph>
    </AuthEmail>
  );
}
