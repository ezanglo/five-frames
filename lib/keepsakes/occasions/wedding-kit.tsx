import type { CSSProperties, ReactNode } from "react";
import type { FullSetKeepsakeInput, KeepsakeDate, SingleKeepsakeInput } from "../context";
import { lookFamily } from "../templates/look";
import { bodyFont, clamp, ellipsis, type KeepsakeTarget } from "../templates/target";
import { At, Decor, Img, svgUri, type Ground } from "./kit";

/**
 * The Wedding collections' shared kit (D34; design-direction.md → "Wedding collections"). The
 * collections own their objects (deckled cards, envelopes, wax seals, florals, album pages) and
 * their two faces (Pinyon Script for names and monograms, Playfair Display Italic for ampersands,
 * written-out dates and messages). The look still dresses them: every paper, ink and gold comes
 * from the look's palette (`paper`, `ink`, `muted`, `deep`, `detail`), and every seal, ribbon,
 * liner and bloom from the event's accent roles. Text colours come from a `Ground` (kit.tsx), so
 * `occasion-contrast.test.ts` covers them; gold glyphs (the hero ampersand, rules) are ornament
 * and never the only carrier of a word.
 *
 * Nothing here takes host text into SVG: drawings are built from registry colours and numbers
 * only, and every name, date and message is a text node (monograms included).
 */

export type WeddingInput = SingleKeepsakeInput | FullSetKeepsakeInput;

// ---------------------------------------------------------------------------------- colour

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "").slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

/** `a` mixed toward `b` by `t` (0 = a, 1 = b), as `#RRGGBB`. Registry colours only. */
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** The collection's finish for one event: paper, gold, wax and liner from the look and accent. */
export function finishOf(input: WeddingInput) {
  const p = input.theme.look.palette;
  const a = input.theme.accent;
  const gold = p.detail;
  return {
    paper: p.paper,
    ink: p.ink,
    muted: p.muted,
    /** The table the stationery lies on: the paper, greyed toward the ink. */
    linen: mix(p.paper, p.ink, 0.1),
    blush: mix(a.tint, p.paper, 0.25),
    deep: mix(p.deep, a.base, 0.22),
    edge: mix(p.paper, p.ink, 0.24),
    gold,
    goldStops: [mix(gold, "#000000", 0.28), mix(gold, "#FFFFFF", 0.3), mix(gold, "#FFFFFF", 0.58), gold, mix(gold, "#000000", 0.18), mix(gold, "#FFFFFF", 0.28)],
    seal: a.base,
    sealDark: mix(a.base, "#000000", 0.38),
    sealLight: mix(a.base, "#FFFFFF", 0.22),
    sealGlint: mix(a.base, "#FFFFFF", 0.55),
    liner: mix(a.base, p.paper, 0.35),
    linerMotif: mix(a.base, "#FFFFFF", 0.62),
    linerAccent: mix(gold, "#FFFFFF", 0.45),
  };
}

export type Finish = ReturnType<typeof finishOf>;

export function goldDefs(fin: Finish, id = "gold"): string {
  const s = fin.goldStops;
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s[0]}"/><stop offset=".3" stop-color="${s[1]}"/><stop offset=".45" stop-color="${s[2]}"/><stop offset=".6" stop-color="${s[3]}"/><stop offset=".85" stop-color="${s[4]}"/><stop offset="1" stop-color="${s[5]}"/></linearGradient>`;
}

/** Gold foil on glyphs (the hero ampersand): a gradient clipped to the text. Ornament only. */
export function goldText(fin: Finish, target: KeepsakeTarget): CSSProperties {
  const s = fin.goldStops;
  const style: CSSProperties = {
    backgroundImage: `linear-gradient(120deg, ${s[0]} 0%, ${s[1]} 28%, ${s[2]} 42%, ${s[3]} 58%, ${s[4]} 78%, ${s[5]} 100%)`,
    backgroundClip: "text",
    color: "transparent",
  };
  if (target === "preview") (style as Record<string, string>).WebkitBackgroundClip = "text";
  return style;
}

// ---------------------------------------------------------------------------------- numbers

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A seeded generator, so every render of a style draws the same torn edge and the same leaves. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------------------------- names & dates

