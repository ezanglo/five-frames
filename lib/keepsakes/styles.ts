/**
 * The keepsake style registry's identity: two families, five styles each (product.md §10.2,
 * architecture §7b, decisions D19/D20; names and lines from docs/design-direction.md). Client-safe
 * data only: the host Look studio and the guest picker list a family from here, and the routes
 * validate a style id against its family here. Geometry lives in `slots.ts` / `layout.ts`, and
 * the JSX templates in `templates/`.
 *
 * Ids are stable and unique across both families, so an id identifies its family. Product-facing
 * code never lists the ten together.
 *
 * Decision D33: the occasion decides the designs. Each occasion lists its own five per family,
 * Print and Signature first in every one; the other four are occasion-scoped (`wedding.arch`).
 * Other keeps the original ten, so `SINGLE_STYLES` / `FULL_SET_STYLES` are Other's lists and
 * the original ids stay Other's. A style is allowed for an event only when it is in that event's
 * occasion list (and its plan allows it): another occasion's style is refused.
 */

import type { PlanFeatures } from "@/lib/plans/registry";
import type { LookFontKey } from "@/lib/looks/fonts";
import { DEFAULT_OCCASION, OCCASION_KEYS, type OccasionKey } from "@/lib/looks/occasions";
import { BIRTHDAY_FULL_SET, BIRTHDAY_SINGLE } from "./occasions/birthday";
import { CHRISTMAS_FULL_SET, CHRISTMAS_SINGLE } from "./occasions/christmas";
import { CHRISTENING_FULL_SET, CHRISTENING_SINGLE } from "./occasions/christening";
import { CORPORATE_FULL_SET, CORPORATE_SINGLE } from "./occasions/corporate";
import { DEBUT_FULL_SET, DEBUT_SINGLE } from "./occasions/debut";
import { PARTY_FULL_SET, PARTY_SINGLE } from "./occasions/party";
import { REUNION_FULL_SET, REUNION_SINGLE } from "./occasions/reunion";
import { WEDDING_FULL_SET, WEDDING_SINGLE } from "./occasions/wedding";

export type KeepsakeFamily = "single" | "fullSet";

export type KeepsakeStyleMeta = {
  family: KeepsakeFamily;
  id: string;
  label: string;
  /** One line a guest (or host) understands in a list of five. */
  line: string;
  /** Which theme parts the style draws on (host Look shows these for the Full Set family). */
  uses: { image: boolean; color: true; hashtag: boolean };
  /**
   * The picker group the style belongs to (D34): Wedding's collections. Presentation only, never a
   * setting or a filter. Absent = listed with the anchors.
   */
  collection?: { key: string; label: string };
  /** Faces the style sets itself, beyond the look's (a Wedding collection's script, D34). */
  faces?: readonly LookFontKey[];
};

