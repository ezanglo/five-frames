import { Camera, Images, Link2 } from "lucide-react";
import type { ReactNode } from "react";
import { requireEventAccess } from "@/lib/auth/event-session";
import { isGalleryRevealed } from "@/lib/events/lifecycle";
import {
  revokeEventTokenAction,
  revokeGalleryTokenAction,
  rotateEventTokenAction,
  rotateGalleryTokenAction,
} from "@/app/(host)/events/actions";
import { ButtonLink } from "@/components/ff/button";
import { HighlightCard, SectionCard } from "@/components/ff/cards";
import { ConfirmButton } from "@/components/ff/confirm-button";
import { CopyLinkButton } from "@/components/ff/copy-button";
import { captureLinkPath, galleryLinkPath } from "@/lib/events/links";
import { JoinCodeBlock } from "@/components/ff/join-code";
import { joinPageAddress } from "@/lib/join-code/code";
import { getRequestBaseUrl } from "@/lib/http/base-url";

export const metadata = { title: "Links · Settings · FiveFrames" };

/**
 * Settings · Links (product.md §8.1): the capture and gallery links, with rotate and revoke.
 * Links only exist after payment (invariant 7), so a draft shows where they'll come from.
 */
export default async function LinksSettingsPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;
  const { event, role } = await requireEventAccess(eventId);

  if (!event.activated_at) {
    return (
      <div className="flex flex-col gap-4 lg:max-w-[820px]">
        <HighlightCard
          icon={<Link2 />}
          title="Your links arrive when you activate"
          body="The capture link, its QR code, the join code and the gallery link are issued the moment payment is confirmed."
        />
        {/* Activation is the host's (the Share step is owner-only, product.md §5.1.3). */}
        {role === "owner" && (
          <ButtonLink href={`/events/${eventId}/setup?step=share`} variant="secondary" size="md" className="self-start">
            Go to activation
          </ButtonLink>
        )}
      </div>
    );
  }

  return (
    <div className="lg:max-w-[820px]">
      <SectionCard
        title="Links"
        caption="If a link leaks, rotate it — the old one stops working immediately."
        titleFont="heading"
      >
        <LinkRow
          icon={<Camera />}
          label="Capture link"
          help="For guests at the venue — lets them join and shoot while capture is open."
          path={captureLinkPath(event)}
          rotate={rotateEventTokenAction.bind(null, eventId)}
          revoke={revokeEventTokenAction.bind(null, eventId)}
          rotateNote="The join code changes too, and the old one stops working. Signage you already downloaded shows the old code."
          revokeNote="The join code stops working too."
        >
          {event.join_code && (
            <JoinCodeBlock code={event.join_code} joinAddress={joinPageAddress(await getRequestBaseUrl())} size="md" className="bg-surface" />
          )}
        </LinkRow>
        <LinkRow
          icon={<Images />}
          label="Gallery link"
          help={
            !isGalleryRevealed(event)
              ? "View-only. Opens nothing until the gallery is revealed."
              : event.visibility === "only_me"
                ? "View-only. Visibility is set to only you, so it opens nothing for anyone else."
                : "View-only. Anyone with it can see the revealed gallery now."
          }
          path={galleryLinkPath(event)}
          rotate={rotateGalleryTokenAction.bind(null, eventId)}
          revoke={revokeGalleryTokenAction.bind(null, eventId)}
        />
      </SectionCard>
    </div>
  );
}

/**
 * One capture or gallery link (product.md §8.1). Rotate issues a new unguessable token and
 * immediately invalidates the old one; revoke clears it; rotate on a revoked link re-issues one.
 */
function LinkRow({
  icon,
  label,
  help,
  path,
  rotate,
  revoke,
  rotateNote,
  revokeNote,
  children,
}: {
  icon: ReactNode;
  label: string;
  help: string;
  path: string | null;
  rotate: () => Promise<void>;
  revoke: () => Promise<void>;
  /** Appended to the rotate confirmation (the capture link's join code changes with it). */
  rotateNote?: string;
  revokeNote?: string;
  children?: ReactNode;
}) {
  const lower = label.toLowerCase();
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface-subtle p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-brand [&_svg]:size-5">
          {icon}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-label font-bold text-ink">{label}</p>
          <p className="text-caption font-medium text-ink-muted">{help}</p>
          {path ? (
            <p className="truncate text-caption font-semibold text-ink" title={path}>
              {path}
            </p>
          ) : (
            <p className="text-caption font-semibold text-ink-muted">No link issued.</p>
          )}
        </div>
      </div>
      {children}
      <div className="flex flex-wrap gap-2">
        {path && <CopyLinkButton path={path} variant="dark" size="compact" />}
        <ConfirmButton
          action={rotate}
          title={path ? `Rotate the ${lower}?` : `Create a new ${lower}?`}
          body={
            path
              ? `The current link stops working immediately. Anyone who needs it will need the new one.${rotateNote ? ` ${rotateNote}` : ""}`
              : "A new, unguessable link will be issued."
          }
          confirmLabel={path ? "Rotate link" : "Create link"}
          variant="secondary"
          size="compact"
          className="bg-surface"
        >
          {path ? "Rotate" : "Create link"}
        </ConfirmButton>
        {path && (
          <ConfirmButton
            action={revoke}
            title={`Revoke the ${lower}?`}
            body={`It stops working immediately, and no link exists until you create a new one.${revokeNote ? ` ${revokeNote}` : ""}`}
            confirmLabel="Revoke link"
            destructive
            variant="danger"
            size="compact"
          >
            Revoke
          </ConfirmButton>
        )}
      </div>
    </div>
  );
}
