import type { CropFocus } from "../crop";
import type { Box, FiveSlots } from "../geometry";
import type { KeepsakeStyleMeta } from "../styles";

/**
 * One occasion's own keepsake designs (decision D33): four Single-photo and four Full Set styles
 * beside Print and Signature, with their geometry. Pure data, client-safe. The JSX lives in the
 * occasion's `*-templates.tsx`. Ids are occasion-scoped (`wedding.arch`), so an id names its
 * occasion and its family.
 */
export type OccasionStyles = {
  single: readonly KeepsakeStyleMeta[];
  fullSet: readonly KeepsakeStyleMeta[];
};

export type WindowBoxes = { portrait: Box; landscape: Box };

export type OccasionGeometry = {
  windows: Record<string, WindowBoxes>;
  slots: Record<string, FiveSlots>;
  themeBoxes: Record<string, Box & { focus: CropFocus }>;
};

export const s = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
export const box = (width: number, height: number) => ({ width, height });