/** "Ana & Marco" → ["Ana", "Marco"]; any other name → null (set whole, with no monogram). */
export function coupleOf(name: string): [string, string] | null {
  const parts = name.split(/\s*(?:&|\+|\band\b)\s*/i).map((p) => p.trim()).filter(Boolean);
  return parts.length === 2 && parts.every((p) => p.length <= 24) ? [parts[0], parts[1]] : null;
}

export function initials(name: string): [string, string] | null {
  const c = coupleOf(name);
  if (!c) return null;
  const first = (s: string) => Array.from(s)[0]?.toLocaleUpperCase("en") ?? "";
  return [first(c[0]), first(c[1])];
}

function dateNumbers(date: KeepsakeDate): { d: number; m: number; y: number } | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(date.stamp);
  return match ? { d: Number(match[1]), m: Number(match[2]), y: Number(match[3]) } : null;
}

const ORDINALS = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth", "twenty-first", "twenty-second", "twenty-third", "twenty-fourth", "twenty-fifth", "twenty-sixth", "twenty-seventh", "twenty-eighth", "twenty-ninth", "thirtieth", "thirty-first"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function under100(n: number): string {
  return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
}

/** "the twelfth of December" and "two thousand twenty-six", as an invitation writes a date. */
export function dateInWords(date: KeepsakeDate | null): { day: string; year: string } | null {
  const n = date && dateNumbers(date);
  if (!n) return null;
  const y = n.y - 2000;
  const year = y >= 0 && y < 100 ? `two thousand${y ? ` ${under100(y)}` : ""}` : String(n.y);
  return { day: `the ${ORDINALS[n.d]} of ${MONTHS[n.m - 1]}`, year };
}

function roman(n: number): string {
  const table: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of table) while (n >= v) {
    out += s;
    n -= v;
  }
  return out;
}

/** "XII · XII · MMXXVI" */
export function romanDate(date: KeepsakeDate | null): string | null {
  const n = date && dateNumbers(date);
  return n ? `${roman(n.d)} · ${roman(n.m)} · ${roman(n.y)}` : null;
}

/** "12 · 12 · 2026" */
export function dotDate(date: KeepsakeDate | null): string | null {
  const n = date && dateNumbers(date);
  return n ? `${n.d} · ${n.m} · ${n.y}` : null;
}

/** "SATURDAY · 12 DECEMBER 2026" */
export function kickerDate(date: KeepsakeDate | null): string | null {
  return date ? `${date.weekday} · ${date.day} ${date.monthYear}`.toLocaleUpperCase("en") : null;
}

// ---------------------------------------------------------------------------------- type

export const SCRIPT = "pinyon-400" as const;
export const ITALIC = "playfair-italic-400" as const;
export const BOTANICAL_SCRIPT = "great-vibes-400" as const;
export const WEDDING_FACES = [SCRIPT, ITALIC, BOTANICAL_SCRIPT] as const;

type ScriptFace = typeof SCRIPT | typeof BOTANICAL_SCRIPT;

/**
 * A size for the names that fits their line: a script averages about 0.42 em a character, so a
 * long couple steps down rather than being cut.
 */
function namesSize(chars: number, size: number, width: number): number {
  return Math.max(Math.round(size * 0.45), Math.min(size, Math.floor(width / (Math.max(1, chars) * 0.44))));
}

/**
 * Script names with a hero ampersand. A couple ("Ana & Marco") is split around the ampersand;
 * any other name is set whole in the script, up to two lines.
 */
