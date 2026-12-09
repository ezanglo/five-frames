import type { SignageFormat } from "./signage-formats";
import type { BoundaryEdge } from "./signage-occasions";
import type { Rect } from "./signage-layout";

/**
 * A sign design's own ornament (D34): the drawn marks that give Invitation its wax seal and double
 * rule, Pâtisserie its pearls and bow, Parol its star and string lights, and so on. Pure and
 * deterministic, like the look ornaments: closed colours from this file, no host text, no `<text>`.
 *
 * A mark is placed only where `signage-layout.ts` says the sign has room, and it carries the
 * rectangles its ink covers, so the tests hold it to the same rules as every other mark:
 * - `field` marks stay inside the identity field (and are clipped by its outline): rules and
 *   strips in the field's edge band, and one motif in a free top corner, clear of the lockup and
 *   every text. A corner that a long name needs simply gets no motif.
 * - `scan` marks sit on the poster's white side, in the safe area either side of the plate, clear
 *   of the plate (its padding is the quiet zone), the brackets and every text.
 * Nothing here is ever drawn inside the QR plate.
 */

export const SIGN_MARK_STYLES = [
  "invitation",
  "botanical",
  "editorial",
  "patisserie",
  "balloon",
  "milestone",
  "parol",
  "evergreen",
  "nochebuena",
  "gala",
  "conference",
  "report",
] as const;
export type SignMarkStyle = (typeof SIGN_MARK_STYLES)[number];

export type SignMark = { svg: string; bounds: Rect[]; on: "field" | "scan" };

export type MarkContext = {
  format: SignageFormat;
  field: Rect;
  edge: BoundaryEdge;
  /** The look ornament band width for this format: rules and strips stay inside it. */
  band: number;
  /** How deep the field's outline cuts into the boundary edge. */
  depth: number;
  safe: Rect;
  /** Whether the lockup is centred (both top corners may take a motif). */
  centred: boolean;
  /** Lockup and every text: a motif never meets them. */
  obstacles: Rect[];
  plate: Rect;
  /** Bracket stroke rectangles. */
  brackets: Rect[];
};

const n = (v: number) => Math.round(v * 100) / 100;
const box = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });

function hits(r: Rect, others: Rect[], pad: number): boolean {
  return others.some((o) => r.x < o.x + o.width + pad && o.x < r.x + r.width + pad && r.y < o.y + o.height + pad && o.y < r.y + r.height + pad);
}

function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mirrors a motif drawn for the right-hand corner onto its box's other side. */
function mirrored(svg: string, b: Rect): string {
  return `<g transform="matrix(-1 0 0 1 ${n(2 * b.x + b.width)} 0)">${svg}</g>`;
}

// ------------------------------------------------------------------------------------ edge marks

/**
 * Rules along the field's outer edges (never the boundary edge, so they can't meet the meta),
 * at the given insets as fractions of the band.
 */
function edgeRules(c: MarkContext, insets: number[], stroke: number, color: string, opacity = 1, steps = false): SignMark {
  const { x, y, width: w, height: h } = c.field;
  const parts: string[] = [];
  const bounds: Rect[] = [];
  const p = stroke / 2 + 0.5;
  for (const k of insets) {
    const i = c.band * k;
    if (c.edge === "bottom") {
      parts.push(`M${n(x + i)} ${n(y + h)}V${n(y + i)}H${n(x + w - i)}V${n(y + h)}`);
      bounds.push(box(x + i - p, y + i - p, w - 2 * i + 2 * p, 2 * p), box(x + i - p, y + i - p, 2 * p, h - i + p), box(x + w - i - p, y + i - p, 2 * p, h - i + p));
    } else {
      parts.push(`M${n(x + w)} ${n(y + i)}H${n(x + i)}V${n(y + h - i)}H${n(x + w)}`);
      bounds.push(box(x + i - p, y + i - p, w - i + p, 2 * p), box(x + i - p, y + h - i - p, w - i + p, 2 * p), box(x + i - p, y + i - p, 2 * p, h - 2 * i + 2 * p));
    }
  }
  let fills = "";
  if (steps) {
    // Art-deco stepped squares at the inner rule's two outer corners.
    const i = c.band * insets[insets.length - 1];
    const s = Math.max(3, c.band * 0.16);
    const corners: [number, number, number, number][] =
      c.edge === "bottom"
        ? [[x + i, y + i, 1, 1], [x + w - i, y + i, -1, 1]]
        : [[x + i, y + i, 1, 1], [x + i, y + h - i, 1, -1]];
    for (const [cx, cy, dx, dy] of corners) {
      const sq = (ox: number, oy: number) => {
        const rx = cx + (dx > 0 ? ox : -ox - s);
        const ry = cy + (dy > 0 ? oy : -oy - s);
        fills += `<rect x="${n(rx)}" y="${n(ry)}" width="${n(s)}" height="${n(s)}"/>`;
        bounds.push(box(rx, ry, s, s));
      };
      sq(s * 0.6, s * 0.6);
      sq(s * 2, s * 0.6);
      sq(s * 0.6, s * 2);
    }
  }
  return {
    on: "field",
    bounds,
    svg:
      `<path d="${parts.join("")}" fill="none" stroke="${color}" stroke-width="${n(stroke)}" stroke-opacity="${opacity}"/>` +
      (fills ? `<g fill="${color}" fill-opacity="${opacity}">${fills}</g>` : ""),
  };
}

/** Points along the outer edges' band centre line, `step` apart. */
function bandPoints(c: MarkContext, inset: number, step: number): { x: number; y: number }[] {
  const { x, y, width: w, height: h } = c.field;
  const pts: { x: number; y: number }[] = [];
  const run = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const count = Math.max(1, Math.floor(len / step));
    for (let k = 0; k <= count; k++) pts.push({ x: x0 + ((x1 - x0) * k) / count, y: y0 + ((y1 - y0) * k) / count });
  };
  if (c.edge === "bottom") {
    run(x + inset, y + inset, x + w - inset, y + inset);
    run(x + inset, y + inset + step, x + inset, y + h - c.depth - step);
    run(x + w - inset, y + inset + step, x + w - inset, y + h - c.depth - step);
  } else {
    run(x + inset, y + inset, x + w - c.depth - step, y + inset);
    run(x + inset, y + h - inset, x + w - c.depth - step, y + h - inset);
    run(x + inset, y + inset + step, x + inset, y + h - inset - step);
  }
  return pts;
}

