import { CopyTextButton } from "@/components/ff/copy-button";
import { formatJoinCode } from "@/lib/join-code/code";
import { cn } from "@/lib/utils";

/**
 * The event's join code on host pages (D32; design-direction.md → Join code): large enough to
 * read out, always grouped `K7Q-M4X`, in the body face with wide tracking and tabular figures,
 * never a display face. Only rendered for an activated event with a live link: a Draft or a
 * turned-off link has no code, and nothing is shown.
 */
export function JoinCodeBlock({
  code,
  joinAddress,
  className,
  size = "lg",
}: {
  /** Stored, ungrouped code. */
  code: string;
  /** `fiveframes.app/join`, as signage prints it. */
  joinAddress: string;
  className?: string;
  size?: "lg" | "md";
}) {
  const grouped = formatJoinCode(code);
  return (
    <div className={cn("flex flex-col gap-2 rounded-lg bg-surface-subtle p-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-micro font-bold tracking-[0.08em] text-ink-muted uppercase">Join code</p>
          <p
            className={cn(
              "font-sans font-bold text-ink tabular-nums",
              size === "lg" ? "text-[40px] leading-none tracking-[0.12em]" : "text-[28px] leading-none tracking-[0.1em]",
            )}
            aria-label={`Join code ${grouped.split("").join(" ")}`}
          >
            {grouped}
          </p>
        </div>
        <CopyTextButton text={grouped} ariaLabel="Copy join code" size="compact" className="bg-surface" />
      </div>
      <p className="text-caption font-medium text-ink-muted">
        Read it out or put it on screen for guests who can’t scan. They type it at{" "}
        <span className="font-semibold text-ink">{joinAddress}</span>.
      </p>
    </div>
  );
}
