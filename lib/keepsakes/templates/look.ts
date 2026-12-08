import type { CSSProperties } from "react";
import { LOOK_FONTS, type LookFontKey } from "@/lib/looks/fonts";
import { keepsakeOrnament, keepsakeTexture, type OrnamentTone } from "@/lib/looks/ornaments";
import type { LookDefinition } from "@/lib/looks/schema";
import type { AccentRoles } from "@/lib/theme/accents";
import { headingFont, type KeepsakeTarget } from "./target";

/**
 * How a template reads the event's look (decision D31). The compositions don't change; these
 * helpers swap the display face, case, tracking and size scale, and supply the look's texture and
 * edge ornament layers. For FiveFrames Original every helper returns exactly what the templates
 * wrote before looks existed (lib/looks/original-parity.test.tsx holds that, criterion 101).
 */

/** A registry font as `font-family`, per target (Satori matches the bundled family by name). */
export function lookFamily(key: LookFontKey, target: KeepsakeTarget): string {
  if (key === "fraunces-600") return headingFont(target);
  const font = LOOK_FONTS[key];
  return target === "export" ? font.family : `var(${font.cssVariable}), "${font.family}", ${font.fallback}`;
}

/**
 * The event name's type: the look's face, weight, scaled size, line height and tracking. Keys are
 * emitted in the original order (family, weight, size, line height, spacing) so Original's markup
 * is unchanged.
 */
export function nameType(
  look: LookDefinition,
  target: KeepsakeTarget,
  base: { fontSize: number; lineHeight: number; letterSpacing?: string },
): CSSProperties {
  const { display, tracking, scale } = look.typography;
  const style: CSSProperties = {
    fontFamily: lookFamily(display, target),
    fontWeight: LOOK_FONTS[display].weight,
    fontSize: scale === 1 ? base.fontSize : Math.round(base.fontSize * scale),
    lineHeight: LOOK_FONTS[display].script ? Math.max(base.lineHeight, 1.18) : base.lineHeight,
  };
  if (tracking !== null) style.letterSpacing = `${tracking}em`;
  else if (base.letterSpacing !== undefined) style.letterSpacing = base.letterSpacing;
  return style;
}

/** Journal's pull-quote and numerals: the look's accent face (a script look sets a legible one). */
export function accentFaceType(look: LookDefinition, target: KeepsakeTarget): CSSProperties {
  const key = look.typography.accentFace;
  return { fontFamily: lookFamily(key, target), fontWeight: LOOK_FONTS[key].weight };
}

/** The name as the look sets it. Capitals are applied here, not by CSS, so every target agrees. */
export function displayName(look: LookDefinition, name: string): string {
  return look.typography.case === "upper" ? name.toLocaleUpperCase("en") : name;
}

/** The paper texture and edge ornament layers for one canvas. Absent pieces are null. */
export function lookLayers(
  look: LookDefinition,
  accent: AccentRoles,
  canvas: { width: number; height: number },
  tone: OrnamentTone,
  seed: string,
): { texture: string | null; ornament: string | null } {
  return {
    texture: tone === "fill" ? null : keepsakeTexture(look, canvas),
    ornament: keepsakeOrnament(look, accent, canvas, tone, seed),
  };
}