/** A string of pearls along the outer edges. */
function pearlStrip(c: MarkContext, color: string, shine: string): SignMark {
  const r = Math.max(1.6, c.band * 0.13);
  const pts = bandPoints(c, c.band * 0.5, r * 3.1);
  return {
    on: "field",
    bounds: pts.map((p) => box(p.x - r, p.y - r, 2 * r, 2 * r)),
    svg:
      `<g fill="${color}">${pts.map((p) => `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(r)}"/>`).join("")}</g>` +
      `<g fill="${shine}" fill-opacity=".8">${pts.map((p) => `<circle cx="${n(p.x - r * 0.3)}" cy="${n(p.y - r * 0.3)}" r="${n(r * 0.35)}"/>`).join("")}</g>`,
  };
}

/** Confetti scattered in the band along the outer edges. */
function confettiStrip(c: MarkContext, colors: string[]): SignMark {
  const rand = seeded(7 + c.field.width);
  const pts = bandPoints(c, c.band * 0.5, c.band * 0.9);
  const s = c.band * 0.22;
  const parts: string[] = [];
  const bounds: Rect[] = [];
  pts.forEach((p, i) => {
    const jx = (rand() - 0.5) * c.band * 0.5;
    const jy = (rand() - 0.5) * c.band * 0.5;
    const col = colors[i % colors.length];
    const cx = p.x + jx;
    const cy = p.y + jy;
    if (i % 3 === 0) parts.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(s * 0.55)}" fill="${col}"/>`);
    else parts.push(`<rect x="${n(cx - s / 2)}" y="${n(cy - s * 0.25)}" width="${n(s)}" height="${n(s * 0.5)}" fill="${col}" transform="rotate(${Math.round(rand() * 180)} ${n(cx)} ${n(cy)})"/>`);
    bounds.push(box(cx - s * 0.6, cy - s * 0.6, s * 1.2, s * 1.2));
  });
  return { on: "field", bounds, svg: parts.join("") };
}

/** String lights sagging along the top edge, inside the band. */
function lightsStrip(c: MarkContext, wire: string, colors: string[]): SignMark {
  const { x, width: w } = c.field;
  const top = c.field.y + c.band * 0.18;
  const sag = c.band * 0.32;
  const right = x + w - (c.edge === "right" ? c.depth : 0) - c.band * 0.4;
  const left = x + c.band * 0.4;
  const span = Math.max(c.band * 3, 60);
  const count = Math.max(2, Math.round((right - left) / span));
  const step = (right - left) / count;
  let d = `M${n(left)} ${n(top)}`;
  const bulbs: string[] = [];
  const bounds: Rect[] = [box(left - 1, top - 1, right - left + 2, sag + 2)];
  const br = Math.max(1.8, c.band * 0.14);
  for (let i = 0; i < count; i++) {
    const a = left + i * step;
    const b = a + step;
    d += `Q${n((a + b) / 2)} ${n(top + sag * 2)} ${n(b)} ${n(top)}`;
    for (const t of [0.3, 0.7]) {
      const bx = a + step * t;
      const by = top + sag * 2 * 2 * t * (1 - t) + br * 1.1;
      bulbs.push(`<ellipse cx="${n(bx)}" cy="${n(by)}" rx="${n(br * 0.75)}" ry="${n(br)}" fill="${colors[(2 * i + (t > 0.5 ? 1 : 0)) % colors.length]}"/>`);
      bounds.push(box(bx - br, by - br, 2 * br, 2 * br));
    }
  }
  return { on: "field", bounds, svg: `<path d="${d}" fill="none" stroke="${wire}" stroke-width="${n(Math.max(1, c.band * 0.05))}"/>${bulbs.join("")}` };
}

/** A fir garland along the top edge: needles either side of a bough, with berries. */
function firStrip(c: MarkContext, needle: string, dark: string, berry: string): SignMark {
  const { x, width: w } = c.field;
  const cy = c.field.y + c.band * 0.5;
  const len = c.band * 0.42;
  const right = x + w - (c.edge === "right" ? c.depth : 0) - c.band * 0.3 - len;
  const left = x + c.band * 0.3;
  const step = Math.max(2.5, c.band * 0.16);
  const strokes: string[] = [];
  const berries: string[] = [];
  let k = 0;
  for (let px = left; px <= right; px += step, k++) {
    const up = k % 2 ? -1 : 1;
    strokes.push(`M${n(px)} ${n(cy)}l${n(len * 0.5)} ${n(up * len * 0.8)}`);
    if (k % 9 === 4) berries.push(`<circle cx="${n(px)}" cy="${n(cy)}" r="${n(Math.max(1.5, c.band * 0.12))}"/>`);
  }
  return {
    on: "field",
    bounds: [box(left - 1, cy - len, right - left + len + 2, 2 * len)],
    svg:
      `<path d="M${n(left)} ${n(cy)}H${n(right)}" stroke="${dark}" stroke-width="${n(Math.max(1, c.band * 0.06))}"/>` +
      `<path d="${strokes.join("")}" fill="none" stroke="${needle}" stroke-width="${n(Math.max(0.8, c.band * 0.05))}" stroke-linecap="round"/>` +
      `<g fill="${berry}">${berries.join("")}</g>`,
  };
}

/**
 * A garland climbing the arch: leaves and blossoms along the outline, `band / 2` in from it. The
 * arch's radius is the shape's depth. Each leaf is its own bound, and leaves that would meet the
 * lockup or a text are left out, so a long name only thins the garland.
 */
