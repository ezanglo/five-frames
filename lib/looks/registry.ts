import { eventPlanFeatures, type PlanFeatures, type PlanId } from "@/lib/plans/registry";
import boardroom from "./definitions/boardroom.json";
import boldPop from "./definitions/bold-pop.json";
import classic from "./definitions/classic.json";
import confetti from "./definitions/confetti.json";
import filipiniana from "./definitions/filipiniana.json";
import film from "./definitions/film.json";
import gala from "./definitions/gala.json";
import garden from "./definitions/garden.json";
import glam from "./definitions/glam.json";
import modern from "./definitions/modern.json";
import mono from "./definitions/mono.json";
import original from "./definitions/original.json";
import playful from "./definitions/playful.json";
import postcard from "./definitions/postcard.json";
import retro from "./definitions/retro.json";
import romance from "./definitions/romance.json";
import soft from "./definitions/soft.json";
import { DEFAULT_OCCASION, OCCASION_KEYS, occasionOf, type OccasionKey } from "./occasions";
import { parseLookDefinition, type LookDefinition } from "./schema";

/**
 * The look registry (product.md §10.1 "Occasion and look", decision D31). Client-safe: the host
 * Look screen, the guest picker's previews and the server renderers all read this one table.
 *
 * `events.look` stores a key (or null = follow the occasion's default); hosts see labels only.
 * Launch is phased (product.md §18): Wedding, Debut and Birthday recommend all five of their
 * looks, the other occasions at least three. `PLANNED_LOOKS` names what each occasion still gains.
 */

const FILES = [
  original,
  classic,
  garden,
  filipiniana,
  romance,
  modern,
  gala,
  glam,
  confetti,
  playful,
  retro,
  boldPop,
  soft,
  boardroom,
  postcard,
  film,
  mono,
];

export const LOOK_DEFINITIONS: readonly LookDefinition[] = FILES.map(parseLookDefinition);

export type LookId = string & { readonly __look?: true };

const BY_ID = new Map(LOOK_DEFINITIONS.map((look) => [look.id, look]));

export const ORIGINAL_LOOK_ID = "original";

/** Each occasion's recommended looks, default first (design-direction.md → "Occasions and looks"). */
export const OCCASION_LOOKS: Record<OccasionKey, readonly string[]> = {
  wedding: ["classic", "garden", "filipiniana", "romance", "modern"],
  debut: ["gala", "garden", "filipiniana", "romance", "glam"],
  birthday: ["confetti", "playful", "retro", "bold-pop", "soft"],
  christening: ["soft", "classic", "garden", "playful"],
  party: ["bold-pop", "confetti", "glam", "original"],
  corporate: ["boardroom", "modern", "mono", "gala"],
  reunion: ["postcard", "film", "retro"],
  // Christmas (D34 c): gold-on-night first, then the warm classics until its own designs ship.
  christmas: ["gala", "classic", "glam", "confetti", "filipiniana"],
  other: ["original", "mono", "film"],
};

/** Looks still to come per occasion after launch (working names, design owns them). */
export const PLANNED_LOOKS: Partial<Record<OccasionKey, readonly string[]>> = {
  christening: ["heavenly"],
  party: ["neon"],
  corporate: ["neon"],
  reunion: ["fiesta", "tropical"],
  other: ["fiesta", "tropical"],
};

export function isLookId(value: unknown): value is LookId {
  return typeof value === "string" && BY_ID.has(value);
}

export function lookById(id: string): LookDefinition {
  return BY_ID.get(id) ?? BY_ID.get(ORIGINAL_LOOK_ID)!;
}

export function defaultLookFor(occasion: unknown): LookDefinition {
  return lookById(OCCASION_LOOKS[occasionOf(occasion)][0]);
}

export function recommendedLooks(occasion: unknown): LookDefinition[] {
  return OCCASION_LOOKS[occasionOf(occasion)].map(lookById);
}

/** Every occasion's default look: what a Free event may use (product.md §15.3.1). */
export const DEFAULT_LOOK_IDS: ReadonlySet<string> = new Set(OCCASION_KEYS.map((o) => OCCASION_LOOKS[o][0]));

export function isLookAllowed(lookId: string, features: PlanFeatures): boolean {
  return features.allLooks || DEFAULT_LOOK_IDS.has(lookId);
}

/** The looks a plan offers, in registry order. */
export function looksForPlan(features: PlanFeatures): LookDefinition[] {
  return LOOK_DEFINITIONS.filter((look) => isLookAllowed(look.id, features));
}

/** The occasions each look is the default for, for Free's grouped list. */
export function defaultForLabelled(look: LookDefinition): OccasionKey[] {
  return OCCASION_KEYS.filter((o) => OCCASION_LOOKS[o][0] === look.id);
}

export type LookSource = {
  occasion?: string | null;
  look?: string | null;
  plan?: PlanId | null;
};

/**
 * The look an event's keepsakes and signage are drawn in. A chosen look wins; otherwise the
 * occasion's default (product.md §10.1). An event with neither, including every event created
 * before looks existed, is FiveFrames Original (criterion 101).
 *
 * The plan gate lives here, where every renderer (server export, signage, previews) gets its look,
 * so a Free event's bytes are never produced in a look its plan doesn't offer (criterion 104). A
 * stored look the plan doesn't allow (one picked on a draft before Free was chosen) renders as the
 * occasion's default rather than failing the guest's keepsake. Saving such a look is refused too.
 */
export function effectiveLook(source: LookSource): LookDefinition {
  const fallback = defaultLookFor(source.occasion ?? DEFAULT_OCCASION);
  if (!source.look || !isLookId(source.look)) return fallback;
  if (!isLookAllowed(source.look, eventPlanFeatures({ plan: source.plan ?? null }))) return fallback;
  return lookById(source.look);
}
