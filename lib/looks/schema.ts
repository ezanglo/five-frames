import { isAccentKey, type AccentKey } from "@/lib/theme/accents";
import { isLookFontKey, type LookFontKey } from "./fonts";
import { isOccasionKey, type OccasionKey } from "./occasions";

/**
 * The look definition file format (decision D31, "Look definition files"). One versioned JSON file
 * per look in `definitions/`, from closed vocabularies only: font keys from `fonts.ts`, texture and
 * ornament names from `ornaments.ts`, placements and treatments from the fixed lists below. No raw
 * CSS, no host values, nothing that can reach the QR plate. `parseLookDefinition` is the one gate
 * every file passes, at load and in `looks.test.ts`; a later internal builder writes the same
 * files through the same gate.
 */

export const TEXTURE_IDS = ["none", "grain", "linen", "dots"] as const;
export type TextureId = (typeof TEXTURE_IDS)[number];

export const ORNAMENT_IDS = [
  "none",
  "keyline",
  "double-rule",
  "corner-ticks",
  "deco-corners",
  "sparkles",
  "confetti",
  "dots-border",
  "retro-stripes",
  "pop-blocks",
  "scallop-border",
  "perforation",
  "sprockets",
  "botanical-corners",
  "calado-border",
] as const;
export type OrnamentId = (typeof ORNAMENT_IDS)[number];

/**
 * How prominent the theme image is where a surface shows one. `standard` is the original
 * treatment; `hero` lightens the legibility wash so the photo leads (a prenup photo on a wedding
 * sign); `quiet` deepens it so type leads. Never changes where or how the image is cropped.
 */
export const THEME_IMAGE_TREATMENTS = ["quiet", "standard", "hero"] as const;
export type ThemeImageTreatment = (typeof THEME_IMAGE_TREATMENTS)[number];

/**
 * Where the host's accent goes beyond its fixed marks (accent squares, bands, brackets, hashtag
 * ink): `marks` keeps it there and draws ornament in the look's own detail neutral; `ornament`
 * also draws the ornament in the accent.
 */
export const ACCENT_USES = ["marks", "ornament"] as const;
export type AccentUse = (typeof ACCENT_USES)[number];

export const TYPE_CASES = ["as-typed", "upper"] as const;
export type TypeCase = (typeof TYPE_CASES)[number];

export type LookPalette = {
  /** The keepsake canvas where the original design is white. Never the signage scan side. */
  paper: string;
  /** Text on paper and on white objects. */
  ink: string;
  /** Secondary text (dates, weekdays) on paper and white objects. */
  muted: string;
  /** Dark fields: the Poster field, signage identity fields. */
  night: string;
  /** The deeper ground under a full-bleed theme image (Strip, Spotlight band). */
  deep: string;
  /** Ornament ink when `accentUse` is `marks`. Decoration only, never text. */
  detail: string;
};

export type LookDefinition = {
  id: string;
  version: number;
  label: string;
  /** One line for the host's look card. */
  description: string;
  /** Occasions that recommend this look. Their order lives in `registry.ts` (`OCCASION_LOOKS`). */
  occasions: OccasionKey[];
  /** Occasions whose default this look is. */
  defaultFor: OccasionKey[];
  typography: {
    /** The event name. */
    display: LookFontKey;
    /** Journal's pull-quote and day numeral. A script look sets a legible face here. */
    accentFace: LookFontKey;
    case: TypeCase;
    /** Letter spacing in em, or null for each composition's own (the original design's). */
    tracking: number | null;
    /** Multiplies each composition's name sizes, so a face reads at the same visual size. */
    scale: number;
  };
  palette: LookPalette;
  surface: { texture: TextureId };
  ornaments: { keepsake: OrnamentId; signage: OrnamentId };
  themeImage: ThemeImageTreatment;
  accentUse: AccentUse;
  /** Shown beside the look as "Use this color". Never applied on its own. */
  suggestedAccent: AccentKey | null;
};

const HEX = /^#[0-9A-F]{6}$/;
const ID = /^[a-z][a-z0-9-]{1,30}$/;
const KEYS = [
  "id",
  "version",
  "label",
  "description",
  "occasions",
  "defaultFor",
  "typography",
  "palette",
  "surface",
  "ornaments",
  "themeImage",
  "accentUse",
  "suggestedAccent",
];
const PALETTE_KEYS = ["paper", "ink", "muted", "night", "deep", "detail"] as const;

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

function exactKeys(value: unknown, keys: readonly string[], where: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError(`${where}: not an object`);
  const record = value as Record<string, unknown>;
  const extra = Object.keys(record).filter((k) => !keys.includes(k));
  const missing = keys.filter((k) => !(k in record));
  if (extra.length || missing.length) {
    throw new TypeError(`${where}: unexpected [${extra.join(", ")}] missing [${missing.join(", ")}]`);
  }
  return record;
}

/** Validates one definition file. Throws with the offending field; returns a typed copy. */
export function parseLookDefinition(raw: unknown): LookDefinition {
  const r = exactKeys(raw, KEYS, "look");
  const where = `look ${String(r.id)}`;
  const fail = (field: string): never => {
    throw new TypeError(`${where}: invalid ${field}`);
  };

  if (typeof r.id !== "string" || !ID.test(r.id)) fail("id");
  if (!Number.isInteger(r.version) || (r.version as number) < 1) fail("version");
  if (typeof r.label !== "string" || !r.label.trim() || r.label.length > 24) fail("label");
  if (typeof r.description !== "string" || !r.description.trim() || r.description.length > 140) fail("description");
  if (!Array.isArray(r.occasions) || !r.occasions.every(isOccasionKey)) fail("occasions");
  if (!Array.isArray(r.defaultFor) || !r.defaultFor.every(isOccasionKey)) fail("defaultFor");
  if (!(r.defaultFor as string[]).every((o) => (r.occasions as string[]).includes(o))) fail("defaultFor (not recommended)");

  const t = exactKeys(r.typography, ["display", "accentFace", "case", "tracking", "scale"], `${where} typography`);
  if (!isLookFontKey(t.display)) fail("typography.display");
  if (!isLookFontKey(t.accentFace)) fail("typography.accentFace");
  if (!isOneOf(TYPE_CASES, t.case)) fail("typography.case");
  if (t.tracking !== null && (typeof t.tracking !== "number" || t.tracking < -0.05 || t.tracking > 0.2)) fail("typography.tracking");
  if (typeof t.scale !== "number" || t.scale < 0.6 || t.scale > 1.4) fail("typography.scale");

  const p = exactKeys(r.palette, PALETTE_KEYS, `${where} palette`);
  for (const key of PALETTE_KEYS) if (typeof p[key] !== "string" || !HEX.test(p[key] as string)) fail(`palette.${key}`);

  const s = exactKeys(r.surface, ["texture"], `${where} surface`);
  if (!isOneOf(TEXTURE_IDS, s.texture)) fail("surface.texture");
  const o = exactKeys(r.ornaments, ["keepsake", "signage"], `${where} ornaments`);
  if (!isOneOf(ORNAMENT_IDS, o.keepsake)) fail("ornaments.keepsake");
  if (!isOneOf(ORNAMENT_IDS, o.signage)) fail("ornaments.signage");
  if (!isOneOf(THEME_IMAGE_TREATMENTS, r.themeImage)) fail("themeImage");
  if (!isOneOf(ACCENT_USES, r.accentUse)) fail("accentUse");
  if (r.suggestedAccent !== null && !isAccentKey(r.suggestedAccent)) fail("suggestedAccent");

  return structuredClone(r) as unknown as LookDefinition;
}