function archVine(c: MarkContext, leafColor: string, stem: string, blossom: string): SignMark[] {
  const { x, y, width: w, height: h } = c.field;
  const i = c.band * 0.5;
  const r = Math.max(1, c.depth - i);
  const cxL = x + c.depth;
  const cxR = x + w - c.depth;
  const cy = y + c.depth;
  const drop = Math.min(h * 0.45, h - c.depth - c.band);
  const path = `M${n(x + i)} ${n(cy + drop)}V${n(cy)}A${n(r)} ${n(r)} 0 0 1 ${n(cxL)} ${n(y + i)}H${n(cxR)}A${n(r)} ${n(r)} 0 0 1 ${n(x + w - i)} ${n(cy)}V${n(cy + drop)}`;
  // Points along the path, with their direction.
  const pts: { px: number; py: number; a: number }[] = [];
  const step = Math.max(6, c.band * 0.55);
  for (let py = cy + drop; py > cy; py -= step) pts.push({ px: x + i, py, a: -Math.PI / 2 });
  const arcSteps = Math.max(3, Math.round((Math.PI * r) / 2 / step));
  for (let k = 0; k <= arcSteps; k++) {
    const t = Math.PI + (k / arcSteps) * (Math.PI / 2);
    pts.push({ px: cxL + r * Math.cos(t), py: cy + r * Math.sin(t), a: t + Math.PI / 2 });
  }
  for (let px = cxL + step; px < cxR; px += step) pts.push({ px, py: y + i, a: 0 });
  for (let k = 0; k <= arcSteps; k++) {
    const t = -Math.PI / 2 + (k / arcSteps) * (Math.PI / 2);
    pts.push({ px: cxR + r * Math.cos(t), py: cy + r * Math.sin(t), a: t + Math.PI / 2 });
  }
  for (let py = cy + step; py < cy + drop; py += step) pts.push({ px: x + w - i, py, a: Math.PI / 2 });
  const len = c.band * 0.62;
  const out: SignMark[] = [];
  const lw = Math.max(0.8, c.band * 0.05);
  const stemBounds: Rect[] = [
    box(x + i - lw, cy, 2 * lw, drop),
    box(x + i - lw, y + i - lw, w - 2 * i + 2 * lw, c.depth - i + lw),
    box(x + w - i - lw, cy, 2 * lw, drop),
  ];
  if (!stemBounds.some((b) => hits(b, c.obstacles, 2))) {
    out.push({ on: "field", bounds: stemBounds, svg: `<path d="${path}" fill="none" stroke="${stem}" stroke-width="${n(lw)}"/>` });
  }
  pts.forEach((p, k) => {
    const a = p.a + (k % 2 ? 0.7 : -0.7);
    const d = leaf(p.px, p.py, a, len, len * 0.32);
    const tx = p.px + Math.cos(a) * len;
    const ty = p.py + Math.sin(a) * len;
    const b = box(Math.min(p.px, tx) - len * 0.35, Math.min(p.py, ty) - len * 0.35, Math.abs(tx - p.px) + len * 0.7, Math.abs(ty - p.py) + len * 0.7);
    const clipped = box(Math.max(b.x, x), Math.max(b.y, y), 0, 0);
    clipped.width = Math.min(b.x + b.width, x + w) - clipped.x;
    clipped.height = Math.min(b.y + b.height, y + h) - clipped.y;
    if (hits(clipped, c.obstacles, 2)) return;
    const flower = k % 5 === 2 ? `<circle cx="${n(p.px)}" cy="${n(p.py)}" r="${n(len * 0.3)}" fill="${blossom}"/><circle cx="${n(p.px)}" cy="${n(p.py)}" r="${n(len * 0.11)}" fill="#D8B46A"/>` : "";
    out.push({ on: "field", bounds: [clipped], svg: `<path d="${d}" fill="${leafColor}"/>${flower}` });
  });
  return out;
}

/** Ruler ticks along the top edge. */
function tickStrip(c: MarkContext, color: string): SignMark {
  const { x, width: w } = c.field;
  const top = c.field.y + c.band * 0.25;
  const right = x + w - (c.edge === "right" ? c.depth : 0) - c.band * 0.5;
  const left = x + c.band * 0.5;
  const step = Math.max(4, c.band * 0.3);
  let d = "";
  let k = 0;
  for (let px = left; px <= right; px += step, k++) d += `M${n(px)} ${n(top)}v${n(c.band * (k % 5 === 0 ? 0.55 : 0.28))}`;
  return {
    on: "field",
    bounds: [box(left - 1, top - 1, right - left + 2, c.band * 0.55 + 2)],
    svg: `<path d="${d}" stroke="${color}" stroke-width="${n(Math.max(1, c.band * 0.05))}"/>`,
  };
}

/** The editorial masthead: a thick and a thin rule across the field just under the lockup. */
function masthead(c: MarkContext, lockup: Rect, color: string): SignMark {
  const { x, width: w } = c.field;
  const right = x + w - (c.edge === "right" ? c.depth : 0) - c.band * 0.6;
  const left = x + c.band * 0.6;
  const thick = Math.max(2, c.band * 0.09);
  const y0 = lockup.y + lockup.height + lockup.height * 0.3;
  const y1 = y0 + thick + Math.max(2, thick * 0.9);
  return {
    on: "field",
    bounds: [box(left, y0 - 0.5, right - left, y1 - y0 + 1.5)],
    svg:
      `<rect x="${n(left)}" y="${n(y0)}" width="${n(right - left)}" height="${n(thick)}" fill="${color}"/>` +
      `<rect x="${n(left)}" y="${n(y1)}" width="${n(right - left)}" height="${n(Math.max(0.8, thick * 0.35))}" fill="${color}"/>`,
  };
}

// ------------------------------------------------------------------------------------ motifs

type Motif = (b: Rect) => string;

function star4(cx: number, cy: number, r: number): string {
  const k = r * 0.22;
  return `M${n(cx)} ${n(cy - r)}L${n(cx + k)} ${n(cy - k)}L${n(cx + r)} ${n(cy)}L${n(cx + k)} ${n(cy + k)}L${n(cx)} ${n(cy + r)}L${n(cx - k)} ${n(cy + k)}L${n(cx - r)} ${n(cy)}L${n(cx - k)} ${n(cy - k)}Z`;
}

