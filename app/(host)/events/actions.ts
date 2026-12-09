"use server";

// Roles (D27, architecture §5b): the Settings saves, Reveal gallery, theme image, capture
// open/close, Hide/Unhide, link rotate/revoke and "Download all" (logged per part, D30) admit
// owner and support through their DAL functions. Everything else here (the Create wizard, plan,
// Free activation, checkout, delete/favorite) is owner-only by its DAL's `host_id` predicate.

import { redirect, notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireHost } from "@/lib/auth/host-session";
import {
  changeEventSettings,
  closeCapture,
  createDraftEvent,
  getEventForHost,
  InvalidLookError,
  InvalidSignDesignError,
  LookNotOnPlanError,
  SignDesignNotOnPlanError,
  openCapture,
  revokeEventToken,
  revokeGalleryToken,
  rotateEventToken,
  rotateGalleryToken,
  setEventPlan,
  updateEventConfig,
  type EventConfigInput,
} from "@/lib/dal/events";
import {
  listOriginalDownloadUrlsForEventHost,
  moderateCapture,
  type ModerationAction,
} from "@/lib/dal/captures";
import { activateFreeEvent, startProviderCheckout } from "@/lib/dal/payments";
import { isOnlinePaymentEnabled } from "@/lib/payments/mode";
import {
  beginThemeImageUpload,
  commitThemeImageUpload,
  removeThemeImage,
  type BeginThemeUploadResult,
  type CommitThemeUploadResult,
} from "@/lib/dal/event-theme";
import { DEFAULT_ACCENT, isAccentKey } from "@/lib/theme/accents";
import { HASHTAG_ERROR, normalizeHashtag } from "@/lib/theme/hashtag";
import type { GalleryVisibility, RevealMode } from "@/lib/db/types";
import { isGalleryLayout } from "@/lib/gallery/layouts";
import { zonedDateTimeLocalToUtcIso } from "@/lib/events/timezone";
import { getRequestBaseUrl } from "@/lib/http/base-url";
import { isPaidPlanId, isPlanId } from "@/lib/plans/registry";
import { DEFAULT_OCCASION, isOccasionKey } from "@/lib/looks/occasions";
import { isLookId } from "@/lib/looks/registry";
import { isSignDesignKey } from "@/lib/media/signage-occasions";

const REVEAL_MODES: RevealMode[] = ["after_event", "immediate", "custom"];
const VISIBILITIES: GalleryVisibility[] = ["anyone_with_link", "only_me"];
const VALID_TIME_ZONES = new Set(Intl.supportedValuesOf("timeZone"));

export type EventFormState = { error: string | null };

function field(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  if (typeof value !== "string" || value.trim() === "") return null;
  return value.trim();
}

/** Event details (Create · Details, Settings · Event & gallery): name, date, timezone. */
function parseDetails(formData: FormData): Pick<EventConfigInput, "name" | "eventDate" | "timezone"> | null {
  const name = field(formData, "name");
  if (!name) return null;
  const timezoneRaw = field(formData, "timezone") ?? "Asia/Manila";
  return {
    name: name.slice(0, 120),
    eventDate: field(formData, "eventDate"),
    timezone: VALID_TIME_ZONES.has(timezoneRaw) ? timezoneRaw : "Asia/Manila",
  };
}

/** After the party (Create · Details, Settings · Event & gallery): reveal timing and visibility. */
function parseAfterParty(
  formData: FormData,
  timezone: string,
): Pick<EventConfigInput, "revealMode" | "revealAt" | "visibility"> {
  const revealModeRaw = field(formData, "revealMode") ?? "after_event";
  const revealMode = REVEAL_MODES.includes(revealModeRaw as RevealMode)
    ? (revealModeRaw as RevealMode)
    : "after_event";

  const visibilityRaw = field(formData, "visibility") ?? "anyone_with_link";
  const visibility = VISIBILITIES.includes(visibilityRaw as GalleryVisibility)
    ? (visibilityRaw as GalleryVisibility)
    : "anyone_with_link";

  const revealAtLocal = field(formData, "revealAt");

  return {
    revealMode,
    // Interpreted as wall-clock time in the event's own timezone, not the server
    // process's timezone — a bare `new Date(revealAtLocal)` would silently use the
    // latter and store the wrong instant.
    revealAt:
      revealMode === "custom" && revealAtLocal
        ? zonedDateTimeLocalToUtcIso(revealAtLocal, timezone)
        : null,
    visibility,
  };
}

/**
 * Gallery layout (Settings · Event & gallery only, D22). Absent from the form — the Create flow,
 * which never shows it — means "leave it as stored", so saving those steps can't reset a choice.
 */
