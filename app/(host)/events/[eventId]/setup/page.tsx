import { occasionOf } from "@/lib/looks/occasions";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck,
  Camera,
  CircleCheck,
  Clock,
  Download,
  Image as ImageIcon,
  Link2,
  Lock,
  Printer,
  QrCode,
} from "lucide-react";
import { requireHost } from "@/lib/auth/host-session";
import { getEventForHost, isFreeEventAvailable } from "@/lib/dal/events";
import { getDashboardVersion } from "@/lib/dal/dashboard-live";
import { getLatestPaymentForEvent } from "@/lib/dal/payments";
import { firstName, formatEventDate } from "@/lib/events/format";
import { getRequestBaseUrl } from "@/lib/http/base-url";
import { qrSvgDataUri } from "@/lib/media/qr";
import { hasPendingProviderPayment, REFUND_POLICY_COPY } from "@/lib/payments/pricing";
import { eventPlanFeatures, formatPrice, PLANS } from "@/lib/plans/registry";
import { DRAFT_PAYMENT_COPY } from "@/lib/payments/draft-payment";
import { isOnlinePaymentEnabled, SALES_CONTACT } from "@/lib/payments/mode";
import {
  activateFreeEventAction,
  chooseEventPlanAction,
  saveDetailsStepAction,
  saveLookStepAction,
  startCheckoutAction,
} from "../../actions";
import { DetailsStepForm } from "../../wizard-forms";
import { DashboardLive } from "../dashboard-live";
import { ActivateFreeButton, PlanPicker } from "@/components/ff/host/plan-picker";
import { LookStudio } from "@/components/ff/look/look-studio";
import { getEventThemeForHost } from "@/lib/dal/event-theme";
import { Button, ButtonAnchor, ButtonLink } from "@/components/ff/button";
import { CopyLinkButton } from "@/components/ff/copy-button";
import { JoinCodeBlock } from "@/components/ff/join-code";
import { joinPageAddress } from "@/lib/join-code/code";
import {
  NextStepsTimeline,
  WizardActions,
  WizardShell,
  type WizardStep,
} from "@/components/ff/host/wizard";
import { captureLinkPath, captureQrPath } from "@/lib/events/links";

export const metadata = { title: "Set up event · FiveFrames" };

/**
 * Create wizard for an existing event (D3 Details · D4 Look · D5 Share). Mapped onto the
 * accepted lifecycle without inventing states: Details and Look edit the draft; Share is where
 * a draft is activated by paying (product.md §7.2 — the link and QR only exist after payment,
 * invariant 7), and, once activated, where the QR and link are handed over.
 */