function star5(cx: number, cy: number, outer: number, inner: number, rot = -Math.PI / 2): string {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = rot + (i * Math.PI) / 5;
    d += `${i ? "L" : "M"}${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
  }
  return `${d}Z`;
}

function leaf(cx: number, cy: number, angle: number, len: number, wid: number): string {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const tx = cx + ca * len;
  const ty = cy + sa * len;
  const mx = (cx + tx) / 2;
  const my = (cy + ty) / 2;
  return `M${n(cx)} ${n(cy)}Q${n(mx - sa * wid)} ${n(my + ca * wid)} ${n(tx)} ${n(ty)}Q${n(mx + sa * wid)} ${n(my - ca * wid)} ${n(cx)} ${n(cy)}Z`;
}

/** A wax seal: an uneven pooled disc, its pressed ring and two linked gold wedding rings. */
const waxSeal: Motif = (b) => {
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const r = b.width * 0.46;
  let d = "";
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rr = r * (0.93 + 0.05 * Math.sin(i * 2.7) + 0.03 * Math.cos(i * 5.3));
    d += `${i ? "L" : "M"}${n(cx + rr * Math.cos(a))} ${n(cy + rr * Math.sin(a))}`;
  }
  return (
    `<path d="${d}Z" fill="#7A1F2B"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.64)}" fill="#651823"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.58)}" fill="none" stroke="#9E3C49" stroke-width="${n(r * 0.05)}"/>` +
    `<path d="M${n(cx - r * 0.55)} ${n(cy - r * 0.45)}A${n(r * 0.72)} ${n(r * 0.72)} 0 0 1 ${n(cx + r * 0.2)} ${n(cy - r * 0.7)}" fill="none" stroke="#B4535F" stroke-opacity=".7" stroke-width="${n(r * 0.06)}" stroke-linecap="round"/>` +
    weddingRings(cx, cy, r * 0.25, "#D8B46A")
  );
};

/**
 * Two linked wedding rings, pressed in gold: each ring a stroked circle, the left one redrawn over
 * the right at the top so they read as interlocked rather than overlapping.
 */
function weddingRings(cx: number, cy: number, rr: number, color: string): string {
  const w = n(rr * 0.24);
  const lx = cx - rr * 0.55;
  const rx = cx + rr * 0.55;
  const y = cy;
  // The left ring's upper arc, from its rightmost point over the top to its leftmost point.
  const over = `M${n(lx + rr)} ${n(y)}A${n(rr)} ${n(rr)} 0 0 0 ${n(lx - rr)} ${n(y)}`;
  return (
    `<circle cx="${n(lx)}" cy="${n(y)}" r="${n(rr)}" fill="none" stroke="${color}" stroke-width="${w}"/>` +
    `<circle cx="${n(rx)}" cy="${n(y)}" r="${n(rr)}" fill="none" stroke="${color}" stroke-width="${w}"/>` +
    // A wax-coloured gap, then the left ring's arc again, so it passes over the right ring there.
    `<path d="${over}" fill="none" stroke="#651823" stroke-width="${n(rr * 0.42)}"/>` +
    `<path d="${over}" fill="none" stroke="${color}" stroke-width="${w}"/>`
  );
}

/** A tied ribbon bow. */
const bow: Motif = (b) => {
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height * 0.36;
  const s = b.width;
  const loop = (dir: number) =>
    `M${n(cx)} ${n(cy)}C${n(cx + dir * s * 0.2)} ${n(cy - s * 0.32)} ${n(cx + dir * s * 0.5)} ${n(cy - s * 0.2)} ${n(cx + dir * s * 0.44)} ${n(cy + s * 0.02)}C${n(cx + dir * s * 0.38)} ${n(cy + s * 0.18)} ${n(cx + dir * s * 0.14)} ${n(cy + s * 0.1)} ${n(cx)} ${n(cy)}Z`;
  const tail = (dir: number) =>
    `M${n(cx)} ${n(cy)}L${n(cx + dir * s * 0.12)} ${n(cy + s * 0.56)}L${n(cx + dir * s * 0.2)} ${n(cy + s * 0.5)}L${n(cx + dir * s * 0.27)} ${n(cy + s * 0.6)}L${n(cx + dir * s * 0.08)} ${n(cy)}Z`;
  return (
    `<path d="${tail(-1)}${tail(1)}" fill="#E7A9BA" stroke="#B9788A" stroke-width="${n(s * 0.012)}"/>` +
    `<path d="${loop(-1)}${loop(1)}" fill="#F2C6D2" stroke="#B9788A" stroke-width="${n(s * 0.014)}"/>` +
    `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(s * 0.07)}" ry="${n(s * 0.085)}" fill="#E7A9BA" stroke="#B9788A" stroke-width="${n(s * 0.014)}"/>`
  );
};

function balloon(cx: number, cy: number, rx: number, ry: number, color: string, knotTo: [number, number] | null, stringColor: string): string {
  return (
    (knotTo ? `<path d="M${n(cx)} ${n(cy + ry)}Q${n(cx + rx * 0.4)} ${n((cy + ry + knotTo[1]) / 2)} ${n(knotTo[0])} ${n(knotTo[1])}" fill="none" stroke="${stringColor}" stroke-width="${n(Math.max(0.8, rx * 0.04))}"/>` : "") +
    `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${color}"/>` +
    `<path d="M${n(cx - rx * 0.14)} ${n(cy + ry * 1.08)}L${n(cx + rx * 0.14)} ${n(cy + ry * 1.08)}L${n(cx)} ${n(cy + ry * 0.96)}Z" fill="${color}"/>` +
    `<ellipse cx="${n(cx - rx * 0.38)} " cy="${n(cy - ry * 0.4)}" rx="${n(rx * 0.16)}" ry="${n(ry * 0.26)}" fill="#FFFFFF" fill-opacity=".55" transform="rotate(-25 ${n(cx - rx * 0.38)} ${n(cy - ry * 0.4)})"/>`
  );
}

