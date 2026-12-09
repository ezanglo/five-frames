import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { FullSetKeepsakeInput, KeepsakeDate, SingleKeepsakeInput, SlotPhoto } from "../context";
import { FULL_SET_FOCUS } from "../crop";
import { FULL_SET_CANVAS, nameSize, SINGLE_CANVAS, type Box, type NameSteps, type SlotRect } from "../geometry";
import { Lockup, ON_LIGHT, oneColour } from "../templates/brand";
import { displayName, lookLayers, nameType } from "../templates/look";
import { Img, SLOT_FILL, softRadius, WHITE, withAlpha } from "../templates/parts";
import { bodyFont, clamp, ellipsis, type KeepsakeTarget } from "../templates/target";
import type { LookDefinition } from "@/lib/looks/schema";
import type { OrnamentTone } from "@/lib/looks/ornaments";
import type { AccentRoles } from "@/lib/theme/accents";
import { lockupWidth } from "@/lib/brand/logo";

/**
 * The occasion designs' shared kit (D33). The occasion's templates own layout: photo shape and
 * position, the framing object, where text sits. The look owns finish. So nothing here (and
 * nothing in an occasion template) writes its own colour or face: every colour comes from the
 * look's palette roles or the accent roles, and text colour comes from a `Ground` — a background
 * and the text colours that are tested against it with every look and every accent
 * (`occasion-contrast.test.ts`). Fonts come from the look through `nameType` / the body face.
 *
 * Satori rules (CLAUDE.md): absolute boxes take pixel sizes, never percent or right/bottom
 * insets; clamp and ellipsis go through the target helpers; no blurred shadows (a flat offset
 * block stands in); decoration is an SVG data URI built only from registry colours.
 */

export type SingleProps = { input: SingleKeepsakeInput; target: KeepsakeTarget };
export type FullSetProps = { input: FullSetKeepsakeInput; target: KeepsakeTarget };

// ------------------------------------------------------------------------------------ grounds

/** A background and the text colours tested on it (name/body, secondary, accent). */
export type Ground = { bg: string; text: string; soft: string; accent: string; lockup: "light" | "dark" | "fill" };

export type GroundKey = "paper" | "white" | "tint" | "night" | "deep" | "fill";

/** How strongly a theme image under a dark ground is covered (the worst case is a white image). */
export const IMAGE_SCRIM = 0.92;

export function grounds(look: LookDefinition, accent: AccentRoles): Record<GroundKey, Ground> {
  const p = look.palette;
  const softOnDark = "rgba(255,255,255,.84)";
  return {
    paper: { bg: p.paper, text: p.ink, soft: p.muted, accent: accent.ink, lockup: "light" },
    white: { bg: WHITE, text: p.ink, soft: p.muted, accent: accent.ink, lockup: "light" },
    tint: { bg: accent.tint, text: p.ink, soft: p.muted, accent: p.ink, lockup: "light" },
    night: { bg: p.night, text: WHITE, soft: softOnDark, accent: accent.onDark, lockup: "dark" },
    deep: { bg: p.deep, text: WHITE, soft: softOnDark, accent: accent.onDark, lockup: "dark" },
    fill: { bg: accent.fill, text: accent.fillText, soft: accent.fillText, accent: accent.fillText, lockup: "fill" },
  };
}

export function groundsOf(input: { theme: { look: LookDefinition; accent: AccentRoles } }) {
  return grounds(input.theme.look, input.theme.accent);
}

export function LockupOn({ ground, height = 30, style }: { ground: Ground; height?: number; style?: CSSProperties }) {
  const colors = ground.lockup === "light" ? ON_LIGHT : oneColour(ground.lockup === "dark" ? WHITE : ground.text);
  return <Lockup height={height} colors={colors} style={style} />;
}

// ------------------------------------------------------------------------------------ canvas