function parseGalleryLayout(
  formData: FormData,
): { ok: true; input: Pick<EventConfigInput, "galleryLayout"> | Record<string, never> } | { ok: false; error: string } {
  const raw = field(formData, "galleryLayout");
  if (raw === null) return { ok: true, input: {} };
  if (!isGalleryLayout(raw)) return { ok: false, error: "Choose Masonry, Rows or Grid." };
  return { ok: true, input: { galleryLayout: raw } };
}

/**
 * Time sections (Settings · Event & gallery only, D24). A checkbox posts nothing when unchecked,
 * so the form also posts `galleryTimeSectionsField`; without it (the Create flow) the stored value
 * is left alone, like the layout.
 */
function parseTimeSections(
  formData: FormData,
): Pick<EventConfigInput, "galleryTimeSections"> | Record<string, never> {
  if (formData.get("galleryTimeSectionsField") === null) return {};
  return { galleryTimeSections: formData.get("galleryTimeSections") === "on" };
}

type LookInput = Pick<EventConfigInput, "hostMessage" | "hashtag" | "accentColor" | "sharingEnabled"> &
  Partial<Pick<EventConfigInput, "occasion" | "look" | "signDesign">>;

/**
 * Occasion and look (D31), when the form carries them: the occasion chips (Create · Details and
 * the top of Look) and the look cards. "" for the look means "follow the occasion". The keys are
 * validated again, and the look gated by plan, in the DAL.
 */
function parseOccasionAndLook(formData: FormData): { ok: true; input: Partial<Pick<EventConfigInput, "occasion" | "look" | "signDesign">> } | { ok: false; error: string } {
  const input: Partial<Pick<EventConfigInput, "occasion" | "look" | "signDesign">> = {};
  if (formData.has("occasion")) {
    const occasion = field(formData, "occasion") ?? DEFAULT_OCCASION;
    if (!isOccasionKey(occasion)) return { ok: false, error: "Choose one of the occasions." };
    input.occasion = occasion;
  }
  if (formData.has("look")) {
    const look = field(formData, "look");
    if (look !== null && !isLookId(look)) return { ok: false, error: "Choose one of the looks." };
    input.look = look;
  }
  if (formData.has("signDesign")) {
    // The Signage tab's design (D34); "" = the occasion's default. Gated by plan in the DAL.
    const signDesign = field(formData, "signDesign");
    if (signDesign !== null && !isSignDesignKey(signDesign)) return { ok: false, error: "Choose one of the sign designs." };
    input.signDesign = signDesign;
  }
  return { ok: true, input };
}

/** A look the plan doesn't offer becomes a calm form error instead of a crash. */
async function lookSafe<T>(save: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: string }> {
  try {
    return { ok: true, value: await save() };
  } catch (error) {
    if (
      error instanceof LookNotOnPlanError ||
      error instanceof InvalidLookError ||
      error instanceof SignDesignNotOnPlanError ||
      error instanceof InvalidSignDesignError
    )
      return { ok: false, error: error.message };
    throw error;
  }
}

/**
 * Look (Create · Look, Settings · Look): event color, hashtag, welcome message and the Guest
 * keepsakes toggle (the existing sharing setting). The theme image is not here — it saves on its
 * own the moment its upload commits (architecture §7a). The hashtag and accent are validated
 * again in the DAL; this only turns a bad value into a calm form error.
 */
function parseLook(formData: FormData): { ok: true; input: LookInput } | { ok: false; error: string } {
  const rawHashtag = formData.get("hashtag");
  const hashtag = normalizeHashtag(typeof rawHashtag === "string" ? rawHashtag : "");
  if (!hashtag.ok) return { ok: false, error: HASHTAG_ERROR[hashtag.reason] };

  const accentRaw = field(formData, "accentColor") ?? DEFAULT_ACCENT;
  if (!isAccentKey(accentRaw)) return { ok: false, error: "Choose one of the event colors." };
  const occasionAndLook = parseOccasionAndLook(formData);
  if (!occasionAndLook.ok) return occasionAndLook;

  return {
    ok: true,
    input: {
      ...occasionAndLook.input,
      hostMessage: field(formData, "hostMessage"),
      hashtag: hashtag.value,
      accentColor: accentRaw,
      sharingEnabled: formData.get("sharingEnabled") === "on",
    },
  };
}