/** Three balloons on gathered strings. */
const balloonCluster: Motif = (b) => {
  const s = b.width;
  const gather: [number, number] = [b.x + s * 0.5, b.y + b.height * 0.98];
  return (
    balloon(b.x + s * 0.3, b.y + s * 0.3, s * 0.18, s * 0.22, "#E85D75", gather, "#F4E9D8") +
    balloon(b.x + s * 0.72, b.y + s * 0.28, s * 0.18, s * 0.22, "#7FD1C7", gather, "#F4E9D8") +
    balloon(b.x + s * 0.5, b.y + s * 0.22, s * 0.2, s * 0.24, "#F6C343", gather, "#F4E9D8")
  );
};

/** A four-point gold star with two small companions. */
function starburst(color: string): Motif {
  return (b) => {
    const s = b.width;
    return (
      `<path d="${star4(b.x + s * 0.6, b.y + s * 0.4, s * 0.34)}${star4(b.x + s * 0.24, b.y + s * 0.2, s * 0.12)}${star4(b.x + s * 0.84, b.y + s * 0.82, s * 0.1)}" fill="${color}"/>` +
      `<circle cx="${n(b.x + s * 0.6)}" cy="${n(b.y + s * 0.4)}" r="${n(s * 0.44)}" fill="none" stroke="${color}" stroke-opacity=".5" stroke-width="${n(Math.max(0.8, s * 0.008))}"/>`
    );
  };
}

/** A parol: a five-point lantern star in its ring, with rays and two tassels. */
const parol: Motif = (b) => {
  const s = b.width;
  const cx = b.x + s / 2;
  const cy = b.y + s * 0.4;
  const R = s * 0.3;
  const rays: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    rays.push(`M${n(cx + Math.cos(a) * R * 1.12)} ${n(cy + Math.sin(a) * R * 1.12)}L${n(cx + Math.cos(a) * R * 1.32)} ${n(cy + Math.sin(a) * R * 1.32)}`);
  }
  const tassel = (dx: number) => {
    const x0 = cx + dx * R * 0.55;
    const y0 = cy + R * 0.85;
    return `<path d="M${n(x0)} ${n(y0)}V${n(b.y + b.height * 0.92)}" stroke="#F6C343" stroke-width="${n(s * 0.012)}"/><circle cx="${n(x0)}" cy="${n(b.y + b.height * 0.94)}" r="${n(s * 0.03)}" fill="#E85D75"/>`;
  };
  return (
    tassel(-1) +
    tassel(1) +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(R * 1.0)}" fill="none" stroke="#F6C343" stroke-width="${n(s * 0.02)}"/>` +
    `<path d="${star5(cx, cy, R * 0.98, R * 0.42)}" fill="#F6C343"/>` +
    `<path d="${star5(cx, cy, R * 0.6, R * 0.26)}" fill="#E85D75"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(R * 0.14)}" fill="#FFF4D2"/>` +
    `<path d="${rays.join("")}" stroke="#F6C343" stroke-width="${n(s * 0.014)}" stroke-linecap="round"/>`
  );
};

function hollyLeaf(cx: number, cy: number, angle: number, len: number): string {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const w = len * 0.28;
  const pts: [number, number][] = [];
  const spikes = 4;
  for (let i = 0; i <= spikes; i++) {
    const t = i / spikes;
    const half = Math.sin(Math.PI * t) * w;
    pts.push([t * len, -(half + (i % 2 ? w * 0.3 : 0))]);
  }
  for (let i = spikes; i >= 0; i--) {
    const t = i / spikes;
    const half = Math.sin(Math.PI * t) * w;
    pts.push([t * len, half + (i % 2 ? w * 0.3 : 0)]);
  }
  return `M${pts.map(([u, v]) => `${n(cx + u * ca - v * sa)} ${n(cy + u * sa + v * ca)}`).join("L")}Z`;
}

/** Two holly leaves and three berries. */
const holly: Motif = (b) => {
  const s = b.width;
  const cx = b.x + s * 0.5;
  const cy = b.y + s * 0.5;
  return (
    `<path d="${hollyLeaf(cx, cy, Math.PI * 1.15, s * 0.46)}${hollyLeaf(cx, cy, -Math.PI * 0.15, s * 0.46)}${hollyLeaf(cx, cy, Math.PI * 0.5, s * 0.36)}" fill="#3E7A4F" stroke="#2A5A39" stroke-width="${n(s * 0.012)}"/>` +
    `<g fill="#C4302B"><circle cx="${n(cx - s * 0.06)}" cy="${n(cy - s * 0.04)}" r="${n(s * 0.07)}"/><circle cx="${n(cx + s * 0.08)}" cy="${n(cy - s * 0.06)}" r="${n(s * 0.065)}"/><circle cx="${n(cx + s * 0.01)}" cy="${n(cy + s * 0.08)}" r="${n(s * 0.065)}"/></g>` +
    `<g fill="#FFFFFF" fill-opacity=".5"><circle cx="${n(cx - s * 0.08)}" cy="${n(cy - s * 0.065)}" r="${n(s * 0.018)}"/><circle cx="${n(cx + s * 0.06)}" cy="${n(cy - s * 0.08)}" r="${n(s * 0.017)}"/></g>`
  );
};

function taperAt(cx: number, base: number, h: number, w: number, outline: string | null): string {
  const top = base - h;
  return (
    `<circle cx="${n(cx)}" cy="${n(top - w * 1.1)}" r="${n(w * 1.5)}" fill="#F6C343" fill-opacity=".18"/>` +
    `<circle cx="${n(cx)}" cy="${n(top - w * 1.1)}" r="${n(w * 0.9)}" fill="#F6C343" fill-opacity=".22"/>` +
    `<rect x="${n(cx - w / 2)}" y="${n(top)}" width="${n(w)}" height="${n(h)}" rx="${n(w * 0.12)}" fill="#F4ECDD"${outline ? ` stroke="${outline}" stroke-width="${n(Math.max(0.8, w * 0.06))}"` : ""}/>` +
    `<path d="M${n(cx)} ${n(top - w * 1.9)}C${n(cx + w * 0.5)} ${n(top - w * 1.1)} ${n(cx + w * 0.32)} ${n(top - w * 0.2)} ${n(cx)} ${n(top - w * 0.15)}C${n(cx - w * 0.32)} ${n(top - w * 0.2)} ${n(cx - w * 0.5)} ${n(top - w * 1.1)} ${n(cx)} ${n(top - w * 1.9)}Z" fill="#F6C343"/>` +
    `<path d="M${n(cx - w * 1.2)} ${n(base)}H${n(cx + w * 1.2)}L${n(cx + w * 0.8)} ${n(base + w * 0.5)}H${n(cx - w * 0.8)}Z" fill="#C9A45C"/>`
  );
}