export function ScriptNames({
  input,
  target,
  size,
  color,
  amp,
  face = SCRIPT,
  layout = "line",
  ampScale = 0.85,
  width,
  align = "center",
}: {
  input: WeddingInput;
  target: KeepsakeTarget;
  size: number;
  color: string;
  /** The ampersand's colour, or "gold". */
  amp: string | { gold: Finish };
  face?: ScriptFace;
  layout?: "line" | "stack";
  ampScale?: number;
  width: number;
  align?: "center" | "left";
}) {
  const name = input.event.name;
  const c = coupleOf(name);
  const stack = !!c && (layout === "stack" || Array.from(name).length > 22);
  const chars = c ? (stack ? Math.max(...c.map((p) => Array.from(p).length)) : Array.from(name).length + 1) : Math.ceil(Array.from(name).length / 2);
  const fs = namesSize(chars, size, width);
  const family = lookFamily(face, target);
  const justify = align === "center" ? "center" : "flex-start";
  if (!c) {
    return (
      <div style={{ ...clamp(target, 2), width, fontFamily: family, fontWeight: 400, fontSize: Math.round(fs * 0.86), lineHeight: 1.2, color, textAlign: align }}>
        {name}
      </div>
    );
  }
  const word = (t: string, w: number) => (
    <div style={{ ...ellipsis(), maxWidth: w, fontFamily: family, fontWeight: 400, fontSize: fs, lineHeight: 1.2, color }}>{t}</div>
  );
  const ampStyle: CSSProperties = {
    display: "flex",
    fontFamily: lookFamily(ITALIC, target),
    fontWeight: 400,
    fontSize: Math.round(fs * ampScale),
    lineHeight: 1,
    ...(typeof amp === "string" ? { color: amp } : goldText(amp.gold, target)),
  };
  return stack ? (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", width }}>
      {word(c[0], width)}
      <div style={{ ...ampStyle, marginTop: -Math.round(fs * 0.22), marginBottom: -Math.round(fs * 0.22) }}>&amp;</div>
      {word(c[1], width)}
    </div>
  ) : (
    <div style={{ display: "flex", alignItems: "center", justifyContent: justify, gap: Math.round(fs * 0.14), width }}>
      {word(c[0], width * 0.5)}
      <div style={{ ...ampStyle, marginTop: Math.round(fs * 0.08) }}>&amp;</div>
      {word(c[1], width * 0.5)}
    </div>
  );
}

/** "A & M": two script capitals and a small italic ampersand. Nothing for a non-couple name. */
export function Monogram({ input, target, size, color, amp }: { input: WeddingInput; target: KeepsakeTarget; size: number; color: string; amp: string | { gold: Finish } }) {
  const i = initials(input.event.name);
  if (!i) return null;
  const script: CSSProperties = { display: "flex", fontFamily: lookFamily(SCRIPT, target), fontWeight: 400, fontSize: size, lineHeight: 1, color };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: Math.round(size * 0.06) }}>
      <div style={script}>{i[0]}</div>
      <div style={{ display: "flex", fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: Math.round(size * 0.42), lineHeight: 1, ...(typeof amp === "string" ? { color: amp } : goldText(amp.gold, target)) }}>&amp;</div>
      <div style={script}>{i[1]}</div>
    </div>
  );
}

/** Italic body line (dates in words, messages), clamped. */
export function Italic({ children, target, color, size = 30, lines = 1, align = "center", style }: { children: ReactNode; target: KeepsakeTarget; color: string; size?: number; lines?: number; align?: "center" | "left" | "right"; style?: CSSProperties }) {
  return (
    <div style={{ ...clamp(target, lines), fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: size, lineHeight: 1.28, color, textAlign: align, ...style }}>
      {children}
    </div>
  );
}

/** Small spaced capitals or a hashtag in the body face. */
export function Small({ children, target, color, size = 22, spacing = 1.5, weight = 600, style }: { children: ReactNode; target: KeepsakeTarget; color: string; size?: number; spacing?: number; weight?: 500 | 600 | 700; style?: CSSProperties }) {
  return (
    <div style={{ ...ellipsis(), fontFamily: bodyFont(target), fontWeight: weight, fontSize: size, letterSpacing: spacing, color, lineHeight: 1.25, ...style }}>
      {children}
    </div>
  );
}

/** The guest's message as an invitation sets it: italic, quoted, clamped. */
export function WeddingMessage({ input, target, color, size = 32, lines = 2, align = "center", style }: { input: SingleKeepsakeInput; target: KeepsakeTarget; color: string; size?: number; lines?: number; align?: "center" | "left"; style?: CSSProperties }) {
  if (!input.message) return null;
  return (
    <Italic target={target} color={color} size={size} lines={lines} align={align} style={style}>
      {`“${input.message}”`}
    </Italic>
  );
}

