/**
 * The display faces a look may name (decision D31: "named fonts from bundled registries"). Each
 * is a bundled, OFL-licensed TTF in `lib/media/fonts/` (credits: docs/asset-credits.md), used three
 * ways from this one table:
 *
 * - the keepsake export hands Satori the file under `family` (lib/keepsakes/render.tsx);
 * - the DOM preview loads the same file through `next/font/local` as `cssVariable`
 *   (components/ff/keepsakes/fonts.ts);
 * - signage outlines the same file (lib/media/signage-fonts.ts, by `signage` id).
 *
 * Client-safe: names and numbers only, no file reads. A look names a key, never a family string,
 * so nothing outside this table can reach a `font-family`.
 */

export type LookFontKey =
  | "fraunces-600"
  | "cormorant-600"
  | "playfair-700"
  | "great-vibes-400"
  | "dm-serif-400"
  | "fredoka-600"
  | "space-grotesk-700"
  | "space-mono-700";

/** The outlined-text ids signage uses for these faces (lib/media/signage-fonts.ts). */
export type LookSignageFontId =
  | "display600"
  | "cormorant600"
  | "playfair700"
  | "greatVibes400"
  | "dmSerif400"
  | "fredoka600"
  | "spaceGrotesk700"
  | "spaceMono700";

export type LookFont = {
  /** The family name Satori matches (and the preview's second choice). */
  family: string;
  file: string;
  weight: 400 | 600 | 700;
  /** The preview's `next/font/local` variable. */
  cssVariable: string;
  fallback: string;
  signage: LookSignageFontId;
  /** Script faces are set as typed, never in capitals, and never carry a message. */
  script?: true;
};

export const LOOK_FONTS: Record<LookFontKey, LookFont> = {
  "fraunces-600": {
    family: "Fraunces",
    file: "fraunces-600.ttf",
    weight: 600,
    cssVariable: "--ff-keepsake-heading",
    fallback: "Georgia, serif",
    signage: "display600",
  },
  "cormorant-600": {
    family: "Cormorant Garamond",
    file: "cormorant-garamond-600.ttf",
    weight: 600,
    cssVariable: "--ff-look-cormorant",
    fallback: "Georgia, serif",
    signage: "cormorant600",
  },
  "playfair-700": {
    family: "Playfair Display",
    file: "playfair-display-700.ttf",
    weight: 700,
    cssVariable: "--ff-look-playfair",
    fallback: "Georgia, serif",
    signage: "playfair700",
  },
  "great-vibes-400": {
    family: "Great Vibes",
    file: "great-vibes-400.ttf",
    weight: 400,
    cssVariable: "--ff-look-great-vibes",
    fallback: "cursive",
    signage: "greatVibes400",
    script: true,
  },
  "dm-serif-400": {
    family: "DM Serif Display",
    file: "dm-serif-display-400.ttf",
    weight: 400,
    cssVariable: "--ff-look-dm-serif",
    fallback: "Georgia, serif",
    signage: "dmSerif400",
  },
  "fredoka-600": {
    family: "Fredoka",
    file: "fredoka-600.ttf",
    weight: 600,
    cssVariable: "--ff-look-fredoka",
    fallback: "system-ui, sans-serif",
    signage: "fredoka600",
  },
  "space-grotesk-700": {
    family: "Space Grotesk",
    file: "space-grotesk-700.ttf",
    weight: 700,
    cssVariable: "--ff-look-space-grotesk",
    fallback: "system-ui, sans-serif",
    signage: "spaceGrotesk700",
  },
  "space-mono-700": {
    family: "Space Mono",
    file: "space-mono-700.ttf",
    weight: 700,
    cssVariable: "--ff-look-space-mono",
    fallback: "ui-monospace, monospace",
    signage: "spaceMono700",
  },
};

export const LOOK_FONT_KEYS = Object.keys(LOOK_FONTS) as LookFontKey[];

export function isLookFontKey(value: unknown): value is LookFontKey {
  return typeof value === "string" && Object.hasOwn(LOOK_FONTS, value);
}