/** Two lit tapers of different heights. */
const tapers: Motif = (b) => {
  const s = b.width;
  const base = b.y + b.height * 0.9;
  return taperAt(b.x + s * 0.4, base, b.height * 0.5, s * 0.11, null) + taperAt(b.x + s * 0.7, base, b.height * 0.36, s * 0.11, null);
};

/** An art-deco fan from the corner: alternating wedges and arcs. */
function fan(color: string): Motif {
  return (b) => {
    const s = b.width;
    const ox = b.x + s;
    const oy = b.y;
    const R = s * 0.96;
    const parts: string[] = [];
    const wedges = 7;
    for (let i = 0; i < wedges; i++) {
      if (i % 2) continue;
      const a0 = Math.PI / 2 + (i * Math.PI) / 2 / wedges;
      const a1 = Math.PI / 2 + ((i + 1) * Math.PI) / 2 / wedges;
      parts.push(`M${n(ox)} ${n(oy)}L${n(ox + R * Math.cos(a0))} ${n(oy + R * Math.sin(a0))}A${n(R)} ${n(R)} 0 0 1 ${n(ox + R * Math.cos(a1))} ${n(oy + R * Math.sin(a1))}Z`);
    }
    const arc = (r: number) => `M${n(ox)} ${n(oy + r)}A${n(r)} ${n(r)} 0 0 1 ${n(ox - r)} ${n(oy)}`;
    return (
      `<path d="${parts.join("")}" fill="${color}" fill-opacity=".85"/>` +
      `<path d="${arc(R * 1.0)}${arc(R * 0.62)}${arc(R * 0.3)}" fill="none" stroke="${color}" stroke-width="${n(Math.max(1, s * 0.014))}"/>`
    );
  };
}

/** A vermilion block with white ruler ticks: the conference badge's colour field. */
const block: Motif = (b) => {
  const s = b.width;
  const x0 = b.x + s * 0.3;
  const y0 = b.y;
  const w = s * 0.7;
  const h = s * 0.42;
  let ticks = "";
  for (let k = 0; k < 8; k++) ticks += `M${n(x0 + w * 0.1 + k * w * 0.11)} ${n(y0 + h * 0.62)}v${n(h * (k % 4 === 0 ? 0.28 : 0.16))}`;
  return (
    `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="#E0482B"/>` +
    `<rect x="${n(x0 + w * 0.1)}" y="${n(y0 + h * 0.2)}" width="${n(w * 0.34)}" height="${n(h * 0.14)}" fill="#FFFFFF"/>` +
    `<path d="${ticks}" stroke="#FFFFFF" stroke-width="${n(Math.max(1, s * 0.012))}"/>` +
    `<rect x="${n(b.x + s * 0.3)}" y="${n(y0 + h + s * 0.06)}" width="${n(s * 0.18)}" height="${n(s * 0.18)}" fill="#F4F1E8"/>`
  );
};

/** Ascending bars and a trend line with points: the annual report's chart. */
function chart(bar: string, line: string): Motif {
  return (b) => {
    const s = b.width;
    const base = b.y + s * 0.86;
    const heights = [0.3, 0.42, 0.38, 0.58, 0.72];
    const bw = s * 0.12;
    const bars = heights.map((h, i) => `<rect x="${n(b.x + s * 0.1 + i * s * 0.17)}" y="${n(base - h * s)}" width="${n(bw)}" height="${n(h * s)}" fill="${bar}" fill-opacity="${0.35 + i * 0.13}"/>`);
    const pts = heights.map((h, i) => [b.x + s * 0.1 + i * s * 0.17 + bw / 2, base - h * s - s * 0.1]);
    return (
      bars.join("") +
      `<path d="M${n(b.x + s * 0.04)} ${n(base)}H${n(b.x + s * 0.98)}" stroke="${line}" stroke-width="${n(Math.max(1, s * 0.008))}"/>` +
      `<path d="M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}" fill="none" stroke="${line}" stroke-width="${n(Math.max(1, s * 0.016))}"/>` +
      pts.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(s * 0.022)}" fill="${line}"/>`).join("")
    );
  };
}

// ------------------------------------------------------------------------------------ scan columns

type Column = (b: Rect) => string;

function doubleRuleColumn(color: string, ornament: "diamond" | "star"): Column {
  return (b) => {
    const cx = b.x + b.width / 2;
    const r = Math.min(14, b.width * 0.12);
    const mid = b.y + b.height / 2;
    const gap = r * 1.6;
    const line = (dx: number) => `M${n(cx + dx)} ${n(b.y)}V${n(mid - gap)}M${n(cx + dx)} ${n(mid + gap)}V${n(b.y + b.height)}`;
    const mark = ornament === "diamond" ? `M${n(cx)} ${n(mid - r)}L${n(cx + r)} ${n(mid)}L${n(cx)} ${n(mid + r)}L${n(cx - r)} ${n(mid)}Z` : star4(cx, mid, r * 1.3);
    return `<path d="${line(-4)}${line(4)}" stroke="${color}" stroke-width="1.5" fill="none"/><path d="${mark}" fill="${color}"/>`;
  };
}