export default async function EventSetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ step?: string; checkout?: string; free?: string }>;
}) {
  const { eventId } = await params;
  const { step: stepParam, checkout, free: freeParam } = await searchParams;
  const host = await requireHost();
  const event = await getEventForHost(host.id, eventId);
  if (!event) notFound();

  const activated = Boolean(event.activated_at);
  const requested = stepParam === "look" ? 2 : stepParam === "share" ? 3 : 1;
  // After activation, details and look live in Settings; the wizard only hands over the QR.
  if (activated && requested !== 3) redirect(`/events/${eventId}/settings`);
  const step: WizardStep = requested;

  const stepHref = (s: WizardStep) =>
    `/events/${eventId}/setup?step=${s === 1 ? "details" : s === 2 ? "look" : "share"}`;
  const shared = {
    step,
    closeHref: activated ? `/events/${eventId}` : "/dashboard",
    stepHref: activated ? undefined : stepHref,
    status: activated ? "Event activated" : "Draft saved",
    statusTone: activated ? ("success" as const) : ("muted" as const),
  };

  const timeline = [
    {
      title: "Now · Set it up",
      body: "Name it, add a welcome, then activate it.",
      icon: <CalendarCheck />,
      done: step > 1 || activated,
    },
    {
      title: "After activation · Share",
      body: event.plan === "free" ? "Show the QR or send the link." : "Print the QR or send the link.",
      icon: <Link2 />,
      done: activated,
    },
    { title: "On the day · Open capture", body: "Guests shoot once you switch it on.", icon: <Camera /> },
    { title: "After · Reveal", body: "Review, hide any photo, then reveal.", icon: <ImageIcon /> },
  ];

  if (step === 1) {
    return (
      <WizardShell
        {...shared}
        title="What’s the occasion?"
        subtitle="Name your event and pick its date."
        aside={<NextStepsTimeline items={timeline} />}
      >
        <DetailsStepForm
          action={saveDetailsStepAction.bind(null, eventId)}
          event={event}
          timezones={Intl.supportedValuesOf("timeZone")}
          cancelHref="/dashboard"
        />
      </WizardShell>
    );
  }

  if (step === 2) {
    // Look is optional: Continue with nothing set keeps the default event (violet, no image,
    // no hashtag). The theme image is read through the owner's own access check.
    const theme = await getEventThemeForHost(host.id, eventId);
    return (
      <WizardShell
        {...shared}
        studio
        stepNote="optional"
        title="Make it yours"
        subtitle="Give your event its look. Skip it and it still looks finished."
      >
        <LookStudio
          mode="create"
          eventId={eventId}
          eventName={event.name}
          dateLabel={formatEventDate(event.event_date)}
          eventDate={event.event_date}
          activated={false}
          features={eventPlanFeatures(event)}
          initial={{
            occasion: occasionOf(event.occasion),
            look: event.look,
            signDesign: event.sign_design,
            accent: theme?.accent ?? "violet",
            hashtag: event.hashtag ?? "",
            message: event.host_message ?? "",
            sharingEnabled: event.sharing_enabled,
            imageUrl: theme?.imageUrl ?? null,
          }}
          action={saveLookStepAction.bind(null, eventId)}
          backHref={stepHref(1)}
        />
      </WizardShell>
    );
  }

  const dateLabel = formatEventDate(event.event_date, { year: true });
  const summary = (
    <div className="flex items-center gap-3 rounded-lg bg-surface-subtle p-3">
      <span aria-hidden className="ff-photo-header size-14 shrink-0 rounded-sm" />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="font-heading text-[18px] leading-tight font-semibold break-words text-ink">
          {event.name}
        </p>
        <p className="text-caption font-medium text-ink-muted">
          {[dateLabel, event.timezone].filter(Boolean).join(" · ")}
        </p>
      </div>
      {!activated && (
        <Link
          href={stepHref(1)}
          className="ff-focus shrink-0 rounded-md text-label font-semibold text-brand hover:underline"
        >
          Edit
        </Link>
      )}
    </div>
  );

  if (!activated) {
    const online = isOnlinePaymentEnabled();
    const [latestPayment, version, freeAvailable] = await Promise.all([
      online ? getLatestPaymentForEvent(host.id, eventId) : Promise.resolve(null),
      // Manual mode: the host is often beside the operator who confirms, so this page refreshes
      // itself into the QR hand-over the moment activation lands (D21's stream, D23).
      online ? Promise.resolve(null) : getDashboardVersion(host.id, eventId),
      isFreeEventAvailable(host.id),
    ]);
    const isPending = hasPendingProviderPayment(latestPayment);
    const name = firstName(host.name);
    // The host's plan choice (D24). Nothing is payable, confirmable or activatable until there is
    // one. A Free choice the account can no longer use counts as no choice.
    const chosen = event.plan === "free" && !freeAvailable ? null : event.plan;
    const plan = chosen ? PLANS[chosen] : null;
    const isFree = plan?.id === "free";
    const price = plan ? formatPrice(plan.pricePhp) : null;

    return (
      <WizardShell
        {...shared}
        title={`Ready to activate${name ? `, ${name}` : ""}?`}
        subtitle={
          isFree
            ? "Activate your Free event to get its link and QR code straight away. Capture stays closed until you open it."
            : online
              ? "Pay once to get your event link and QR code. Capture stays closed until you open it."
              : "Your event link and QR code are issued once FiveFrames confirms your payment. Capture stays closed until you open it."
        }
        aside={<NextStepsTimeline items={timeline} />}
      >
        {version && <DashboardLive eventId={eventId} version={version} />}
        <div className="flex flex-col gap-5 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-6">
          {summary}

          {online && checkout === "cancelled" && (
            <p role="status" className="rounded-lg border border-line p-4 text-label font-medium text-ink">
              Payment was cancelled. Nothing was charged — you can try again below.
            </p>
          )}
          {online && isPending && checkout !== "cancelled" && (
            <p role="status" className="flex items-start gap-3 rounded-lg bg-brand-tint p-4 text-label font-medium text-ink">
              <Clock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              {DRAFT_PAYMENT_COPY.checkout_unfinished.checkoutStatus}
            </p>
          )}

          {freeParam === "unavailable" && !freeAvailable && (
            <p role="status" className="rounded-lg border border-line p-4 text-label font-medium text-ink">
              This account has already used its Free event, so this one needs Standard or
              Premium.
            </p>
          )}

          <PlanPicker
            action={chooseEventPlanAction.bind(null, eventId)}
            value={chosen}
            offerFree={freeAvailable}
          />

          {plan && price && isFree && (
            <>
              <ul className="flex flex-col gap-2.5">
                <Benefit icon={<QrCode />}>
                  Your event link, its QR on screen and a phone-screen sign to send in a group
                  chat — issued the moment you activate.
                </Benefit>
                <Benefit icon={<Camera />}>
                  Five shots per guest, for up to {plan.guestSessionCap} guests.
                </Benefit>
                <Benefit icon={<CalendarCheck />}>
                  Your gallery is hosted for {plan.hostedAccessLabel} from activation. Download
                  your photos any time in that period.
                </Benefit>
                <Benefit icon={<ImageIcon />}>
                  Guests’ keepsakes come in one style. Print-ready signs and every keepsake style
                  come with Standard and Premium.
                </Benefit>
                <Benefit icon={<Clock />} muted>
                  Guests can’t shoot yet — capture opens only when you switch it on.
                </Benefit>
              </ul>

              <dl className="flex flex-col gap-3 rounded-lg bg-surface-subtle p-4">
                <PriceRow label={`FiveFrames ${plan.label}`} value={price} />
                <div className="border-t border-line pt-3">
                  <PriceRow label="Total" value={price} strong />
                </div>
                <p className="text-caption font-medium text-ink-muted">
                  Nothing to pay. Each account gets one Free event, and once it’s activated, Free
                  isn’t offered again.
                </p>
              </dl>
            </>
          )}

          {plan && price && !isFree && (
            <>
              <ul className="flex flex-col gap-2.5">
                <Benefit icon={<QrCode />}>
                  Your event link, QR and print-ready signage files — issued the moment payment is
                  confirmed. You print them yourself.
                </Benefit>
                <Benefit icon={<Camera />}>
                  Five shots per guest, for up to {plan.guestSessionCap} guests.
                </Benefit>
                <Benefit icon={<CalendarCheck />}>
                  Your gallery is hosted for {plan.hostedAccessLabel} from activation. Download
                  your photos any time in that period.
                </Benefit>
                <Benefit icon={<Clock />} muted>
                  Guests can’t shoot yet — capture opens only when you switch it on.
                </Benefit>
              </ul>

              <dl className="flex flex-col gap-3 rounded-lg bg-surface-subtle p-4">
                <PriceRow label={`FiveFrames ${plan.label}`} value={price} />
                {online ? (
                  <PriceRow label="Processing fees" value="Included — nothing extra" />
                ) : (
                  <PriceRow label="How you pay" value="Directly to FiveFrames" />
                )}
                <div className="border-t border-line pt-3">
                  <PriceRow label={online ? "Total today" : "Total"} value={price} strong />
                </div>
                <p className="text-caption font-medium text-ink-muted">
                  Paid once, for this event. There’s no renewal or subscription.
                </p>
                <p className="text-caption font-medium text-ink-muted">{REFUND_POLICY_COPY}</p>
              </dl>
            </>
          )}
        </div>

        {!plan ? (
          <WizardActions backHref={stepHref(2)}>
            <p className="text-label font-medium text-ink-muted">
              Choose a plan to see your total.
            </p>
          </WizardActions>
        ) : isFree ? (
          // The host's own Free activation (product.md §7.2): no payment, no operator, no wait.
          <form action={activateFreeEventAction.bind(null, eventId)} className="contents">
            <WizardActions backHref={stepHref(2)}>
              <ActivateFreeButton />
            </WizardActions>
          </form>
        ) : online ? (
          <>
            <form action={startCheckoutAction.bind(null, eventId)} className="contents">
              <WizardActions backHref={stepHref(2)}>
                <div className="flex flex-col gap-2 lg:items-end">
                  <Button type="submit" className="w-full lg:w-auto lg:px-8">
                    Pay online · {price}
                    <ArrowRight aria-hidden />
                  </Button>
                  <p className="flex items-center justify-center gap-1.5 text-caption font-medium text-ink-muted">
                    <Lock className="size-3.5" aria-hidden />
                    GCash, Maya or card — handled securely by PayMongo.
                  </p>
                </div>
              </WizardActions>
            </form>

            {/* Informational only (product.md §7.2) — not a state, and never a way for the host
                to declare their own payment. Always secondary to "Pay online". */}
            <p className="text-center text-caption font-medium text-ink-muted lg:text-left">
              Already arranged payment directly with FiveFrames? Your event will activate once we
              confirm receipt.
            </p>
          </>
        ) : (
          <>
            {/* Manual payment mode (product.md §7.2, D23). A status, never a control: nothing
                here lets the host declare, flag or request their own payment. */}
            <p
              role="status"
              className="flex items-start gap-3 rounded-lg bg-brand-tint p-4 text-label font-medium text-ink"
            >
              <Clock className="mt-0.5 size-4 shrink-0 text-brand-ink" aria-hidden />
              <span>
                Waiting for FiveFrames to confirm your payment. Keep this page open if you like —
                your link and QR code appear here as soon as it’s confirmed.
              </span>
            </p>
            <WizardActions backHref={stepHref(2)}>
              <ButtonLink
                href={`/events/${eventId}`}
                variant="secondary"
                className="w-full lg:w-auto lg:px-8"
              >
                Go to your event
              </ButtonLink>
            </WizardActions>
            <p className="text-center text-caption font-medium text-ink-muted lg:text-left">
              {SALES_CONTACT ? (
                <>
                  Haven’t arranged payment with us yet?{" "}
                  <a
                    href={SALES_CONTACT.href}
                    className="ff-focus rounded-sm font-semibold text-brand-ink underline-offset-4 hover:underline"
                  >
                    {SALES_CONTACT.label}
                  </a>
                </>
              ) : (
                "Haven’t arranged payment yet? Get in touch with FiveFrames — we set up every event with you directly."
              )}
            </p>
          </>
        )}
      </WizardShell>
    );
  }

  const baseUrl = await getRequestBaseUrl();
  const { printSignage, tableNumberCards } = eventPlanFeatures(event);
  const capturePath = captureLinkPath(event);
  const qrPath = captureQrPath(event);
  const qr = qrPath ? await qrSvgDataUri(`${baseUrl}${qrPath}`) : null;
  const displayHost = baseUrl.replace(/^https?:\/\//, "");
  const name = firstName(host.name);

  return (
    <WizardShell
      {...shared}
      title={`You’re all set${name ? `, ${name}` : ""}!`}
      subtitle="Share the QR code or link so guests can join on the day."
      aside={<NextStepsTimeline items={timeline} />}
    >
      <div className="flex flex-col gap-5 lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:p-6">
        {summary}
        {capturePath && qr ? (
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element -- server-rendered QR data URI */}
            <img
              src={qr}
              alt="QR code for the guest capture link"
              className="size-[180px] shrink-0 rounded-lg border border-line bg-surface p-4"
            />
            <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
              <p className="text-label font-semibold text-ink">Event link</p>
              <div className="flex items-center gap-2 rounded-md border border-line bg-surface-subtle p-1.5 pl-4">
                <span className="min-w-0 flex-1 truncate text-label font-medium text-ink" title={`${displayHost}${capturePath}`}>
                  {displayHost}
                  {capturePath}
                </span>
                <CopyLinkButton path={capturePath} label="Copy" size="compact" />
              </div>
              {event.join_code && (
                <JoinCodeBlock code={event.join_code} joinAddress={joinPageAddress(baseUrl)} size="md" />
              )}
              {printSignage ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <ButtonAnchor href={`/events/${eventId}/signage/qr`} download variant="secondary" size="sm">
                      <Download aria-hidden />
                      Download QR
                    </ButtonAnchor>
                    <ButtonAnchor href={`/events/${eventId}/signage/table-card`} download variant="secondary" size="sm">
                      <Printer aria-hidden />
                      Table card
                    </ButtonAnchor>
                  </div>
                  <p className="text-caption font-medium text-ink-muted">
                    Tip: print the QR on table cards or show it on a screen near the entrance. These are print-ready files to print yourself. Every
                    signage format (QR, table card, poster, digital
                    {tableNumberCards ? " and numbered table cards" : ""}) is in{" "}
                    <Link
                      href={`/events/${eventId}/settings/look?preview=signage`}
                      className="ff-focus rounded-sm font-semibold text-brand-ink underline-offset-4 hover:underline"
                    >
                      Look → Signage
                    </Link>
                    .
                  </p>
                </>
              ) : (
                <>
                  {/* Free (product.md §15.3.1): the link, this on-screen QR and the phone-screen
                      format. No printable signage is offered or served. */}
                  <ButtonAnchor href={`/events/${eventId}/signage/digital`} download variant="secondary" size="sm">
                    <Download aria-hidden />
                    Phone-screen sign
                  </ButtonAnchor>
                  <p className="text-caption font-medium text-ink-muted">
                    Tip: show this QR on your phone, or send the link or the phone-screen sign in
                    your group chat.
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          <p className="rounded-lg bg-surface-subtle p-4 text-label font-medium text-ink-muted">
            The capture link is currently revoked. Create a new one in Settings → Links.
          </p>
        )}
      </div>
      <WizardActions>
        <ButtonLink href={`/events/${eventId}`} className="w-full lg:w-auto lg:px-8">
          Go to event dashboard
          <ArrowRight aria-hidden />
        </ButtonLink>
      </WizardActions>
      <p className="flex items-center justify-center gap-1.5 text-caption font-medium text-ink-muted lg:justify-start">
        <CircleCheck className="size-3.5 text-success" aria-hidden />
        Guests who scan early will see a calm “not open yet” screen until you open capture.
      </p>
    </WizardShell>
  );
}

function Benefit({
  icon,
  muted,
  children,
}: {
  icon: React.ReactNode;
  muted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      className={`flex items-start gap-3 text-label font-medium [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 ${
        muted ? "text-ink-muted [&_svg]:text-ink-muted" : "text-ink [&_svg]:text-brand"
      }`}
    >
      {icon}
      <span>{children}</span>
    </li>
  );
}

function PriceRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? "text-label font-bold text-ink" : "text-label font-medium text-ink-muted"}>
        {label}
      </dt>
      <dd className={`tabular text-label ${strong ? "font-extrabold text-ink" : "font-semibold text-ink"}`}>
        {value}
      </dd>
    </div>
  );
}
