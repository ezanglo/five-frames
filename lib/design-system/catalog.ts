import {
  ALL_FULL_SET_STYLES,
  ALL_SINGLE_STYLES,
  OCCASION_STYLES,
  type FullSetStyleId,
  type KeepsakeStyleMeta,
  type SingleStyleId,
} from "@/lib/keepsakes/styles";
import { signDesignOptions, type SignDesignKey } from "@/lib/media/signage-occasions";
import { LOOK_FONTS, LOOK_FONT_KEYS } from "@/lib/looks/fonts";
import { DEFAULT_OCCASION, isOccasionKey, OCCASIONS, type OccasionKey } from "@/lib/looks/occasions";
import { LOOK_DEFINITIONS, lookById } from "@/lib/looks/registry";
import type { LookDefinition } from "@/lib/looks/schema";
import { SIGNAGE_FORMAT_SPECS, isSignageFormat, type SignageFormat } from "@/lib/media/signage-formats";
import { ACCENTS, isAccentKey, type AccentKey } from "@/lib/theme/accents";

/**
 * What the design system page shows, taken straight from the registries (design-direction.md →
 * "Design system page"). The page iterates these lists and nothing else, so a new look, style,
 * format or accent appears on it without an edit, and `catalog.test.ts` proves none is missing.
 * Client-safe: no file reads.
 */

export const DESIGN_DIRECTION_DOC = "docs/design-direction.md";

export const DESIGN_SECTIONS = [
  { id: "tokens", title: "Color tokens", doc: "Where the system lives in code" },
  { id: "scale", title: "Type, spacing, radius, elevation", doc: "Implementation principles" },
  { id: "components", title: "Components", doc: "Where the system lives in code" },
  { id: "brand", title: "Brand", doc: "Brand identity (2026-09-30)" },
  { id: "accents", title: "Accent colors", doc: "Event Theme & Keepsakes (approved 2026-09-30)" },
  { id: "looks", title: "Looks", doc: "Launch looks: design pass" },
  { id: "keepsakes", title: "Keepsakes", doc: "Event Theme & Keepsakes (approved 2026-09-30)" },
  { id: "signage", title: "Signage", doc: "Event Theme & Keepsakes (approved 2026-09-30)" },
  { id: "fonts", title: "Fonts", doc: "Launch looks: design pass" },
] as const;

export type DesignSectionId = (typeof DESIGN_SECTIONS)[number]["id"];

/** Every keepsake style of every occasion (D33), each once; Print and Signature are shared. */
export const KEEPSAKE_STYLES = [
  ...(ALL_SINGLE_STYLES as readonly KeepsakeStyleMeta[]).map((s) => ({
    family: "single" as const,
    id: s.id as SingleStyleId,
    label: s.label,
    line: s.line,
    collection: s.collection ?? null,
  })),
  ...(ALL_FULL_SET_STYLES as readonly KeepsakeStyleMeta[]).map((s) => ({
    family: "fullSet" as const,
    id: s.id as FullSetStyleId,
    label: s.label,
    line: s.line,
    collection: s.collection ?? null,
  })),
];

export type KeepsakeStyleEntry = (typeof KEEPSAKE_STYLES)[number];

/** One occasion's ten (its five Single-photo, then its five Full Set), as the page lists them. */
export function occasionStyleEntries(occasion: OccasionKey): KeepsakeStyleEntry[] {
  const { single, fullSet } = OCCASION_STYLES[occasion];
  return [...single, ...fullSet].map((m) => KEEPSAKE_STYLES.find((s) => s.family === m.family && s.id === m.id)!);
}

/**
 * One occasion's styles in groups, as the guest picker shows them (D34): the anchors (Print and
 * Signature) first, then each collection. An occasion without collections is one group.
 */
export function occasionStyleGroups(occasion: OccasionKey): { key: string; label: string | null; styles: KeepsakeStyleEntry[] }[] {
  const groups: { key: string; label: string | null; styles: KeepsakeStyleEntry[] }[] = [];
  const entries = occasionStyleEntries(occasion);
  const ordered = [...entries.filter((s) => !s.collection), ...entries.filter((s) => s.collection)];
  for (const s of ordered) {
    const key = s.collection?.key ?? "";
    const group = groups.find((g) => g.key === key);
    if (group) group.styles.push(s);
    else groups.push({ key, label: s.collection?.label ?? null, styles: [s] });
  }
  return groups;
}