/** A family canvas dressed by the look: texture under everything, ornament in the 40 px band. */
export function OccasionCanvas({
  input,
  target,
  background,
  tone,
  children,
}: {
  input: SingleKeepsakeInput | FullSetKeepsakeInput;
  target: KeepsakeTarget;
  background: string;
  tone: OrnamentTone;
  children: ReactNode;
}) {
  const canvas = "photo" in input ? SINGLE_CANVAS : FULL_SET_CANVAS;
  const { look, accent } = input.theme;
  const layers = lookLayers(look, accent, canvas, tone, input.style);
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: canvas.width,
        height: canvas.height,
        overflow: "hidden",
        background,
        fontFamily: bodyFont(target),
        color: look.palette.ink,
      }}
    >
      {layers.texture && <Img square src={layers.texture} width={canvas.width} height={canvas.height} style={{ position: "absolute", left: 0, top: 0 }} />}
      {children}
      {layers.ornament && <Img square src={layers.ornament} width={canvas.width} height={canvas.height} style={{ position: "absolute", left: 0, top: 0 }} />}
    </div>
  );
}

// ------------------------------------------------------------------------------------ boxes

/** An absolutely placed box in pixels (never percent or insets: Satori draws nothing for those). */
export function At({ x, y, w, h, style, children }: { x: number; y: number; w: number; h?: number; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, ...(h === undefined ? {} : { height: h }), display: "flex", ...style }}>
      {children}
    </div>
  );
}

/** A flat block: a background shape, panel or flat offset "shadow". */
export function Block({ x, y, w, h, color, radius = 0, style }: { x: number; y: number; w: number; h: number; color: string; radius?: number | string; style?: CSSProperties }) {
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, display: "flex", background: color, borderRadius: radius, ...style }} />;
}

/** A decoration drawn as SVG (registry colours only), placed at pixel size. */
export function Decor({ x, y, w, h, svg, style }: { x: number; y: number; w: number; h: number; svg: string; style?: CSSProperties }) {
  return <Img square src={svgUri(w, h, svg)} width={w} height={h} style={{ position: "absolute", left: x, top: y, ...style }} />;
}

export function svgUri(w: number, h: number, body: string): string {
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`)}`;
}

/**
 * A Full Set slot: the photo cover-cropped to the slot (the server prepared the same crop). The
 * slot clips the photo, so the slot carries the soft corner (`softRadius`); `square` keeps a hard
 * edge where it is the point (a contact sheet, a stamp sheet), and per-corner radii in `style`
 * (an arch) win.
 */
export function SlotPhotoBox({
  rect,
  photo,
  radius,
  square = false,
  wrapped,
  style,
}: {
  rect: SlotRect;
  photo: SlotPhoto;
  radius?: number | string;
  square?: boolean;
  /** Inside a wrapper: placed at this offset instead of the slot's canvas position. */
  wrapped?: { x: number; y: number };
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: "absolute",
        left: wrapped ? wrapped.x : rect.x,
        top: wrapped ? wrapped.y : rect.y,
        width: rect.width,
        height: rect.height,
        display: "flex",
        overflow: "hidden",
        borderRadius: square ? (radius ?? 0) : softRadius(radius, rect.width, rect.height),
        background: SLOT_FILL,
        ...style,
      }}
    >
      {/* An empty slot (preview only, D29) is just the slot fill. */}
      {photo.src && <Img square src={photo.src} width={rect.width} height={rect.height} focus={FULL_SET_FOCUS} />}
    </div>
  );
}

/** A slot inside a paper mat (`pad` on each side, `lip` extra below), optionally turned. */
export function MattedSlot({
  rect,
  photo,
  pad,
  lip = 0,
  paper,
  rotate = 0,
  radius = 0,
  shadow,
}: {
  rect: SlotRect;
  photo: SlotPhoto;
  pad: number;
  lip?: number;
  paper: string;
  rotate?: number;
  radius?: number;
  /** A flat offset block under the mat (never a blur). */
  shadow?: string;
}) {
  const w = rect.width + 2 * pad;
  const h = rect.height + 2 * pad + lip;
  return (
    <div style={{ position: "absolute", left: rect.x - pad, top: rect.y - pad, width: w, height: h, display: "flex", ...(rotate ? { transform: `rotate(${rotate}deg)` } : {}) }}>
      {shadow && <Block x={8} y={10} w={w} h={h} color={shadow} radius={radius} />}
      <Block x={0} y={0} w={w} h={h} color={paper} radius={radius} />
      <SlotPhotoBox rect={rect} photo={photo} wrapped={{ x: pad, y: pad }} />
    </div>
  );
}

// ------------------------------------------------------------------------------------ text