/** Create · Details for a new event: creates the draft, then continues to Look. */
export async function createEventAction(
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const host = await requireHost();
  const details = parseDetails(formData);
  if (!details) return { error: "Give your event a name." };

  const occasion = parseOccasionAndLook(formData);
  if (!occasion.ok) return { error: occasion.error };

  const draft = await createDraftEvent(host.id, details.name);
  await updateEventConfig(host.id, draft.id, {
    ...details,
    ...parseAfterParty(formData, details.timezone),
    ...occasion.input,
  });
  redirect(`/events/${draft.id}/setup?step=look`);
}

/** Create · Details for an existing draft (details and the After the party card). */
export async function saveDetailsStepAction(
  eventId: string,
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const host = await requireHost();
  const details = parseDetails(formData);
  if (!details) return { error: "Give your event a name." };

  const occasion = parseOccasionAndLook(formData);
  if (!occasion.ok) return { error: occasion.error };

  const updated = await updateEventConfig(host.id, eventId, {
    ...details,
    ...parseAfterParty(formData, details.timezone),
    ...occasion.input,
  });
  if (!updated) notFound();
  redirect(`/events/${eventId}/setup?step=look`);
}

/** Create · Look: color, hashtag, welcome message, Guest keepsakes. Continue with nothing set
 *  keeps the defaults — the default event. */
export async function saveLookStepAction(
  eventId: string,
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const host = await requireHost();
  const look = parseLook(formData);
  if (!look.ok) return { error: look.error };

  const saved = await lookSafe(() => updateEventConfig(host.id, eventId, look.input));
  if (!saved.ok) return { error: saved.error };
  if (!saved.value) notFound();
  redirect(`/events/${eventId}/setup?step=share`);
}

/** Settings · Event & gallery: name, date, timezone, reveal timing, visibility, gallery layout
 *  and time sections. */
export async function saveEventAndGalleryAction(
  eventId: string,
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const host = await requireHost();
  const details = parseDetails(formData);
  if (!details) return { error: "Give your event a name." };
  const layout = parseGalleryLayout(formData);
  if (!layout.ok) return { error: layout.error };

  const updated = await changeEventSettings(host.id, eventId, {
    ...details,
    ...parseAfterParty(formData, details.timezone),
    ...layout.input,
    ...parseTimeSections(formData),
  });
  if (!updated) notFound();
  redirect(`/events/${eventId}/settings?saved=1`);
}

/** Settings · Look: the same fields as Create · Look, saved with Save changes. */
export async function saveLookSettingsAction(
  eventId: string,
  _prev: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  const host = await requireHost();
  const look = parseLook(formData);
  if (!look.ok) return { error: look.error };

  const saved = await lookSafe(() => changeEventSettings(host.id, eventId, look.input));
  if (!saved.ok) return { error: saved.error };
  if (!saved.value) notFound();
  redirect(`/events/${eventId}/settings/look?saved=1`);
}

/**
 * Theme image, step 1 (architecture §7a): a signed upload capability for one server-chosen path
 * in this host's own event folder. Host session and ownership are checked here and in the DAL.
 */
export async function beginThemeImageUploadAction(
  eventId: string,
  file: { sizeBytes: number; contentType: string },
): Promise<BeginThemeUploadResult> {
  const host = await requireHost();
  return beginThemeImageUpload(host.id, eventId, {
    sizeBytes: Number(file.sizeBytes),
    contentType: String(file.contentType).toLowerCase(),
  });
}

/** Theme image, steps 2–4: normalize, swap, prune. Saves immediately — not with the form. */
export async function commitThemeImageUploadAction(
  eventId: string,
  uploadId: string,
): Promise<CommitThemeUploadResult> {
  const host = await requireHost();
  const result = await commitThemeImageUpload(host.id, eventId, String(uploadId));
  if (result.kind === "saved") revalidatePath(`/events/${eventId}`, "layout");
  return result;
}

/** Remove the theme image (after the host confirms). Accent, hashtag and everything else stay. */
export async function removeThemeImageAction(eventId: string) {
  const host = await requireHost();
  const result = await removeThemeImage(host.id, eventId);
  if (result.kind === "removed") revalidatePath(`/events/${eventId}`, "layout");
  return result;
}

/**
 * "Reveal gallery" on the dashboard. Not a new capability: it sets the same reveal timing the
 * host can already choose in Settings ("Immediately", product.md §7.4). Reveal still requires
 * activation, and visibility still governs who the gallery link admits.
 */
export async function revealGalleryNowAction(eventId: string) {
  const host = await requireHost();
  const updated = await changeEventSettings(
    host.id,
    eventId,
    { revealMode: "immediate", revealAt: null },
    "gallery_revealed",
  );
  if (!updated) notFound();
  redirect(`/events/${eventId}`);
}