/** Date in words and hashtag under the names; each line collapses when absent. */
export function WordsMeta({ input, target, ground, size = 30, align = "center", split = false }: { input: WeddingInput; target: KeepsakeTarget; ground: Ground; size?: number; align?: "center" | "left"; split?: boolean }) {
  const words = dateInWords(input.event.date);
  const hashtag = input.event.hashtag;
  if (!words && !hashtag) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", gap: 6, maxWidth: "100%" }}>
      {words && (split ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start", gap: 2 }}>
          <Italic target={target} color={ground.soft} size={size} align={align}>{words.day}</Italic>
          <Italic target={target} color={ground.soft} size={size} align={align}>{words.year}</Italic>
        </div>
      ) : (
        <Italic target={target} color={ground.soft} size={size} align={align}>{`${words.day}, ${words.year}`}</Italic>
      ))}
      {hashtag && <Small target={target} color={ground.accent} size={Math.round(size * 0.66)} style={{ marginTop: 4 }}>{`#${hashtag}`}</Small>}
    </div>
  );
}

// ---------------------------------------------------------------------------------- paper

/** A deckled sheet outline (w×h), torn fibres within `amp` of the edge, deterministic. */
export function decklePath(w: number, h: number, seed = 7, amp = 5, step = 3): string {
  const r = rng(seed);
  const pts: [number, number][] = [];
  const ph = [r() * 6, r() * 6, r() * 6];
  const j = (t: number) => amp * (0.45 + 0.3 * Math.sin(t * 0.045 + ph[0]) + 0.18 * Math.sin(t * 0.17 + ph[1]) + 0.12 * Math.sin(t * 0.61 + ph[2])) + amp * 0.35 * (r() - 0.5) + (r() < 0.04 ? amp * 0.5 : 0);
  for (let x = 0; x <= w; x += step) pts.push([x, j(x)]);
  for (let y = step; y <= h; y += step) pts.push([w - j(y + 999), y]);
  for (let x = w - step; x >= 0; x -= step) pts.push([x, h - j(x + 1999)]);
  for (let y = h - step; y > 0; y -= step) pts.push([j(y + 2999), y]);
  return `M${pts.map(([x, y]) => `${r1(Math.min(w, Math.max(0, x)))} ${r1(Math.min(h, Math.max(0, y)))}`).join("L")}Z`;
}

export function deckleSheet(fin: Finish, w: number, h: number, fill: string, seed = 7, amp = 5): string {
  const d = decklePath(w, h, seed, amp);
  return `<path d="${d}" fill="${fill}"/><path d="${d}" fill="none" stroke="${fin.edge}" stroke-opacity=".6" stroke-width="1.2"/>`;
}

/** A fine woven texture over a ground (the table under the stationery). */
export function linen(w: number, h: number, ground: string, thread: string, op = 0.035): { defs: string; svg: string } {
  return {
    defs: `<pattern id="ln" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 1.5H6M0 4.5H6" stroke="${thread}" stroke-opacity="${op}" stroke-width="1"/><path d="M1.5 0V6M4.5 0V6" stroke="${thread}" stroke-opacity="${r1(op * 80) / 100}" stroke-width="1"/></pattern>`,
    svg: `<rect width="${w}" height="${h}" fill="${ground}"/><rect width="${w}" height="${h}" fill="url(#ln)"/>`,
  };
}

/** A layered soft shadow (no blur filter: Satori and resvg stay fast), drawn under a box. */
export function SoftShadow({ x, y, w, h, color, rx = 0, spread = 18, dy = 10, alpha = 0.26, shape }: { x: number; y: number; w: number; h: number; color: string; rx?: number; spread?: number; dy?: number; alpha?: number; shape?: (inset: number) => string }) {
  const pad = Math.ceil(spread + Math.abs(dy));
  const steps = 7;
  let body = "";
  for (let i = 0; i < steps; i++) {
    const e = spread * (1 - i / steps);
    const op = r1((alpha / steps) * 1.6 * 1000) / 1000;
    body += shape
      ? `<g transform="translate(${pad} ${pad + dy})" fill="${color}" fill-opacity="${op}">${shape(-e)}</g>`
      : `<rect x="${r1(pad - e)}" y="${r1(pad + dy - e)}" width="${r1(w + 2 * e)}" height="${r1(h + 2 * e)}" rx="${r1(rx + e)}" fill="${color}" fill-opacity="${op}"/>`;
  }
  return <Decor x={x - pad} y={y - pad} w={w + 2 * pad} h={h + 2 * pad} svg={body} />;
}