const vineColumn: Column = (b) => {
  const cx = b.x + b.width / 2;
  const len = Math.min(26, b.width * 0.2);
  let leaves = "";
  let d = `M${n(cx)} ${n(b.y)}`;
  const steps = 10;
  for (let i = 0; i < steps; i++) {
    const y0 = b.y + (i * b.height) / steps;
    const y1 = b.y + ((i + 1) * b.height) / steps;
    d += `Q${n(cx + (i % 2 ? 14 : -14))} ${n((y0 + y1) / 2)} ${n(cx)} ${n(y1)}`;
    leaves += leaf(cx, (y0 + y1) / 2, i % 2 ? -0.5 : Math.PI + 0.5, len, len * 0.32);
  }
  return `<path d="${d}" fill="none" stroke="#6E8F6B" stroke-width="1.6"/><path d="${leaves}" fill="#8BAA86"/>`;
};

const editorialColumn: Column = (b) => {
  const cx = b.x + b.width / 2;
  return `<rect x="${n(cx - 6)}" y="${n(b.y)}" width="6" height="${n(b.height)}" fill="#15141A"/><rect x="${n(cx + 4)}" y="${n(b.y)}" width="1.5" height="${n(b.height)}" fill="#15141A"/>`;
};

const drageeColumn: Column = (b) => {
  const cx = b.x + b.width / 2;
  let dots = "";
  const count = 16;
  for (let i = 0; i < count; i++) {
    const y = b.y + 10 + (i * (b.height - 20)) / (count - 1);
    const x = cx + Math.sin(i * 0.9) * b.width * 0.18;
    const r = 5 + (i % 3) * 2;
    dots += `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="#F3DDE3" stroke="#C99AA7" stroke-width="1.2"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.3)}" r="${n(r * 0.3)}" fill="#FFFFFF"/>`;
  }
  return dots;
};

const balloonColumn: Column = (b) => {
  const cx = b.x + b.width / 2;
  const rx = Math.min(42, b.width * 0.3);
  const anchor: [number, number] = [cx, b.y + b.height];
  const rand = seeded(11);
  let confetti = "";
  const colors = ["#E85D75", "#7FD1C7", "#F6C343"];
  for (let i = 0; i < 12; i++) {
    const x = b.x + 12 + rand() * (b.width - 24);
    const y = b.y + b.height * 0.42 + rand() * b.height * 0.5;
    confetti += `<rect x="${n(x)}" y="${n(y)}" width="9" height="4" fill="${colors[i % 3]}" transform="rotate(${Math.round(rand() * 180)} ${n(x)} ${n(y)})"/>`;
  }
  return confetti + balloon(cx, b.y + rx * 1.3, rx, rx * 1.22, "#E85D75", anchor, "#B9A58A");
};

const parolColumn: Column = (b) => {
  const s = Math.min(b.width, 130);
  const top = b.y + 20;
  return `<path d="M${n(b.x + b.width / 2)} ${n(b.y)}V${n(top + s * 0.1)}" stroke="#B98A3A" stroke-width="1.5"/>` + parol({ x: b.x + (b.width - s) / 2, y: top, width: s, height: s * 1.3 });
};

const firColumn: Column = (b) => {
  const cx = b.x + b.width / 2;
  let needles = "";
  const step = 7;
  for (let y = b.y + 4, k = 0; y < b.y + b.height - 4; y += step, k++) {
    const l = 16 + Math.sin(k * 0.4) * 4;
    needles += `M${n(cx)} ${n(y)}l${n(-l)} ${n(-l * 0.5)}M${n(cx)} ${n(y)}l${n(l)} ${n(-l * 0.5)}`;
  }
  const berries = [0.2, 0.5, 0.8].map((t) => `<circle cx="${n(cx)}" cy="${n(b.y + b.height * t)}" r="6" fill="#C4302B"/>`).join("");
  return `<path d="M${n(cx)} ${n(b.y)}V${n(b.y + b.height)}" stroke="#2E5E3C" stroke-width="2"/><path d="${needles}" stroke="#3E7A4F" stroke-width="1.6" stroke-linecap="round" fill="none"/>${berries}`;
};

const taperColumn: Column = (b) => {
  const cx = b.x + b.width / 2;
  const w = Math.min(26, b.width * 0.18);
  return taperAt(cx, b.y + b.height - w, b.height * 0.55, w, "#B98A3A");
};

const decoColumn: Column = (b) => {
  const cx = b.x + b.width / 2;
  let chevrons = "";
  for (let i = 0; i < 6; i++) {
    const y = b.y + b.height * 0.36 + i * 18;
    chevrons += `M${n(cx - 18)} ${n(y)}L${n(cx)} ${n(y + 10)}L${n(cx + 18)} ${n(y)}`;
  }
  return (
    `<path d="M${n(cx - 8)} ${n(b.y)}V${n(b.y + b.height)}M${n(cx + 8)} ${n(b.y)}V${n(b.y + b.height)}" stroke="#A88440" stroke-width="1.5"/>` +
    `<path d="${chevrons}" stroke="#A88440" stroke-width="2" fill="none"/>` +
    `<path d="M${n(cx)} ${n(b.y + b.height * 0.2)}l14 14l-14 14l-14 -14Z" fill="#A88440"/>`
  );
};

const rulerColumn: Column = (b) => {
  const x0 = b.x + b.width * 0.3;
  let d = `M${n(x0)} ${n(b.y)}V${n(b.y + b.height)}`;
  let k = 0;
  for (let y = b.y; y <= b.y + b.height; y += 12, k++) d += `M${n(x0)} ${n(y)}h${k % 5 === 0 ? 34 : 16}`;
  return `<path d="${d}" stroke="#111111" stroke-width="1.6"/><rect x="${n(x0 + 46)}" y="${n(b.y)}" width="26" height="26" fill="#E0482B"/>`;
};

const axisColumn: Column = (b) => {
  const x0 = b.x + b.width * 0.35;
  let d = `M${n(x0)} ${n(b.y)}V${n(b.y + b.height)}`;
  for (let y = b.y; y <= b.y + b.height; y += 60) d += `M${n(x0 - 8)} ${n(y)}h8`;
  const pts: string[] = [];
  for (let i = 0; i <= 8; i++) pts.push(`${n(x0 + 18 + Math.sin(i * 0.7) * 22 + i * 5)} ${n(b.y + b.height - (i * b.height) / 8)}`);
  return `<path d="${d}" stroke="#10282B" stroke-width="1.4"/><path d="M${pts.join("L")}" fill="none" stroke="#B9744A" stroke-width="2"/>`;
};

