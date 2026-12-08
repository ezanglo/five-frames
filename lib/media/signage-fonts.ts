import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import opentype from "opentype.js";
import { LOOK_FONTS, type LookSignageFontId } from "@/lib/looks/fonts";
import { escapeXml } from "./svg";

/**
 * Signage text, drawn as outlines from the bundled brand TTFs (the same files the keepsakes use,
 * `lib/media/fonts/`). Outlining is what makes signage identical everywhere: the host's preview
 * `<img>`, a browser print, a print shop's software and a TV all get the same letters, and
 * measuring the same outlines is what the long-name step-down and wrapping rules run on
 * (`signage-layout.ts`). The FiveFrames lockup is outlined for the same reason (lib/brand/logo.ts).
 *
 * A character the brand fonts don't cover (an emoji, CJK) is written as a `<text>` run in a
 * system font stack instead, escaped like every other interpolated string, so no name renders as
 * empty boxes.
 */

/** The brand faces, plus each look's display face (lib/looks/fonts.ts, decision D31). */
export type SignageFontId = LookSignageFontId | "body500" | "body600" | "body700" | "body800";

const LOOK_FACES = Object.values(LOOK_FONTS);


export type TextStyle = {
  font: SignageFontId;
  size: number;
  /** Extra space between characters, in canvas units (SVG/CSS `letter-spacing`). */
  letterSpacing?: number;
};

/** Width and ink extents; `top` is negative (above the baseline), `bottom` below it. */
export type TextMetrics = { width: number; top: number; bottom: number };

export type TextMeasurer = (text: string, style: TextStyle) => TextMetrics;

const FONT_DIR = join(process.cwd(), "lib/media/fonts");
const FILES: Record<SignageFontId, string> = {
  ...(Object.fromEntries(LOOK_FACES.map((f) => [f.signage, f.file])) as Record<LookSignageFontId, string>),
  body500: "plus-jakarta-sans-500.ttf",
  body600: "plus-jakarta-sans-600.ttf",
  body700: "plus-jakarta-sans-700.ttf",
  body800: "plus-jakarta-sans-800.ttf",
};

const FALLBACK_FAMILY: Record<SignageFontId, string> = {
  ...(Object.fromEntries(LOOK_FACES.map((f) => [f.signage, f.fallback.replaceAll('"', "'")])) as Record<LookSignageFontId, string>),
  display600: "Georgia, 'Times New Roman', serif",
  body500: "'Segoe UI', Helvetica, Arial, sans-serif",
  body600: "'Segoe UI', Helvetica, Arial, sans-serif",
  body700: "'Segoe UI', Helvetica, Arial, sans-serif",
  body800: "'Segoe UI', Helvetica, Arial, sans-serif",
};

const WEIGHT: Record<SignageFontId, number> = {
  ...(Object.fromEntries(LOOK_FACES.map((f) => [f.signage, f.weight])) as Record<LookSignageFontId, number>),
  body500: 500,
  body600: 600,
  body700: 700,
  body800: 800,
};

const loaded = new Map<SignageFontId, opentype.Font>();

/** Parsed on first use: a sign in one look never parses another look's face. */
function font(id: SignageFontId): opentype.Font {
  let parsed = loaded.get(id);
  if (!parsed) {
    const bytes = readFileSync(join(FONT_DIR, FILES[id]));
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    parsed = opentype.parse(buffer as ArrayBuffer);
    loaded.set(id, parsed);
  }
  return parsed;
}


type Piece =
  | { kind: "glyph"; glyph: opentype.Glyph; x: number }
  | { kind: "fallback"; text: string; x: number; width: number };

const ZERO_WIDTH = /[‍︎️⃣]|[\u{1f3fb}-\u{1f3ff}]/u;

/** Characters the brand fonts don't have: a rough advance, so wrapping still behaves. */
function fallbackAdvance(char: string, size: number): number {
  if (ZERO_WIDTH.test(char)) return 0;
  return (char.codePointAt(0) ?? 0) >= 0x1100 ? size : size * 0.6;
}

function shape(text: string, style: TextStyle): { pieces: Piece[]; width: number } {
  const f = font(style.font);
  const scale = style.size / f.unitsPerEm;
  const spacing = style.letterSpacing ?? 0;
  const pieces: Piece[] = [];
  let x = 0;
  let previous: opentype.Glyph | null = null;

  for (const char of Array.from(text.normalize("NFC"))) {
    const glyph = f.charToGlyph(char);
    const missing = glyph.index === 0 && !/\s/.test(char);
    if (pieces.length) x += spacing;
    if (missing) {
      const advance = fallbackAdvance(char, style.size);
      const last = pieces[pieces.length - 1];
      if (last?.kind === "fallback") {
        last.text += char;
        last.width += advance;
        x -= spacing;
      } else {
        pieces.push({ kind: "fallback", text: char, x, width: advance });
      }
      x += advance;
      previous = null;
      continue;
    }
    if (previous) x += f.getKerningValue(previous, glyph) * scale;
    pieces.push({ kind: "glyph", glyph, x });
    x += (glyph.advanceWidth ?? 0) * scale;
    previous = glyph;
  }
  return { pieces, width: x };
}