export const SINGLE_STYLES = [
  { family: "single", id: "print", label: "Print", line: "A clean white-bordered print", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "booth", label: "Booth", line: "Bold event color and a date stamp", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "poster", label: "Poster", line: "Your event up top, photo below", uses: { image: true, color: true, hashtag: true } },
  { family: "single", id: "journal", label: "Journal", line: "Editorial, with room for your message", uses: { image: true, color: true, hashtag: true } },
  { family: "single", id: "album", label: "Album", line: "A print laid on your event’s color", uses: { image: true, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const FULL_SET_STYLES = [
  { family: "fullSet", id: "signature", label: "Signature", line: "The FiveFrames shape, made of your five", uses: { image: true, color: true, hashtag: true } },
  { family: "fullSet", id: "strip", label: "Strip", line: "A photobooth strip on your event", uses: { image: true, color: true, hashtag: true } },
  { family: "fullSet", id: "grid", label: "Grid", line: "All five, side by side", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "spotlight", label: "Spotlight", line: "Your first photo leads, four follow", uses: { image: true, color: true, hashtag: true } },
  { family: "fullSet", id: "prints", label: "Prints", line: "Five prints on your event’s colour", uses: { image: true, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

const PRINT = SINGLE_STYLES[0];
const SIGNATURE = FULL_SET_STYLES[0];

/** Each occasion's five per family, Print and Signature first (D33). Other is the original ten. */
export const OCCASION_STYLES = {
  wedding: { single: [PRINT, ...WEDDING_SINGLE], fullSet: [SIGNATURE, ...WEDDING_FULL_SET] },
  debut: { single: [PRINT, ...DEBUT_SINGLE], fullSet: [SIGNATURE, ...DEBUT_FULL_SET] },
  birthday: { single: [PRINT, ...BIRTHDAY_SINGLE], fullSet: [SIGNATURE, ...BIRTHDAY_FULL_SET] },
  christening: { single: [PRINT, ...CHRISTENING_SINGLE], fullSet: [SIGNATURE, ...CHRISTENING_FULL_SET] },
  party: { single: [PRINT, ...PARTY_SINGLE], fullSet: [SIGNATURE, ...PARTY_FULL_SET] },
  corporate: { single: [PRINT, ...CORPORATE_SINGLE], fullSet: [SIGNATURE, ...CORPORATE_FULL_SET] },
  reunion: { single: [PRINT, ...REUNION_SINGLE], fullSet: [SIGNATURE, ...REUNION_FULL_SET] },
  christmas: { single: [PRINT, ...CHRISTMAS_SINGLE], fullSet: [SIGNATURE, ...CHRISTMAS_FULL_SET] },
  other: { single: SINGLE_STYLES, fullSet: FULL_SET_STYLES },
} as const satisfies Record<OccasionKey, { single: readonly KeepsakeStyleMeta[]; fullSet: readonly KeepsakeStyleMeta[] }>;

/** Every Single-photo style once (Print once), across occasions. Never a picker list. */
export const ALL_SINGLE_STYLES = [
  ...SINGLE_STYLES,
  ...WEDDING_SINGLE,
  ...DEBUT_SINGLE,
  ...BIRTHDAY_SINGLE,
  ...CHRISTMAS_SINGLE,
  ...CHRISTENING_SINGLE,
  ...PARTY_SINGLE,
  ...CORPORATE_SINGLE,
  ...REUNION_SINGLE,
] as const;

/** Every Full Set style once (Signature once), across occasions. Never a picker list. */
export const ALL_FULL_SET_STYLES = [
  ...FULL_SET_STYLES,
  ...WEDDING_FULL_SET,
  ...DEBUT_FULL_SET,
  ...BIRTHDAY_FULL_SET,
  ...CHRISTMAS_FULL_SET,
  ...CHRISTENING_FULL_SET,
  ...PARTY_FULL_SET,
  ...CORPORATE_FULL_SET,
  ...REUNION_FULL_SET,
] as const;

export type SingleStyleId = (typeof ALL_SINGLE_STYLES)[number]["id"];
export type FullSetStyleId = (typeof ALL_FULL_SET_STYLES)[number]["id"];
export type KeepsakeStyleId = SingleStyleId | FullSetStyleId;
/** Other's original ids (the templates in `templates/single.tsx` and `full-set.tsx`). */
export type OriginalSingleStyleId = (typeof SINGLE_STYLES)[number]["id"];
export type OriginalFullSetStyleId = (typeof FULL_SET_STYLES)[number]["id"];

export const PRESELECTED_SINGLE_STYLE = "print" satisfies SingleStyleId;
export const PRESELECTED_FULL_SET_STYLE = "signature" satisfies FullSetStyleId;

function occasionKey(occasion: OccasionKey | null | undefined): OccasionKey {
  return occasion && (OCCASION_KEYS as readonly string[]).includes(occasion) ? occasion : DEFAULT_OCCASION;
}

/** The occasion's five in a family (Other's when absent). */
export function stylesForFamily(family: KeepsakeFamily, occasion: OccasionKey = DEFAULT_OCCASION): readonly KeepsakeStyleMeta[] {
  return OCCASION_STYLES[occasionKey(occasion)][family];
}

export function preselectedStyle(family: KeepsakeFamily): KeepsakeStyleId {
  return family === "single" ? PRESELECTED_SINGLE_STYLE : PRESELECTED_FULL_SET_STYLE;
}

/** True only for a known Single-photo id (any occasion); a Full Set id (or anything else) is refused. */
export function isSingleStyleId(value: unknown): value is SingleStyleId {
  return typeof value === "string" && ALL_SINGLE_STYLES.some((s) => s.id === value);
}

/** True only for a known Full Set id (any occasion); a Single-photo id (or anything else) is refused. */
export function isFullSetStyleId(value: unknown): value is FullSetStyleId {
  return typeof value === "string" && ALL_FULL_SET_STYLES.some((s) => s.id === value);
}

export function isOriginalSingleStyle(id: SingleStyleId): id is OriginalSingleStyleId {
  return SINGLE_STYLES.some((s) => s.id === id);
}

export function isOriginalFullSetStyle(id: FullSetStyleId): id is OriginalFullSetStyleId {
  return FULL_SET_STYLES.some((s) => s.id === id);
}

export function styleMeta(id: KeepsakeStyleId): KeepsakeStyleMeta {
  return [...ALL_SINGLE_STYLES, ...ALL_FULL_SET_STYLES].find((s) => s.id === id)!;
}

/**
 * The styles an event offers in a family: its occasion's five (D33), cut to the family's
 * preselected one without every style (Free, product.md §15.3.1). The keepsake routes refuse any
 * other style for that event.
 */
export function stylesForPlan(family: KeepsakeFamily, features: PlanFeatures, occasion: OccasionKey): readonly KeepsakeStyleMeta[] {
  const styles = stylesForFamily(family, occasion);
  return features.allKeepsakeStyles ? styles : styles.filter((s) => s.id === preselectedStyle(family));
}

/** Server-side gate: the style is in the event's occasion list and the plan allows it. */
export function isStyleAllowed(id: KeepsakeStyleId, features: PlanFeatures, occasion: OccasionKey): boolean {
  const meta = [...ALL_SINGLE_STYLES, ...ALL_FULL_SET_STYLES].find((s) => s.id === id);
  if (!meta) return false;
  if (!stylesForFamily(meta.family, occasion).some((s) => s.id === id)) return false;
  return features.allKeepsakeStyles || id === preselectedStyle(meta.family);
}