// ------------------------------------------------------------------------------------ designs

type DesignMarks = {
  /** Edge-band marks. */
  edge?: (c: MarkContext, lockup: Rect) => SignMark[];
  /**
   * The corner motif and its size as a fraction of the field's short side. A centred design draws
   * it in both top corners unless `single`.
   */
  corner?: { motif: Motif; size: number; single?: boolean };
  /** The poster's scan-side column. */
  column?: Column;
};

const GOLD = "#C9A45C";

const DESIGNS: Record<SignMarkStyle, DesignMarks> = {
  invitation: {
    edge: (c) => [edgeRules(c, [0.38, 0.62], Math.max(1, c.band * 0.04), GOLD)],
    corner: { motif: waxSeal, size: 0.2, single: true },
    column: doubleRuleColumn("#B08A3E", "diamond"),
  },
  botanical: {
    edge: (c) => archVine(c, "#9DB89A", "#7F9E7B", "#F3E6D8"),
    column: vineColumn,
  },
  editorial: {
    edge: (c, lockup) => [masthead(c, lockup, "#FFFFFF")],
    column: editorialColumn,
  },
  patisserie: {
    edge: (c) => [pearlStrip(c, "#F4E3E8", "#FFFFFF")],
    corner: { motif: bow, size: 0.22 },
    column: drageeColumn,
  },
  balloon: {
    edge: (c) => [confettiStrip(c, ["#F6C343", "#E85D75", "#7FD1C7", "#FFFFFF"])],
    corner: { motif: balloonCluster, size: 0.26 },
    column: balloonColumn,
  },
  milestone: {
    edge: (c) => [edgeRules(c, [0.95, 1.2], Math.max(1, c.band * 0.05), GOLD)],
    corner: { motif: starburst("#D8B46A"), size: 0.18 },
    column: doubleRuleColumn("#A88440", "star"),
  },
  parol: {
    edge: (c) => [lightsStrip(c, "#6B6F86", ["#F6C343", "#E85D75", "#7FD1C7", "#F4F1E8"])],
    corner: { motif: parol, size: 0.26 },
    column: parolColumn,
  },
  evergreen: {
    edge: (c) => [firStrip(c, "#4E8F5E", "#2E5E3C", "#D64A3F")],
    corner: { motif: holly, size: 0.2 },
    column: firColumn,
  },
  nochebuena: {
    edge: (c) => [edgeRules(c, [0.5], Math.max(1, c.band * 0.05), GOLD)],
    corner: { motif: tapers, size: 0.24 },
    column: taperColumn,
  },
  gala: {
    edge: (c) => [edgeRules(c, [0.35, 0.6], Math.max(1, c.band * 0.04), GOLD, 1, true)],
    corner: { motif: fan(GOLD), size: 0.24 },
    column: decoColumn,
  },
  conference: {
    edge: (c) => [tickStrip(c, "#F4F1E8")],
    corner: { motif: block, size: 0.24 },
    column: rulerColumn,
  },
  report: {
    edge: (c) => [edgeRules(c, [0.45, 0.6], Math.max(0.8, c.band * 0.025), "#DB9668", 0.8)],
    corner: { motif: chart("#DB9668", "#E9F1EF"), size: 0.24 },
    column: axisColumn,
  },
};

/** Where a corner motif of side `s` goes: inside the field's band and the safe area. */
function cornerBoxes(c: MarkContext, s: number, pair: boolean): Rect[] {
  const right = Math.min(c.field.x + c.field.width - (c.edge === "right" ? c.depth : 0) - c.band, c.safe.x + c.safe.width) - s;
  const top = Math.max(c.field.y + c.band, c.safe.y);
  const left = Math.max(c.field.x + c.band, c.safe.x);
  const out = [box(right, top, s, s)];
  if (pair) out.push(box(left, top, s, s));
  return out.filter((b) => b.x >= c.field.x + c.band - 1e-6 && b.y + b.height <= c.field.y + c.field.height - c.depth - c.band);
}

/**
 * Every mark a design draws on this sign. `lockup` is separate from `obstacles` only because the
 * editorial masthead hangs from it.
 */
export function signMarks(style: SignMarkStyle, c: MarkContext, lockup: Rect): SignMark[] {
  const d = DESIGNS[style];
  const marks: SignMark[] = [];
  if (d.edge) {
    for (const m of d.edge(c, lockup)) if (!m.bounds.some((b) => hits(b, c.obstacles, 2))) marks.push(m);
  }
  if (d.corner) {
    const short = Math.min(c.field.width - (c.edge === "right" ? c.depth : 0), c.field.height - (c.edge === "bottom" ? c.depth : 0));
    for (const scale of [1, 0.75, 0.55]) {
      const s = Math.round(short * d.corner.size * scale);
      const boxes = cornerBoxes(c, s, c.centred && !d.corner.single);
      if (!boxes.length || boxes.some((b) => hits(b, c.obstacles, 8))) continue;
      for (const [i, b] of boxes.entries()) {
        const svg = d.corner.motif(b);
        marks.push({ on: "field", bounds: [b], svg: i ? mirrored(svg, b) : svg });
      }
      break;
    }
  }
  if (d.column && c.format === "poster") {
    const bracketLeft = Math.min(...c.brackets.map((b) => b.x));
    const bracketRight = Math.max(...c.brackets.map((b) => b.x + b.width));
    const gap = 24;
    const width = bracketLeft - gap - c.safe.x;
    if (width > 60) {
      const y = c.plate.y + 20;
      const height = c.plate.height - 40;
      const left = box(c.safe.x, y, width, height);
      const right = box(bracketRight + gap, y, c.safe.x + c.safe.width - bracketRight - gap, height);
      if (![left, right].some((b) => hits(b, c.obstacles, 8))) {
        marks.push({ on: "scan", bounds: [left], svg: d.column(left) });
        marks.push({ on: "scan", bounds: [right], svg: mirrored(d.column(right), right) });
      }
    }
  }
  return marks;
}
