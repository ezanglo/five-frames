/**
 * Guest-facing keepsake controls and what each one does (design-direction.md → "Guest keepsake
 * flow", amended 2026-12-08). In the pilot, guests read the old labels as "it just downloads",
 * because buttons named Share and Save only opened the picker.
 *
 * Rule: **a guest-facing label says what the control does.** An entry point opens the picker and is
 * named for that. "Share" appears only on the control that opens the share sheet. The download is
 * always "Save image". The components read their labels from here, and `labels.test.ts` holds
 * each label to its action.
 */

export type KeepsakeControlAction = "openPicker" | "shareSheet" | "download";

export const KEEPSAKE_CONTROLS = {
  /** The labelled button on each completion / "Your photos" row. */
  rowEntry: { label: "Keepsake", action: "openPicker" },
  /** The own-photo viewer's Keepsake group. */
  viewerEntry: { label: "Make a keepsake", action: "openPicker" },
  /** The picker's share button: hands the prepared JPEG to the OS share sheet. */
  share: { label: "Share", action: "shareSheet" },
  /** The picker's save button: a `?download=1` navigation for the JPEG. */
  save: { label: "Save image", action: "download" },
} as const satisfies Record<string, { label: string; action: KeepsakeControlAction }>;

export const KEEPSAKE_PICKER_TITLE = "Make a keepsake";

/** The picker's two-option family choice (D29 amended): the photo tapped, or the guest's five. */
export const FAMILY_CHOICE_LABELS = { single: "This photo", fullSet: "Your five" } as const;

/**
 * In-app browsers with no share sheet. Never suggests opening another browser: the guest session
 * lives in the browser that joined.
 */
export const NO_SHARE_SHEET_LINE =
  "This browser can’t send straight to other apps. Save the image, then share it from your Photos.";