/** Bound to the Share step's "Pay online" button (product.md §7.2). Redirects the host's
 *  browser to PayMongo's hosted checkout; activation itself only happens later, via the signed
 *  webhook (architecture §8), never here. In `manual` payment mode (D23) there is no button,
 *  and a replayed or crafted submission is sent back to the Share step instead. */
/**
 * Share step plan choice (product.md §7.2, §15.3, D24). Draft only: `setEventPlan` refuses an
 * activated event in the same statement, so a stale tab can't change a running event's plan.
 * Anything but a plan id is ignored. Choosing Free only selects it (refused once the account's
 * Free event is used); activating it is `activateFreeEventAction`.
 */
export async function chooseEventPlanAction(eventId: string, formData: FormData) {
  const host = await requireHost();
  const plan = formData.get("plan");
  if (isPlanId(plan)) await setEventPlan(host.id, eventId, plan);
  redirect(`/events/${eventId}/setup?step=share`);
}

/**
 * The Share step's "Activate free event" (product.md §7.2, criterion 71). The host activates
 * it themselves; the server decides whether the account still has its Free event. A repeated
 * tap or a second tab lands on the same result, never a second Free event.
 */
export async function activateFreeEventAction(eventId: string) {
  const host = await requireHost();
  const result = await activateFreeEvent(host.id, eventId);
  if (result.outcome === "not_found") notFound();
  redirect(
    `/events/${eventId}/setup?step=share${result.outcome === "unavailable" ? "&free=unavailable" : ""}`,
  );
}

export async function startCheckoutAction(eventId: string) {
  const host = await requireHost();
  if (!isOnlinePaymentEnabled()) redirect(`/events/${eventId}/setup?step=share`);
  // The price is the chosen plan's; without one there is nothing to pay for yet.
  const event = await getEventForHost(host.id, eventId);
  if (!event) notFound();
  if (!isPaidPlanId(event.plan)) redirect(`/events/${eventId}/setup?step=share`);
  const baseUrl = await getRequestBaseUrl();

  const session = await startProviderCheckout(host.id, eventId, baseUrl);
  if (!session) {
    notFound();
  }

  redirect(session.checkoutUrl);
}

export async function openCaptureAction(eventId: string) {
  const host = await requireHost();
  await openCapture(host.id, eventId);
  redirect(`/events/${eventId}`);
}

export async function closeCaptureAction(eventId: string) {
  const host = await requireHost();
  await closeCapture(host.id, eventId);
  redirect(`/events/${eventId}`);
}

/** Bound to a moderation button; no redirect, so the same route's server components
 *  just re-render with the updated capture in place. */
export async function moderateCaptureAction(
  eventId: string,
  captureId: string,
  action: ModerationAction,
) {
  const host = await requireHost();
  await moderateCapture(host.id, eventId, captureId, action);
}

/** Bound to "Download all" (product.md §11.2.3, decision D25). Returns one part of up to 500
 *  originals with freshly signed URLs: the browser asks right before it builds that part's ZIP,
 *  and again if a URL is refused mid-part. No server-side ZIP, no media bytes through here.
 *  Owner or support; support logs each part (D30). */
export async function getBulkDownloadPartAction(eventId: string, partIndex: number) {
  const host = await requireHost();
  if (!Number.isInteger(partIndex) || partIndex < 0) notFound();
  const part = await listOriginalDownloadUrlsForEventHost(host.id, eventId, partIndex);
  if (!part) {
    notFound();
  }
  return part;
}

/** Bound to link rotate/revoke buttons (product.md §8.1, roadmap Slice 5). They are called
 *  from a client component, so nothing re-renders on its own: revalidate the event layout or
 *  the Links page keeps showing the dead link and join code (D32, criterion 107). */
export async function rotateEventTokenAction(eventId: string) {
  const host = await requireHost();
  await rotateEventToken(host.id, eventId);
  revalidatePath(`/events/${eventId}`, "layout");
}

export async function revokeEventTokenAction(eventId: string) {
  const host = await requireHost();
  await revokeEventToken(host.id, eventId);
  revalidatePath(`/events/${eventId}`, "layout");
}

export async function rotateGalleryTokenAction(eventId: string) {
  const host = await requireHost();
  await rotateGalleryToken(host.id, eventId);
  revalidatePath(`/events/${eventId}`, "layout");
}

export async function revokeGalleryTokenAction(eventId: string) {
  const host = await requireHost();
  await revokeGalleryToken(host.id, eventId);
  revalidatePath(`/events/${eventId}`, "layout");
}