/** Width plus the actual ink extents of the outlines (not the font's nominal line box). */
export const measureText: TextMeasurer = (text, style) => {
  const { pieces, width } = shape(text, style);
  let top = 0;
  let bottom = 0;
  for (const piece of pieces) {
    if (piece.kind === "fallback") {
      top = Math.min(top, -0.92 * style.size);
      bottom = Math.max(bottom, 0.26 * style.size);
      continue;
    }
    const path = piece.glyph.getPath(piece.x, 0, style.size);
    if (!path.commands.length) continue;
    const box = path.getBoundingBox();
    top = Math.min(top, box.y1);
    bottom = Math.max(bottom, box.y2);
  }
  return { width, top, bottom };
};

/**
 * SVG markup for one line of text starting at `x` on `baseline`: one path for the outlined
 * glyphs, plus an escaped `<text>` for any run the brand fonts can't draw.
 */
export function outlineText(
  text: string,
  style: TextStyle,
  x: number,
  baseline: number,
  fill: string,
  opacity?: number,
): string {
  const { pieces } = shape(text, style);
  const data: string[] = [];
  const fallbacks: string[] = [];
  const alpha = opacity === undefined ? "" : ` fill-opacity="${opacity}"`;
  for (const piece of pieces) {
    if (piece.kind === "glyph") {
      const d = relativePathData(piece.glyph.getPath(x + piece.x, baseline, style.size));
      if (d) data.push(d);
    } else {
      fallbacks.push(
        `<text x="${round(x + piece.x)}" y="${round(baseline)}" font-family="${FALLBACK_FAMILY[style.font]}" font-weight="${WEIGHT[style.font]}" font-size="${round(style.size)}" fill="${fill}"${alpha}>${escapeXml(piece.text)}</text>`,
      );
    }
  }
  const path = data.length ? `<path d="${data.join("")}" fill="${fill}"${alpha}/>` : "";
  return path + fallbacks.join("");
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * A glyph outline as relative path data on a 0.1-unit grid. 0.1 unit is at most 0.001 in on any
 * print format, so the letters are unchanged; relative commands make the same glyph the same
 * bytes wherever it sits, which is what keeps a set of table-number cards small enough to zip
 * into one response (architecture §7c). Points are snapped before differencing, so rounding
 * never accumulates along a contour.
 */
function relativePathData(path: opentype.Path): string {
  const snap = (v: number) => Math.round(v * 10);
  const num = (tenths: number) => {
    const text = String(tenths / 10);
    return text.startsWith("0.") ? text.slice(1) : text.startsWith("-0.") ? `-${text.slice(2)}` : text;
  };
  let out = "";
  let cx = 0;
  let cy = 0;
  let start: [number, number] = [0, 0];
  const pair = (x: number, y: number) => {
    const dx = num(snap(x) - cx);
    const dy = num(snap(y) - cy);
    return dy.startsWith("-") ? `${dx}${dy}` : `${dx} ${dy}`;
  };
  const sep = (s: string) => (s.startsWith("-") ? s : ` ${s}`);
  for (const c of path.commands) {
    switch (c.type) {
      case "M": {
        out += `${out ? "m" : "M"}${out ? pair(c.x, c.y) : `${num(snap(c.x))} ${num(snap(c.y))}`}`;
        [cx, cy] = [snap(c.x), snap(c.y)];
        start = [cx, cy];
        break;
      }
      case "L":
        out += `l${pair(c.x, c.y)}`;
        [cx, cy] = [snap(c.x), snap(c.y)];
        break;
      case "Q":
        out += `q${pair(c.x1, c.y1)}${sep(pair(c.x, c.y))}`;
        [cx, cy] = [snap(c.x), snap(c.y)];
        break;
      case "C":
        out += `c${pair(c.x1, c.y1)}${sep(pair(c.x2, c.y2))}${sep(pair(c.x, c.y))}`;
        [cx, cy] = [snap(c.x), snap(c.y)];
        break;
      case "Z":
        out += "z";
        [cx, cy] = start;
        break;
    }
  }
  return out;
}