/** An original liner pattern: a lattice of four-petal sprigs and dots (56 px tile). */
export function linerPattern(id: string, ground: string, motif: string, accent: string): string {
  return `<pattern id="${id}" width="56" height="56" patternUnits="userSpaceOnUse"><rect width="56" height="56" fill="${ground}"/><path d="M0 28L28 0L56 28L28 56Z" fill="none" stroke="${motif}" stroke-opacity=".45" stroke-width="1"/><g transform="translate(28 28)" fill="${accent}"><ellipse rx="3.2" ry="7.5" cy="-7"/><ellipse rx="3.2" ry="7.5" cy="7"/><ellipse rx="7.5" ry="3.2" cx="-7"/><ellipse rx="7.5" ry="3.2" cx="7"/><circle r="2.6" fill="${ground}"/></g><g fill="${motif}"><circle cx="0" cy="0" r="2.4"/><circle cx="56" cy="0" r="2.4"/><circle cx="0" cy="56" r="2.4"/><circle cx="56" cy="56" r="2.4"/></g></pattern>`;
}

/** An open envelope's back (open flap and inside, lined): the card slides in front of this. */
export function envelopeBack(fin: Finish, w: number, bodyH: number, flapH: number, linerId = "liner"): string {
  const top = flapH;
  return (
    `<path d="M0 ${top}L${r1(w / 2)} 0L${w} ${top}Z" fill="${fin.paper}"/>` +
    `<path d="M14 ${top}L${r1(w / 2)} 14L${w - 14} ${top}Z" fill="url(#${linerId})"/>` +
    `<rect x="0" y="${top}" width="${w}" height="${bodyH}" fill="${mix(fin.paper, fin.ink, 0.07)}"/>` +
    `<rect x="14" y="${top}" width="${w - 28}" height="${r1(bodyH * 0.55)}" fill="url(#${linerId})"/>`
  );
}

/** The envelope's front pocket, drawn over the card's lower margin (never over the photo). */
export function envelopePocket(fin: Finish, w: number, bodyH: number): string {
  const mid = r1(bodyH * 0.42);
  const line = fin.edge;
  return (
    `<rect x="0" y="0" width="${w}" height="${bodyH}" fill="${fin.paper}"/>` +
    `<path d="M0 0L${r1(w * 0.5)} ${mid}L0 ${bodyH}Z" fill="#000000" fill-opacity=".03"/>` +
    `<path d="M${w} 0L${r1(w * 0.5)} ${mid}L${w} ${bodyH}Z" fill="#000000" fill-opacity=".05"/>` +
    `<path d="M0 ${bodyH}L${r1(w * 0.5)} ${mid}L${w} ${bodyH}" fill="none" stroke="${line}" stroke-opacity=".7" stroke-width="1.4"/>` +
    `<path d="M0 0L${r1(w * 0.5)} ${mid}L${w} 0" fill="none" stroke="${line}" stroke-opacity=".55" stroke-width="1.4"/>`
  );
}

