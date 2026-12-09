/*
 * The Romantic botanical collection's line-art florals (D34), drawn procedurally and seeded, so
 * every render of a style is identical. Every element carries a bounding circle, and `compose()`
 * drops any element whose circle touches a keep-out zone (a photo, a text block): "florals never
 * over a photo" is geometry, the way signage-layout.ts holds the QR quiet zone.
 *
 * Colours: the blooms come from the event's accent (wash and line), the foliage from a fixed sage
 * set that belongs to the collection's drawing (decoration only, never text). Placeholder art: an
 * illustrator's set would replace these shapes (design-direction.md → "Wedding collections").
 */
import { mix, rng } from "./wedding-kit";

const r1 = (n: number) => Math.round(n * 10) / 10;

export type El = { svg: string; x: number; y: number; r: number };
export type Keep = { kind: "rect"; x: number; y: number; w: number; h: number; pad?: number } | { kind: "circle"; cx: number; cy: number; r: number; pad?: number };

export type FloraColours = {
  leaf: string;
  leafWash: string;
  eucalyptusWash: string;
  rose: string;
  roseWash: string;
  blossom: string;
  berry: string;
  heart: string;
  butter: string;
  lilac: string;
  fern: string;
  fernStem: string;
  vein: string;
};

/** The collection's flora colours for an accent (blooms) on a paper (foliage is fixed sage). */
export function floraColours(accentBase: string, paper: string): FloraColours {
  return {
    leaf: "#4F6248",
    leafWash: "#A9BA99",
    eucalyptusWash: "#B9C6B4",
    rose: mix(accentBase, "#000000", 0.28),
    roseWash: mix(accentBase, "#FFFFFF", 0.58),
    blossom: mix(mix(accentBase, "#FFFFFF", 0.78), paper, 0.3),
    berry: mix(accentBase, "#FFFFFF", 0.42),
    heart: "#C99A55",
    butter: "#E8D59A",
    lilac: "#C9B6CF",
    fern: "#8FA27E",
    fernStem: "#6F8160",
    vein: "#7B5A4A",
  };
}


function hits(e: El, k: Keep): boolean {
  if (k.kind === "circle") return Math.hypot(e.x - k.cx, e.y - k.cy) < e.r + k.r + (k.pad ?? 6);
  const p = k.pad ?? 6;
  const nx = Math.max(k.x - p, Math.min(e.x, k.x + k.w + p));
  const ny = Math.max(k.y - p, Math.min(e.y, k.y + k.h + p));
  return Math.hypot(e.x - nx, e.y - ny) < e.r;
}

/** Elements that clear every keep-out, as one SVG string. */
export function compose(els: El[], keep: Keep[]): string {
  return els.filter((e) => !keep.some((k) => hits(e, k))).map((e) => e.svg).join("");
}


