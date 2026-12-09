import type { CSSProperties, ReactNode } from "react";
import type { FullSetKeepsakeInput, KeepsakeDate, SingleKeepsakeInput } from "../context";
import { FULL_SET_CANVAS, SINGLE_CANVAS, singlePhotoWindow } from "../geometry";
import type { SingleStyleId } from "../styles";
import { Lockup, ON_LIGHT, oneColour } from "../templates/brand";
import { lookFamily } from "../templates/look";
import { Img, photoRadius, WHITE } from "../templates/parts";
import { bodyFont, clamp, ellipsis, type KeepsakeTarget } from "../templates/target";
import { At, Decor, svgUri } from "./kit";
import { METAL, metalCss, r1, type Metal } from "./ornament-math";

export { METAL, metalCss, metalDefs, r1, rng, type Metal } from "./ornament-math";
import { dateInWords } from "./wedding-kit";
import { LOOK_FONTS, type LookFontKey } from "@/lib/looks/fonts";
import { lockupWidth } from "@/lib/brand/logo";

/**
 * The shared kit of the Birthday, Christmas and Corporate collections (D34, D35). A collection is
 * a complete design: it owns its palette, faces and ornament, so these canvases draw no look
 * layers. Every colour is a constant in the collection's own file, and every text colour pair
 * is listed in its `GROUNDS` for `collection-contrast.test.ts`. Host text (name, hashtag,
 * message) only ever reaches a text node, never markup: SVG ornaments carry no text.
 *
 * Satori rules hold (CLAUDE.md): pixel-sized absolute boxes, clamp/ellipsis from the target
 * helpers, no blurred shadows (layered flat ones instead), decoration as SVG data URIs.
 */

export type CollectionInput = SingleKeepsakeInput | FullSetKeepsakeInput;
export type Face = LookFontKey | "body";

export const W = SINGLE_CANVAS.width;
export const H = SINGLE_CANVAS.height;
export const FW = FULL_SET_CANVAS.width;
export const FH = FULL_SET_CANVAS.height;


// ------------------------------------------------------------------------------------ type

export function family(face: Face, target: KeepsakeTarget): string {
  return face === "body" ? bodyFont(target) : lookFamily(face, target);
}

/** A CSS gradient painted through the glyphs (foil). Ornament on top of a readable base colour. */
export function gradText(css: string, target: KeepsakeTarget): CSSProperties {
  const style: CSSProperties = { backgroundImage: css, backgroundClip: "text", color: "transparent" };
  if (target === "preview") (style as Record<string, string>).WebkitBackgroundClip = "text";
  return style;
}

/**
 * A size that fits `text` on one line of `width`: faces average `perChar` em a character, so a
 * long name steps down (to `min` of the size) before anything is cut.
 */
export function fitSize(text: string, size: number, width: number, perChar = 0.5, min = 0.42): number {
  const chars = Math.max(1, Array.from(text).length);
  return Math.max(Math.round(size * min), Math.min(size, Math.floor(width / (chars * perChar))));
}

/**
 * One text run. User text is always held to `lines` (an ellipsis past them). Fixed copy uses the
 * same component, so every face, size and colour of a collection reads from one place.
 */