/** The event name in the look's face, stepped by length and clamped. */
export function Name({
  input,
  target,
  steps,
  lines = 2,
  color,
  align = "left",
  lineHeight = 1.06,
  style,
}: {
  input: SingleKeepsakeInput | FullSetKeepsakeInput;
  target: KeepsakeTarget;
  steps: NameSteps;
  lines?: number;
  color: string;
  align?: "left" | "center" | "right";
  lineHeight?: number;
  style?: CSSProperties;
}) {
  const look = input.theme.look;
  return (
    <div
      style={{
        ...clamp(target, lines),
        ...nameType(look, target, { fontSize: nameSize(input.event.name, steps), lineHeight, letterSpacing: "-0.01em" }),
        color,
        textAlign: align,
        ...style,
      }}
    >
      {displayName(look, input.event.name)}
    </div>
  );
}

/** Date and hashtag: one wrapping row (or a column), each collapsing when absent. */
export function Meta({
  date,
  hashtag,
  ground,
  size = 28,
  align = "left",
  column = false,
  dateText = "label",
  gap = 16,
}: {
  date: KeepsakeDate | null;
  hashtag: string | null;
  ground: Ground;
  size?: number;
  align?: "left" | "center" | "right";
  column?: boolean;
  /** Which date form to show. */
  dateText?: "label" | "stamp" | "long";
  gap?: number;
}) {
  if (!date && !hashtag) return null;
  const justify = align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start";
  const dateString = date ? (dateText === "stamp" ? date.stamp : dateText === "long" ? `${date.weekday} · ${date.day} ${date.monthYear}` : date.label) : null;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: column ? "column" : "row",
        flexWrap: column ? "nowrap" : "wrap",
        alignItems: column ? (align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start") : "center",
        justifyContent: justify,
        gap,
        rowGap: Math.round(gap / 2),
        minWidth: 0,
        fontSize: size,
        lineHeight: 1.2,
      }}
    >
      {dateString && <span style={{ display: "flex", fontWeight: 600, color: ground.soft, whiteSpace: "nowrap" }}>{dateString}</span>}
      {hashtag && <span style={{ ...ellipsis(), maxWidth: "100%", fontWeight: 700, color: ground.accent }}>{`#${hashtag}`}</span>}
    </div>
  );
}

export function quoted(message: string): string {
  return `“${message}”`;
}

/** The guest's own message (Single only), clamped. */
export function Message({ message, target, color, size = 32, lines = 2, align = "left", style }: { message: string | null; target: KeepsakeTarget; color: string; size?: number; lines?: number; align?: "left" | "center"; style?: CSSProperties }) {
  if (!message) return null;
  return <div style={{ ...clamp(target, lines), fontWeight: 500, fontSize: size, lineHeight: 1.3, color, textAlign: align, ...style }}>{quoted(message)}</div>;
}

// ------------------------------------------------------------------------------------ shapes

const f = (n: number) => Math.round(n * 100) / 100;

/** A rectangle with a round arch top (radius = half the width, capped by the height). */
export function archPath(x: number, y: number, w: number, h: number, r = w / 2): string {
  const rr = Math.min(r, w / 2, h);
  return `M${f(x)} ${f(y + h)}V${f(y + rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(x + rr)} ${f(y)}H${f(x + w - rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(x + w)} ${f(y + rr)}V${f(y + h)}Z`;
}

/** A rectangle whose edges are scalloped outward by bumps of radius `r`. */
export function scallopRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const nx = Math.max(2, Math.round(w / (2 * r)));
  const ny = Math.max(2, Math.round(h / (2 * r)));
  const sx = w / nx;
  const sy = h / ny;
  let d = `M${f(x)} ${f(y)}`;
  for (let i = 0; i < nx; i++) d += `A${f(sx / 2)} ${f(r)} 0 0 1 ${f(x + (i + 1) * sx)} ${f(y)}`;
  for (let i = 0; i < ny; i++) d += `A${f(r)} ${f(sy / 2)} 0 0 1 ${f(x + w)} ${f(y + (i + 1) * sy)}`;
  for (let i = 0; i < nx; i++) d += `A${f(sx / 2)} ${f(r)} 0 0 1 ${f(x + w - (i + 1) * sx)} ${f(y + h)}`;
  for (let i = 0; i < ny; i++) d += `A${f(r)} ${f(sy / 2)} 0 0 1 ${f(x)} ${f(y + h - (i + 1) * sy)}`;
  return `${d}Z`;
}