/** A wax seal of radius R centred in a (2.5R)² box. The monogram is text laid on top. */
export function waxSeal(fin: Finish, R: number, seed = 3): { defs: string; svg: string; box: number } {
  const r = rng(seed);
  const c = R * 1.25;
  const n = 90;
  const bulges = Array.from({ length: 5 }, () => ({ a: r() * Math.PI * 2, s: 0.06 + r() * 0.1, w: 0.25 + r() * 0.35 }));
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let rad = R * (1 + 0.025 * Math.sin(a * 7 + 1) + 0.02 * Math.sin(a * 13 + 2));
    for (const b of bulges) {
      const d = Math.atan2(Math.sin(a - b.a), Math.cos(a - b.a));
      rad += R * b.s * Math.exp(-(d * d) / (b.w * b.w * 0.25));
    }
    pts.push(`${r1(c + rad * Math.cos(a))} ${r1(c + rad * Math.sin(a))}`);
  }
  const blob = `M${pts.join("L")}Z`;
  const inner = r1(R * 0.7);
  const id = `seal${seed}`;
  return {
    defs:
      `<radialGradient id="${id}g" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="${fin.sealLight}"/><stop offset=".55" stop-color="${fin.seal}"/><stop offset="1" stop-color="${fin.sealDark}"/></radialGradient>` +
      `<radialGradient id="${id}i" cx=".6" cy=".66" r=".7"><stop offset="0" stop-color="${fin.seal}"/><stop offset="1" stop-color="${fin.sealDark}"/></radialGradient>`,
    svg:
      `<path d="${blob}" fill="${fin.sealDark}" transform="translate(3 5)" opacity=".55"/>` +
      `<path d="${blob}" fill="url(#${id}g)"/>` +
      `<circle cx="${r1(c)}" cy="${r1(c)}" r="${inner}" fill="url(#${id}i)"/>` +
      `<path d="M${r1(c - inner)} ${r1(c)} A${inner} ${inner} 0 0 1 ${r1(c)} ${r1(c - inner)}" fill="none" stroke="${fin.sealDark}" stroke-width="${r1(R * 0.07)}" stroke-linecap="round" opacity=".9"/>` +
      `<path d="M${r1(c + inner)} ${r1(c)} A${inner} ${inner} 0 0 1 ${r1(c)} ${r1(c + inner)}" fill="none" stroke="${fin.sealGlint}" stroke-width="${r1(R * 0.035)}" stroke-linecap="round" opacity=".55"/>` +
      `<circle cx="${r1(c)}" cy="${r1(c)}" r="${r1(inner * 0.86)}" fill="none" stroke="${fin.sealDark}" stroke-opacity=".55" stroke-width="${r1(R * 0.02)}"/>` +
      `<path d="M${r1(c - R * 0.86)} ${r1(c - R * 0.25)} Q ${r1(c - R * 0.7)} ${r1(c - R * 0.8)} ${r1(c - R * 0.1)} ${r1(c - R * 0.92)}" fill="none" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="${r1(R * 0.06)}" stroke-linecap="round"/>`,
    box: R * 2.5,
  };
}

/** A wax seal with the couple's monogram pressed into it (gold, with a dark and a lit edge). */
export function Seal({ input, target, fin, cx, cy, R, seed = 3 }: { input: WeddingInput; target: KeepsakeTarget; fin: Finish; cx: number; cy: number; R: number; seed?: number }) {
  const s = waxSeal(fin, R, seed);
  const i = initials(input.event.name);
  const size = Math.round(R * 0.72);
  const layer = (dx: number, dy: number, style: CSSProperties) => (
    <At x={cx - size + dx} y={cy - size * 0.62 + dy} w={size * 2} h={size * 1.2} style={{ justifyContent: "center", alignItems: "center", gap: 1 }}>
      <div style={{ display: "flex", fontFamily: lookFamily(SCRIPT, target), fontWeight: 400, fontSize: size, lineHeight: 1, ...style }}>{i![0]}</div>
      <div style={{ display: "flex", fontFamily: lookFamily(ITALIC, target), fontWeight: 400, fontSize: Math.round(size * 0.4), lineHeight: 1, ...style }}>&amp;</div>
      <div style={{ display: "flex", fontFamily: lookFamily(SCRIPT, target), fontWeight: 400, fontSize: size, lineHeight: 1, ...style }}>{i![1]}</div>
    </At>
  );
  return (
    <>
      <Decor x={cx - s.box / 2} y={cy - s.box / 2} w={s.box} h={s.box} svg={`<defs>${s.defs}</defs>${s.svg}`} />
      {i ? (
        <>
          {layer(2, 2.5, { color: fin.sealGlint })}
          {layer(-1.5, -1.5, { color: fin.sealDark })}
          {layer(0, 0, goldText(fin, target))}
        </>
      ) : (
        // No couple, no monogram: a plain pressed ring.
        <Decor x={cx - R * 0.5} y={cy - R * 0.5} w={R} h={R} svg={`<circle cx="${r1(R / 2)}" cy="${r1(R / 2)}" r="${r1(R * 0.36)}" fill="none" stroke="${fin.sealGlint}" stroke-opacity=".55" stroke-width="2"/>`} />
      )}
    </>
  );
}