export function Tx({
  t,
  face,
  size,
  color,
  grad,
  ls,
  weight,
  align = "center",
  lines = 1,
  lh = 1.15,
  w,
  style,
  children,
}: {
  t: KeepsakeTarget;
  face: Face;
  size: number;
  color: string;
  /** A CSS gradient through the glyphs; `color` is still set for the preview's fallback. */
  grad?: string;
  ls?: number;
  weight?: number;
  align?: "center" | "left" | "right";
  lines?: number;
  lh?: number;
  /** Max width in px (defaults to the parent's). */
  w?: number;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const fontWeight = weight ?? (face === "body" ? 600 : LOOK_FONTS[face].weight);
  return (
    <div
      style={{
        ...(lines === 1 ? ellipsis() : clamp(t, lines)),
        maxWidth: w ?? "100%",
        fontFamily: family(face, t),
        fontWeight,
        fontSize: size,
        lineHeight: lh,
        color,
        textAlign: align,
        ...(ls !== undefined ? { letterSpacing: ls } : {}),
        ...(grad ? gradText(grad, t) : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** A centred (or aligned) column at pixel position. */
export function Stack({ x, y, w, h, gap = 0, align = "center", justify = "flex-start", children }: { x: number; y: number; w: number; h?: number; gap?: number; align?: CSSProperties["alignItems"]; justify?: CSSProperties["justifyContent"]; children: ReactNode }) {
  return (
    <At x={x} y={y} w={w} h={h} style={{ flexDirection: "column", alignItems: align, justifyContent: justify, gap }}>
      {children}
    </At>
  );
}

/** A row at pixel position. */
export function Row({ x, y, w, h, gap = 0, align = "center", justify = "space-between", children }: { x: number; y: number; w: number; h?: number; gap?: number; align?: CSSProperties["alignItems"]; justify?: CSSProperties["justifyContent"]; children: ReactNode }) {
  return (
    <At x={x} y={y} w={w} h={h} style={{ flexDirection: "row", alignItems: align, justifyContent: justify, gap }}>
      {children}
    </At>
  );
}

// ------------------------------------------------------------------------------------ canvas

/** The collection's canvas: its own ground, an optional full-canvas SVG layer, no look layers. */
export function Canvas({ input, target, bg, svg, defs, children }: { input: CollectionInput; target: KeepsakeTarget; bg: string; svg?: string; defs?: string; children?: ReactNode }) {
  const c = "photo" in input ? SINGLE_CANVAS : FULL_SET_CANVAS;
  return (
    <div style={{ display: "flex", position: "relative", width: c.width, height: c.height, overflow: "hidden", background: bg, fontFamily: bodyFont(target), color: "#000000" }}>
      {svg ? <S x={0} y={0} w={c.width} h={c.height} svg={svg} defs={defs} /> : null}
      {children}
    </div>
  );
}

/** An SVG decoration (with its own defs) placed at pixel size. */
export function S({ x, y, w, h, svg, defs = "", style }: { x: number; y: number; w: number; h: number; svg: string; defs?: string; style?: CSSProperties }) {
  return <Decor x={x} y={y} w={w} h={h} svg={`${defs ? `<defs>${defs}</defs>` : ""}${svg}`} style={style} />;
}

export { svgUri };

/** A photo (a single window, or a Full Set slot already cropped to its box) with soft corners. */
export function Pic({ src, x, y, w, h, radius, style }: { src: string; x: number; y: number; w: number; h: number; radius?: number; style?: CSSProperties }) {
  return <Img src={src} width={w} height={h} style={{ position: "absolute", left: x, top: y, borderRadius: radius ?? photoRadius(w, h), ...style }} />;
}

/** A layered flat shadow under a box (no blur filter). */
export function Shade({ x, y, w, h, rx = 0, color = "#000000", spread = 16, dy = 10, alpha = 0.26, circle = false }: { x: number; y: number; w: number; h: number; rx?: number; color?: string; spread?: number; dy?: number; alpha?: number; circle?: boolean }) {
  const pad = Math.ceil(spread + Math.abs(dy));
  const steps = 6;
  let body = "";
  for (let i = 0; i < steps; i++) {
    const e = spread * (1 - i / steps);
    const op = Math.round((alpha / steps) * 1.6 * 1000) / 1000;
    body += circle
      ? `<ellipse cx="${r1(pad + w / 2)}" cy="${r1(pad + dy + h / 2)}" rx="${r1(w / 2 + e)}" ry="${r1(h / 2 + e)}" fill="${color}" fill-opacity="${op}"/>`
      : `<rect x="${r1(pad - e)}" y="${r1(pad + dy - e)}" width="${r1(w + 2 * e)}" height="${r1(h + 2 * e)}" rx="${r1(rx + e)}" fill="${color}" fill-opacity="${op}"/>`;
  }
  return <Decor x={x - pad} y={y - pad} w={w + 2 * pad} h={h + 2 * pad} svg={body} />;
}

/** The lockup at a pixel position: brand colours on light, or one colour. */
export function Lock({ x, y, height = 22, tone = "light" }: { x: number; y: number; height?: number; tone?: "light" | "dark" | string }) {
  const colors = tone === "light" ? ON_LIGHT : oneColour(tone === "dark" ? WHITE : tone);
  return <Lockup height={height} colors={colors} style={{ position: "absolute", left: x, top: y }} />;
}

export const lockW = (h: number) => Math.round(lockupWidth(h) * 10) / 10;

// ------------------------------------------------------------------------------------ photos

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * The single photo's window inside a design box: the photo's own ratio (product.md: substantially
 * whole), as large as the style's window box allows, centred on the box.
 */
export function windowIn(input: SingleKeepsakeInput, cx: number, cy: number): Rect {
  const win = singlePhotoWindow(input.style as SingleStyleId, input.photo.width, input.photo.height);
  return { x: Math.round(cx - win.width / 2), y: Math.round(cy - win.height / 2), w: win.width, h: win.height };
}

/** A Full Set slot as a Rect. */
export const R = (s: { x: number; y: number; width: number; height: number }): Rect => ({ x: s.x, y: s.y, w: s.width, h: s.height });

// ------------------------------------------------------------------------------------ dates

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(date: KeepsakeDate | null) {
  const m = date && /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(date.stamp);
  return m && date ? { dd: m[1], mm: m[2], yyyy: m[3], weekday: date.weekday, day: date.day, monthYear: date.monthYear } : null;
}

/** "SATURDAY · 14 MARCH 2027" */
export function dateLong(date: KeepsakeDate | null): string | null {
  const p = parts(date);
  return p ? `${p.weekday} · ${p.day} ${p.monthYear}`.toLocaleUpperCase("en") : null;
}

/** "SAT 14 MAR 2027" */
export function dateShort(date: KeepsakeDate | null): string | null {
  const p = parts(date);
  return p ? `${p.weekday.slice(0, 3)} ${p.day} ${MON[Number(p.mm) - 1]} ${p.yyyy}`.toLocaleUpperCase("en") : null;
}

/** "14 . 03 . 2027" */
export function dateDots(date: KeepsakeDate | null): string | null {
  const p = parts(date);
  return p ? `${p.dd} . ${p.mm} . ${p.yyyy}` : null;
}

/** "11.12.2026" */
export function dateStamp(date: KeepsakeDate | null): string | null {
  const p = parts(date);
  return p ? `${p.dd}.${p.mm}.${p.yyyy}` : null;
}

/** "{ dow: FRI, dd: 11, mm: 12, yyyy: 2026 }" */
export function dateBits(date: KeepsakeDate | null) {
  const p = parts(date);
  return p ? { dow: p.weekday.slice(0, 3).toLocaleUpperCase("en"), dd: p.dd, mm: p.mm, yyyy: p.yyyy, yy: p.yyyy.slice(2) } : null;
}

/** "fourteenth of March, two thousand twenty-seven" */
export function dateWords(date: KeepsakeDate | null): string | null {
  const w = dateInWords(date);
  return w ? `${w.day.replace(/^the /, "")}, ${w.year}` : null;
}

/** The meta line: present parts joined with a centred dot, or null when there are none. */
export function joinMeta(...bits: (string | null | undefined | false)[]): string | null {
  const present = bits.filter((b): b is string => !!b);
  return present.length ? present.join("  ·  ") : null;
}

export const tag = (input: CollectionInput) => (input.event.hashtag ? `#${input.event.hashtag}` : null);
export const TAG = (input: CollectionInput) => (input.event.hashtag ? `#${input.event.hashtag}`.toLocaleUpperCase("en") : null);
export const quote = (m: string) => `“${m}”`;

// ------------------------------------------------------------------------------------ metal


/**
 * Foil numerals and letters (a balloon, a foil plate): the face drawn twice, a dark offset copy
 * for depth and the metallic face on top. Two layers rather than a text-shadow, because a shadow
 * paints over a gradient clipped to the glyphs in browsers.
 */
export function Foil({ t, face, size, kind = "gold", depth, x, y, w, h, align = "center", ls, children }: { t: KeepsakeTarget; face: Face; size: number; kind?: Metal; depth?: number; x: number; y: number; w: number; h: number; align?: "center" | "left" | "right"; ls?: number; children: string }) {
  const d = depth ?? Math.max(2, Math.round(size * 0.035));
  const justify = align === "center" ? "center" : align === "left" ? "flex-start" : "flex-end";
  const base: CSSProperties = { display: "flex", fontFamily: family(face, t), fontWeight: face === "body" ? 800 : LOOK_FONTS[face].weight, fontSize: size, lineHeight: 1, whiteSpace: "nowrap", ...(ls !== undefined ? { letterSpacing: ls } : {}) };
  return (
    <>
      <At x={x + d * 0.6} y={y + d} w={w} h={h} style={{ justifyContent: justify, alignItems: "center", overflow: "hidden" }}>
        <div style={{ ...base, color: METAL[kind][0] }}>{children}</div>
      </At>
      <At x={x} y={y} w={w} h={h} style={{ justifyContent: justify, alignItems: "center", overflow: "hidden" }}>
        <div style={{ ...base, color: METAL[kind][3], ...gradText(metalCss(kind, 135), t) }}>{children}</div>
      </At>
    </>
  );
}

export { At, Img, photoRadius, WHITE };