/** The drawing functions, closed over one event's flora colours. */
export function flora(B: FloraColours) {
  const deg = (a: number) => (a * Math.PI) / 180;

  /** One leaf from (x,y) pointing at angle a (deg): wash fill offset, line outline, midrib. */
  function leaf(x: number, y: number, a: number, len: number, wid = len * 0.38, col = B.leaf, wash = B.leafWash): El {
    const d = `M0 0Q${r1(len * 0.42)} ${r1(-wid)} ${r1(len)} 0Q${r1(len * 0.48)} ${r1(wid)} 0 0Z`;
    const svg =
      `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})">` +
      `<path d="${d}" fill="${wash}" fill-opacity=".55" transform="translate(${r1(len * 0.06)} ${r1(wid * 0.25)})"/>` +
      `<path d="${d}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M${r1(len * 0.08)} 0Q${r1(len * 0.5)} ${r1(-wid * 0.12)} ${r1(len * 0.86)} 0" fill="none" stroke="${col}" stroke-width="1.3"/></g>`;
    return { svg, x: x + Math.cos(deg(a)) * len * 0.5, y: y + Math.sin(deg(a)) * len * 0.5, r: len * 0.55 };
  }

  /** A curved stem with alternating leaves, tapering to the tip. */
  function sprig(x: number, y: number, a: number, len: number, leaves = 7, leafLen = 46, bend = 0.25, seed = 1): El[] {
    const r = rng(seed);
    const ex = x + Math.cos(deg(a)) * len, ey = y + Math.sin(deg(a)) * len;
    const nx = -Math.sin(deg(a)), ny = Math.cos(deg(a));
    const cx = (x + ex) / 2 + nx * len * bend, cy = (y + ey) / 2 + ny * len * bend;
    const at = (t: number) => ({
      x: (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx + t * t * ex,
      y: (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy + t * t * ey,
      a: (Math.atan2(2 * (1 - t) * (cy - y) + 2 * t * (ey - cy), 2 * (1 - t) * (cx - x) + 2 * t * (ex - cx)) * 180) / Math.PI,
    });
    const out: El[] = [];
    // the stem, split into short segments so the keep-out can trim it piecewise
    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i / segs), p1 = at((i + 1) / segs);
      out.push({ svg: `<path d="M${r1(p0.x)} ${r1(p0.y)}L${r1(p1.x)} ${r1(p1.y)}" stroke="${B.leaf}" stroke-width="${r1(2.6 - (i / segs) * 1.2)}" stroke-linecap="round" fill="none"/>`, x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2, r: Math.hypot(p1.x - p0.x, p1.y - p0.y) / 2 + 2 });
    }
    for (let i = 0; i < leaves; i++) {
      const t = 0.14 + (i / leaves) * 0.8;
      const p = at(t);
      const side = i % 2 ? 1 : -1;
      const L = leafLen * (1 - t * 0.45) * (0.85 + r() * 0.3);
      out.push(leaf(p.x, p.y, p.a + side * (38 + r() * 14), L));
    }
    const tip = at(1);
    out.push(leaf(tip.x, tip.y, tip.a, leafLen * 0.5));
    return out;
  }

  /** Eucalyptus: a stem with paired round leaves. */
  function eucalyptus(x: number, y: number, a: number, len: number, seed = 2): El[] {
    const r = rng(seed);
    const out: El[] = [];
    const n = 6;
    const ex = x + Math.cos(deg(a)) * len, ey = y + Math.sin(deg(a)) * len;
    out.push({ svg: `<path d="M${r1(x)} ${r1(y)}L${r1(ex)} ${r1(ey)}" stroke="${B.leaf}" stroke-width="2" fill="none"/>`, x: (x + ex) / 2, y: (y + ey) / 2, r: len / 2 });
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 0.6);
      const px = x + (ex - x) * t, py = y + (ey - y) * t;
      const rad = 20 * (1 - t * 0.5) * (0.9 + r() * 0.2);
      for (const s of [-1, 1]) {
        const ox = px + Math.cos(deg(a + s * 90)) * rad * 0.9, oy = py + Math.sin(deg(a + s * 90)) * rad * 0.9;
        out.push({ svg: `<circle cx="${r1(ox + 2)}" cy="${r1(oy + 2)}" r="${r1(rad)}" fill="${B.eucalyptusWash}" fill-opacity=".6"/><circle cx="${r1(ox)}" cy="${r1(oy)}" r="${r1(rad)}" fill="none" stroke="${B.leaf}" stroke-width="1.8"/>`, x: ox, y: oy, r: rad + 2 });
      }
    }
    return out;
  }

  /** An open garden rose in line: scalloped outer petals, cupped middle, a folded bud heart. */
  function rose(cx: number, cy: number, R: number, rot = 0, wash = B.roseWash, line = B.rose): El {
    const P = (a: number, rr: number) => `${r1(cx + Math.cos(deg(a + rot)) * rr)} ${r1(cy + Math.sin(deg(a + rot)) * rr)}`;
    let d = "";
    // outer ring: six scalloped petals
    for (let i = 0; i < 6; i++) {
      const a0 = i * 60 - 4, a1 = a0 + 68;
      d += `M${P(a0, R * 0.7)}C${P(a0 + 8, R * 1.08)} ${P(a1 - 8, R * 1.08)} ${P(a1, R * 0.7)}`;
    }
    // middle: four cupped petals, offset
    for (let i = 0; i < 4; i++) {
      const a0 = i * 90 + 25, a1 = a0 + 100;
      d += `M${P(a0, R * 0.42)}C${P(a0 + 10, R * 0.78)} ${P(a1 - 10, R * 0.78)} ${P(a1, R * 0.42)}`;
    }
    // heart: an open spiral of furled petals
    for (let k = 0; k <= 30; k++) {
      const t = k / 30;
      d += `${k ? "L" : "M"}${P(t * 330, R * (0.1 + t * 0.28))}`;
    }
    const svg =
      `<circle cx="${r1(cx + R * 0.1)}" cy="${r1(cy + R * 0.12)}" r="${r1(R * 0.92)}" fill="${wash}" fill-opacity=".55"/>` +
      `<circle cx="${r1(cx + R * 0.06)}" cy="${r1(cy + R * 0.08)}" r="${r1(R * 0.45)}" fill="${wash}" fill-opacity=".55"/>` +
      `<path d="${d}" fill="none" stroke="${line}" stroke-width="${r1(Math.max(1.6, R * 0.045))}" stroke-linecap="round" stroke-linejoin="round"/>`;
    return { svg, x: cx, y: cy, r: R * 1.12 };
  }

  /** Foliage fanned around a bloom (so a rose never floats alone). */
  function bloomFoliage(cx: number, cy: number, R: number, seed = 1, angles = [200, 250, 300, 20, 70, 120]): El[] {
    const r = rng(seed);
    return angles.map((a) => {
      const aa = a + (r() - 0.5) * 20;
      return leaf(cx + Math.cos(deg(aa)) * R * 0.8, cy + Math.sin(deg(aa)) * R * 0.8, aa, R * (0.95 + r() * 0.35));
    });
  }

  /** A small five-petal blossom. */
  function blossom(cx: number, cy: number, R: number, rot = 0, fill = B.blossom, line = B.rose): El {
    let p = "";
    for (let i = 0; i < 5; i++) {
      const a = rot + i * 72;
      p += `<g transform="translate(${r1(cx)} ${r1(cy)}) rotate(${r1(a)})"><path d="M0 0C${r1(R * 0.5)} ${r1(-R * 0.55)} ${r1(R * 1.05)} ${r1(-R * 0.3)} ${r1(R)} 0C${r1(R * 1.05)} ${r1(R * 0.3)} ${r1(R * 0.5)} ${r1(R * 0.55)} 0 0Z" fill="${fill}" fill-opacity=".85" stroke="${line}" stroke-width="1.5"/></g>`;
    }
    p += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * 0.18)}" fill="${B.heart}"/>`;
    return { svg: p, x: cx, y: cy, r: R * 1.05 };
  }

  /** Berries on hair-thin stems. */
  function berries(x: number, y: number, a: number, len: number, seed = 4): El[] {
    const r = rng(seed);
    const out: El[] = [];
    for (let i = 0; i < 5; i++) {
      const aa = a + (i - 2) * 14 + (r() - 0.5) * 8;
      const L = len * (0.7 + r() * 0.3);
      const ex = x + Math.cos(deg(aa)) * L, ey = y + Math.sin(deg(aa)) * L;
      out.push({ svg: `<path d="M${r1(x)} ${r1(y)}Q${r1((x + ex) / 2 + 6)} ${r1((y + ey) / 2)} ${r1(ex)} ${r1(ey)}" stroke="${B.leaf}" stroke-width="1.2" fill="none"/><circle cx="${r1(ex)}" cy="${r1(ey)}" r="6" fill="${B.berry}" stroke="${B.rose}" stroke-width="1.4"/>`, x: (x + ex) / 2, y: (y + ey) / 2, r: L / 2 + 6 });
    }
    return out;
  }

  /** A spray (bouquet arm): a rose at the base, foliage fanning toward angle a. */
  function spray(x: number, y: number, a: number, s = 1, seed = 1, withRose = true): El[] {
    const r = rng(seed);
    const out: El[] = [];
    out.push(...sprig(x, y, a - 28, 250 * s, 7, 50 * s, 0.18, seed + 1));
    out.push(...sprig(x, y, a + 26, 210 * s, 6, 44 * s, -0.2, seed + 2));
    out.push(...eucalyptus(x, y, a + 4, 220 * s, seed + 3));
    out.push(...berries(x + Math.cos(deg(a - 60)) * 40 * s, y + Math.sin(deg(a - 60)) * 40 * s, a - 55, 90 * s, seed + 4));
    out.push(blossom(x + Math.cos(deg(a + 55)) * 90 * s, y + Math.sin(deg(a + 55)) * 90 * s, 22 * s, r() * 60));
    if (withRose) {
      out.push(...bloomFoliage(x, y, 50 * s, seed + 9));
      out.push(rose(x + Math.cos(deg(a + 180)) * 10 * s, y + Math.sin(deg(a + 180)) * 10 * s, 52 * s, r() * 90));
      out.push(rose(x + Math.cos(deg(a + 40)) * 70 * s, y + Math.sin(deg(a + 40)) * 70 * s, 34 * s, r() * 90));
    }
    return out;
  }

  /** A wreath around an ellipse (cx, cy, R × Ry): dense foliage along the ring, roses with their own leaves. */
  function wreath(cx: number, cy: number, R: number, seed = 9, roseAngles = [-140, -40, 60, 150], s = 1, n = 44, Ry = R): El[] {
    const r = rng(seed);
    const out: El[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 360;
      const a = deg(t);
      const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * Ry;
      const tang = (Math.atan2(Math.cos(a) * Ry, -Math.sin(a) * R) * 180) / Math.PI;
      // both sides, outer leaf a touch longer; every third an eucalyptus disc
      out.push(leaf(px, py, tang - 32 + (r() - 0.5) * 12, (40 + r() * 16) * s));
      out.push(leaf(px, py, tang + 32 + (r() - 0.5) * 12, (32 + r() * 12) * s));
      if (i % 5 === 2) {
        const ox = px + Math.cos(a) * 22 * s, oy = py + Math.sin(a) * 22 * s;
        out.push({ svg: `<circle cx="${r1(ox + 2)}" cy="${r1(oy + 2)}" r="${r1(13 * s)}" fill="${B.eucalyptusWash}" fill-opacity=".6"/><circle cx="${r1(ox)}" cy="${r1(oy)}" r="${r1(13 * s)}" fill="none" stroke="${B.leaf}" stroke-width="1.6"/>`, x: ox, y: oy, r: 15 * s });
      }
    }
    out.push({ svg: `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${Ry}" fill="none" stroke="${B.leaf}" stroke-width="2"/>`, x: cx + R, y: cy, r: 0 });
    for (const ang of roseAngles) {
      const a = deg(ang);
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * Ry;
      out.push(...bloomFoliage(x, y, 40 * s, Math.round(ang) + seed));
      out.push(rose(x, y, 42 * s, r() * 90));
      out.push(blossom(cx + Math.cos(a + 0.2) * (R + 8), cy + Math.sin(a + 0.2) * (Ry + 8), 15 * s, r() * 70));
      out.push(blossom(cx + Math.cos(a - 0.17) * (R - 6), cy + Math.sin(a - 0.17) * (Ry - 6), 12 * s, r() * 70, mix(B.blossom, "#FFFFFF", 0.4)));
    }
    return out;
  }

  /** Foliage that follows an arc of a circle between two angles (for photos set on a ring). */
  function arcVine(cx: number, cy: number, R: number, from: number, to: number, seed = 3, s = 1): El[] {
    const r = rng(seed);
    const out: El[] = [];
    const steps = Math.max(3, Math.round(((to - from) * Math.PI * R) / 180 / 26));
    let d = "";
    for (let i = 0; i <= steps; i++) {
      const t = from + ((to - from) * i) / steps;
      const a = deg(t);
      const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
      d += `${i ? "L" : "M"}${r1(px)} ${r1(py)}`;
      if (i > 0 && i < steps) {
        out.push(leaf(px, py, t + 90 - 34 + (r() - 0.5) * 12, (36 + r() * 14) * s));
        out.push(leaf(px, py, t - 90 + 34 + (r() - 0.5) * 12, (30 + r() * 12) * s));
      }
    }
    out.unshift({ svg: `<path d="${d}" fill="none" stroke="${B.leaf}" stroke-width="2"/>`, x: cx + Math.cos(deg((from + to) / 2)) * R, y: cy + Math.sin(deg((from + to) / 2)) * R, r: 0 });
    return out;
  }

  /** A pressed (flattened, translucent) flower for the herbarium page. */
  function pressedFlower(cx: number, cy: number, R: number, rot: number, color: string, petals = 5): El {
    let p = "";
    for (let i = 0; i < petals; i++) {
      const a = rot + (i * 360) / petals;
      p += `<g transform="translate(${r1(cx)} ${r1(cy)}) rotate(${r1(a)})"><path d="M0 0C${r1(R * 0.35)} ${r1(-R * 0.45)} ${r1(R * 0.95)} ${r1(-R * 0.42)} ${r1(R)} 0C${r1(R * 0.95)} ${r1(R * 0.42)} ${r1(R * 0.35)} ${r1(R * 0.45)} 0 0Z" fill="${color}" fill-opacity=".72"/><path d="M${r1(R * 0.12)} 0L${r1(R * 0.8)} 0M${r1(R * 0.3)} 0L${r1(R * 0.7)} ${r1(-R * 0.16)}M${r1(R * 0.3)} 0L${r1(R * 0.7)} ${r1(R * 0.16)}" stroke="${B.vein}" stroke-opacity=".28" stroke-width="1"/></g>`;
    }
    p += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(R * 0.16)}" fill="${B.heart}" fill-opacity=".8"/>`;
    return { svg: p, x: cx, y: cy, r: R };
  }

  /** A pressed fern frond: filled leaflets along a stem. */
  function pressedFern(x: number, y: number, a: number, len: number, color = B.fern): El[] {
    const out: El[] = [];
    const ex = x + Math.cos(deg(a)) * len, ey = y + Math.sin(deg(a)) * len;
    out.push({ svg: `<path d="M${r1(x)} ${r1(y)}L${r1(ex)} ${r1(ey)}" stroke="${B.fernStem}" stroke-width="2" fill="none"/>`, x: (x + ex) / 2, y: (y + ey) / 2, r: len / 2 });
    const n = 12;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      const px = x + (ex - x) * t, py = y + (ey - y) * t;
      const L = len * 0.22 * (1 - t * 0.7);
      for (const s of [-1, 1]) {
        const aa = a + s * 62;
        out.push({ svg: `<g transform="translate(${r1(px)} ${r1(py)}) rotate(${r1(aa)})"><path d="M0 0Q${r1(L * 0.5)} ${r1(-L * 0.3)} ${r1(L)} 0Q${r1(L * 0.5)} ${r1(L * 0.3)} 0 0Z" fill="${color}" fill-opacity=".75"/></g>`, x: px + Math.cos(deg(aa)) * L / 2, y: py + Math.sin(deg(aa)) * L / 2, r: L / 2 });
      }
    }
    return out;
  }

  /** Loose watercolour wash: a seeded blob with displaced edges (resvg feTurbulence). */
  function washDefs(id = "wc", seed = 3, scale = 46) {
    return `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${scale}"/></filter>`;
  }
  function wash(cx: number, cy: number, rx: number, ry: number, color: string, op = 0.35, id = "wc", seed = 1): string {
    const r = rng(seed);
    let s = "";
    for (let i = 0; i < 2; i++) {
      const ox = (r() - 0.5) * rx * 0.25, oy = (r() - 0.5) * ry * 0.25;
      const ex = rx * (0.8 + r() * 0.25), ey = ry * (0.8 + r() * 0.25);
      s += `<ellipse cx="${r1(cx + ox)}" cy="${r1(cy + oy)}" rx="${r1(ex)}" ry="${r1(ey)}" fill="${color}" fill-opacity="${r1(op * (0.55 + i * 0.25) * 100) / 100}" stroke="${color}" stroke-opacity="${op * 1.1}" stroke-width="3" filter="url(#${id})"/>`;
    }
    return s;
  }
  return { leaf, sprig, eucalyptus, rose, bloomFoliage, blossom, berries, spray, wreath, arcVine, pressedFlower, pressedFern, washDefs, wash };
}