/** A silk ribbon band with sheen, and tails under a seal. */
export function ribbonDefs(fin: Finish, id = "rib"): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fin.sealDark}"/><stop offset=".35" stop-color="${fin.seal}"/><stop offset=".5" stop-color="${fin.sealLight}"/><stop offset=".65" stop-color="${fin.seal}"/><stop offset="1" stop-color="${fin.sealDark}"/></linearGradient>`;
}

export function ribbonTails(cx: number, cy: number, len: number, wd: number, id = "rib"): string {
  const t = (rot: number) =>
    `<g transform="translate(${cx} ${cy}) rotate(${rot})"><path d="M${-wd / 2} 0L${wd / 2} 0L${wd / 2} ${len}L0 ${r1(len - wd * 0.45)}L${-wd / 2} ${len}Z" fill="url(#${id})"/></g>`;
  return t(22) + t(-18);
}

/** Perforation holes for a postage stamp (w×h, tooth radius). */
export function stampHoles(w: number, h: number, tooth = 5): string {
  const holes: string[] = [];
  const nx = Math.floor(w / (tooth * 2.6));
  const ny = Math.floor(h / (tooth * 2.6));
  for (let i = 0; i <= nx; i++) holes.push(`<circle cx="${r1((i * w) / nx)}" cy="0" r="${tooth}"/><circle cx="${r1((i * w) / nx)}" cy="${h}" r="${tooth}"/>`);
  for (let i = 0; i <= ny; i++) holes.push(`<circle cx="0" cy="${r1((i * h) / ny)}" r="${tooth}"/><circle cx="${w}" cy="${r1((i * h) / ny)}" r="${tooth}"/>`);
  return holes.join("");
}

/** Postmark rings and wavy cancel lines; the date inside is text, placed by the template. */
export function postmark(R: number, color: string): string {
  const c = R + 4;
  let waves = "";
  for (let i = 0; i < 5; i++) {
    const y = r1(c - R * 0.55 + i * R * 0.27);
    waves += `<path d="M${c + R + 14} ${y} q 22 -10 44 0 t 44 0 t 44 0 t 44 0 t 44 0" fill="none" stroke="${color}" stroke-width="2.4" stroke-opacity=".55"/>`;
  }
  return `<circle cx="${c}" cy="${c}" r="${R}" fill="none" stroke="${color}" stroke-width="2.6" stroke-opacity=".6"/><circle cx="${c}" cy="${c}" r="${R - 9}" fill="none" stroke="${color}" stroke-width="1.4" stroke-opacity=".5"/>${waves}`;
}

/** A letterpress plate mark: a debossed rectangle (shadow line top-left, highlight bottom-right). */
export function plateMark(fin: Finish, x: number, y: number, w: number, h: number): string {
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000000" fill-opacity=".018"/>` +
    `<path d="M${x} ${y + h}V${y}H${x + w}" fill="none" stroke="${mix(fin.edge, fin.ink, 0.3)}" stroke-opacity=".45" stroke-width="2"/>` +
    `<path d="M${x + w} ${y}V${y + h}H${x}" fill="none" stroke="#FFFFFF" stroke-opacity=".95" stroke-width="2.4"/>`
  );
}

/** A thin gold rule with a diamond in the middle, `len` long, in the flow of a text column. */
export function GoldRule({ fin, w, len }: { fin: Finish; w: number; len: number }) {
  const x0 = (w - len) / 2;
  return (
    <Img
      square
      src={svgUri(w, 20, `<defs>${goldDefs(fin)}</defs><rect x="${r1(x0)}" y="9" width="${len}" height="2" fill="url(#gold)"/><path d="M${w / 2 - 7} 10L${w / 2} 3L${w / 2 + 7} 10L${w / 2} 17Z" fill="url(#gold)"/>`)}
      width={w}
      height={20}
      style={{ flexShrink: 0 }}
    />
  );
}

/** A full-canvas layer of SVG (florals, washes, linen). */
export function Layer({ w, h, svg, defs = "" }: { w: number; h: number; svg: string; defs?: string }) {
  return <Decor x={0} y={0} w={w} h={h} svg={`${defs ? `<defs>${defs}</defs>` : ""}${svg}`} />;
}