/** The page's view state, read from the URL. Unknown values fall back, never throw. */
export type DesignView = {
  /** The occasion whose designs are shown (D33): its styles and its sign form. */
  occasion: OccasionKey;
  look: LookDefinition;
  /** null = the look's suggested accent (or violet). */
  accent: AccentKey | null;
  /** "one" = every style/format of one look; "all" = one style/format across every look. */
  mode: "one" | "all";
  style: KeepsakeStyleEntry;
  format: SignageFormat;
  /** The occasion's sign design (D34), or null = its default. Only where it has several. */
  signDesign: SignDesignKey | null;
  image: boolean;
  guides: boolean;
};

function signDesignIn(occasion: OccasionKey, value: string | null | undefined): SignDesignKey | null {
  return signDesignOptions(occasion).find((o) => o.key === value)?.key ?? null;
}

export function readDesignView(params: Record<string, string | string[] | undefined>): DesignView {
  const one = (key: string) => {
    const value = params[key];
    return typeof value === "string" ? value : undefined;
  };
  const lookId = one("look");
  const accent = one("accent");
  const occasionParam = one("occasion");
  const occasion = isOccasionKey(occasionParam) ? occasionParam : DEFAULT_OCCASION;
  const styles = occasionStyleEntries(occasion);
  const style = styles.find((s) => `${s.family}:${s.id}` === one("style")) ?? styles[0];
  const format = one("format");
  return {
    occasion,
    look: lookById(lookId ?? ""),
    accent: isAccentKey(accent) ? accent : null,
    mode: one("mode") === "all" ? "all" : "one",
    style,
    format: isSignageFormat(format) ? format : "table-card",
    signDesign: signDesignIn(occasion, one("design")),
    image: one("image") !== "0",
    guides: one("guides") === "1",
  };
}

export function viewHref(view: DesignView, change: Partial<DesignView>, hash: string): string {
  const next = { ...view, ...change };
  const query = new URLSearchParams({ occasion: next.occasion, look: next.look.id });
  // A style belongs to one occasion; switching occasion falls back to its first.
  if (!occasionStyleEntries(next.occasion).some((s) => s.family === next.style.family && s.id === next.style.id)) {
    next.style = occasionStyleEntries(next.occasion)[0];
  }
  if (next.accent) query.set("accent", next.accent);
  if (next.mode === "all") query.set("mode", "all");
  query.set("style", `${next.style.family}:${next.style.id}`);
  query.set("format", next.format);
  // A sign design belongs to one occasion; another occasion drops it.
  const design = signDesignIn(next.occasion, next.signDesign);
  if (design) query.set("design", design);
  if (!next.image) query.set("image", "0");
  if (next.guides) query.set("guides", "1");
  return `?${query}#${hash}`;
}

export function accentForLook(look: LookDefinition, accent: AccentKey | null): AccentKey {
  return accent ?? look.suggestedAccent ?? "violet";
}

/** The bundled licence for a font family (`lib/media/fonts/OFL-<Family>.txt`, asset-credits.md). */
export function licenceFile(family: string): string {
  return `OFL-${family.replace(/\s+/g, "")}.txt`;
}

/** Everything the page enumerates, for the completeness test. */
export function designCatalog() {
  return {
    looks: LOOK_DEFINITIONS,
    occasions: OCCASIONS,
    keepsakeStyles: KEEPSAKE_STYLES,
    signageFormats: SIGNAGE_FORMAT_SPECS,
    accents: ACCENTS,
    fonts: LOOK_FONT_KEYS.map((key) => ({ key, ...LOOK_FONTS[key], licence: licenceFile(LOOK_FONTS[key].family) })),
  };
}

/** Sample photos for the keepsake previews: the marketing set, never guest media. */
export const DESIGN_SAMPLE_PHOTOS = [
  { src: "/marketing/photos/guest-toast-string-lights-960.webp", width: 960, height: 640 },
  { src: "/marketing/photos/guest-dancing-couple-960.webp", width: 960, height: 1440 },
  { src: "/marketing/photos/occasion-wedding-dancing-960.webp", width: 960, height: 638 },
  { src: "/marketing/photos/occasion-family-gathering-960.webp", width: 960, height: 1280 },
  { src: "/marketing/photos/guest-birthday-candles-960.webp", width: 960, height: 1450 },
] as const;

export const DESIGN_THEME_IMAGE = "/marketing/photos/theme-lights-in-trees-960.webp";
/** The same image, as the signage route reads it from disk. */
export const DESIGN_THEME_IMAGE_FILE = "public/marketing/photos/theme-lights-in-trees-960.webp";

export const DESIGN_SAMPLE_EVENT = {
  name: "Ana & Marco",
  eventDate: "2026-12-12",
  hashtag: "AnaAndMarco",
  message: "Best. Cake. Ever.",
} as const;
