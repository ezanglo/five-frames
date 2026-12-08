import type { Metadata } from "next";
import { Wordmark } from "@/components/ff/wordmark";
import { Button } from "@/components/ff/button";
import { Field } from "@/components/ff/field";
import { formatJoinCodeInput } from "@/lib/join-code/code";
import { joinWithCode } from "./actions";
import { JoinCodeInput } from "./join-code-input";

export const metadata: Metadata = {
  title: "Join an event · FiveFrames",
  robots: { index: false, follow: false },
};

/** design-direction.md → Join code: one fixed copy per outcome, whatever went wrong. */
const MESSAGES = {
  no: "That code didn’t work. Check it with your host and try again.",
  paused: "Too many tries from this network. Wait a few minutes and try again.",
} as const;

/**
 * The join page (D32, product.md §8.1): for phones that can't scan the QR. One light,
 * FiveFrames-branded screen with no event theme, since no event is known yet. It is a plain
 * HTML form, so it works without JavaScript on older browsers.
 */
export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ r?: string; c?: string }>;
}) {
  const { r, c } = await searchParams;
  const message = r === "paused" ? MESSAGES.paused : r === "no" ? MESSAGES.no : null;
  const kept = typeof c === "string" ? formatJoinCodeInput(c) : "";

  return (
    <div className="ff-safe-top ff-safe-bottom flex min-h-dvh flex-col bg-surface px-5 pb-8">
      <header className="flex h-16 items-center">
        <Wordmark href="/" />
      </header>
      <main className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center gap-7 pb-16">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-display font-semibold text-ink">Join an event</h1>
          <p className="text-body text-ink-muted">Type the code from the sign or from your host.</p>
        </div>
        <form action={joinWithCode} className="flex flex-col gap-5" noValidate>
          <Field
            label="Event code"
            htmlFor="code"
            error={message}
            errorId="code-message"
            hint="Six letters and numbers, like K7Q-M4X."
            hintId="code-hint"
          >
            <JoinCodeInput defaultValue={kept} invalid={Boolean(message)} describedBy={message ? "code-message" : "code-hint"} />
          </Field>
          <Button type="submit" size="lg" className="w-full">
            Join
          </Button>
        </form>
        <p className="text-caption font-medium text-ink-muted">No app. No account.</p>
      </main>
    </div>
  );
}
