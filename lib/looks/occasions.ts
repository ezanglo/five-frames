/**
 * The event's occasion (product.md §10.1 "Occasion and look", decision D31). Client-safe.
 *
 * The occasion only orders the looks: it decides which looks the host sees first, and nothing
 * else. It never changes the capture flow, plan, price, frame count or guest-facing copy. The
 * database stores the key (`events.occasion`, default `other`); hosts only ever see the label.
 */

export const OCCASION_KEYS = [
  "wedding",
  "debut",
  "birthday",
  "christening",
  "party",
  "corporate",
  "reunion",
  "christmas",
  "other",
] as const;

export type OccasionKey = (typeof OCCASION_KEYS)[number];

export const DEFAULT_OCCASION: OccasionKey = "other";

export const OCCASION_LABELS: Record<OccasionKey, string> = {
  wedding: "Wedding",
  debut: "Debut",
  birthday: "Birthday",
  christening: "Christening & dedication",
  party: "Party",
  corporate: "Corporate",
  reunion: "Reunion & trips",
  christmas: "Christmas",
  other: "Other",
};

export const OCCASIONS: readonly { key: OccasionKey; label: string }[] = OCCASION_KEYS.map((key) => ({
  key,
  label: OCCASION_LABELS[key],
}));

export function isOccasionKey(value: unknown): value is OccasionKey {
  return typeof value === "string" && (OCCASION_KEYS as readonly string[]).includes(value);
}

/** An unknown or missing value reads as Other, never as an error on a render path. */
export function occasionOf(value: unknown): OccasionKey {
  return isOccasionKey(value) ? value : DEFAULT_OCCASION;
}