/** A circle with a scalloped rim (a doily or rosette). */
export function scallopCirclePath(cx: number, cy: number, r: number, bumps: number, depth: number): string {
  let d = "";
  for (let i = 0; i <= bumps; i++) {
    const a = (i / bumps) * Math.PI * 2;
    const px = cx + r * Math.cos(a);
    const py = cy + r * Math.sin(a);
    if (i === 0) d += `M${f(px)} ${f(py)}`;
    else d += `A${f((Math.PI * r) / bumps)} ${f(depth)} 0 0 1 ${f(px)} ${f(py)}`;
  }
  return `${d}Z`;
}

/** Perforation: circles of `color` along a rectangle's edges, every `step` px (stamp edges). */
export function perforation(x: number, y: number, w: number, h: number, r: number, step: number, color: string): string {
  const dots: string[] = [];
  const nx = Math.max(1, Math.round(w / step));
  const ny = Math.max(1, Math.round(h / step));
  for (let i = 0; i <= nx; i++) {
    const cx = x + (i * w) / nx;
    dots.push(`<circle cx="${f(cx)}" cy="${f(y)}" r="${r}"/>`, `<circle cx="${f(cx)}" cy="${f(y + h)}" r="${r}"/>`);
  }
  for (let i = 1; i < ny; i++) {
    const cy = y + (i * h) / ny;
    dots.push(`<circle cx="${f(x)}" cy="${f(cy)}" r="${r}"/>`, `<circle cx="${f(x + w)}" cy="${f(cy)}" r="${r}"/>`);
  }
  return `<g fill="${color}">${dots.join("")}</g>`;
}

/** A zigzag (torn or pinked) edge along y from x0 to x1, teeth `tooth` wide and `depth` deep. */
export function zigzagPath(x0: number, x1: number, y: number, tooth: number, depth: number, closeTo: number): string {
  const n = Math.max(2, Math.round((x1 - x0) / tooth));
  const step = (x1 - x0) / n;
  let d = `M${f(x0)} ${f(closeTo)}V${f(y)}`;
  for (let i = 0; i < n; i++) d += `L${f(x0 + (i + 0.5) * step)} ${f(y + depth)}L${f(x0 + (i + 1) * step)} ${f(y)}`;
  return `${d}V${f(closeTo)}Z`;
}

/** A flat rectangle as SVG. */
export function rectSvg(x: number, y: number, w: number, h: number, fill: string, extra = ""): string {
  return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}"${extra}/>`;
}

/** Pennant flags hanging from a gentle curve across `w`, colours cycling. */
export function bunting(w: number, h: number, colors: readonly string[], count: number, line: string): string {
  const sag = h * 0.25;
  const y = (x: number) => 8 + sag * Math.sin((Math.PI * x) / w);
  const flags: string[] = [];
  const step = w / count;
  for (let i = 0; i < count; i++) {
    const a = i * step + step * 0.08;
    const b = (i + 1) * step - step * 0.08;
    const m = (a + b) / 2;
    flags.push(`<path d="M${f(a)} ${f(y(a))}L${f(b)} ${f(y(b))}L${f(m)} ${f(y(m) + h * 0.66)}Z" fill="${colors[i % colors.length]}"/>`);
  }
  let curve = `M0 ${f(y(0))}`;
  for (let x = 20; x <= w; x += 20) curve += `L${f(x)} ${f(y(x))}`;
  return `<path d="${curve}" fill="none" stroke="${line}" stroke-width="3"/>${flags.join("")}`;
}

/** The names used for the photo window boxes of a Single style. */
export type SingleWindow = Box;

/** The lockup's width at a height, for placing it by its right edge or centre. */
export function lockupW(height: number): number {
  return Math.round(lockupWidth(height) * 10) / 10;
}

/** Top corners rounded by `r` (an arch-topped slot), bottom corners by `base`. */
export function archTop(r: number, base = 2) {
  return { borderTopLeftRadius: r, borderTopRightRadius: r, borderBottomLeftRadius: base, borderBottomRightRadius: base };
}

export { withAlpha, WHITE, Img, Fragment };
