/**
 * Birthday ornaments (D34), ported from the collection prototypes: foil confetti, piped icing,
 * sugar pearls, satin ribbon and bow, scalloped labels, round foil balloons, a paper doily and a
 * pleated cake-case liner. Pure SVG strings with fixed colours (a collection owns its palette,
 * D35), deterministic for a given seed. No text, so no host string ever reaches this markup.
 */
import { METAL, metalCss, metalDefs, r1, rng, type Metal } from "./ornament-math";

export { metalDefs };

export const GOLD_CSS = metalCss("gold");
export const ROSE_CSS = metalCss("rose");

export type Box = { x: number; y: number; w: number; h: number };
const inside = (x: number, y: number, k: Box[], pad = 0) => k.some((b) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad);

/** Foil confetti scattered over w×h, never inside the keep-out boxes. Uses gradients cf0..cf3 (confettiDefs). */
export function confetti(w: number, h: number, keep: Box[], seed = 1, n = 90, kinds: Metal[] = ["gold", "rose", "gold", "silver"], scale = 1) {
  const r = rng(seed);
  let s = "";
  let placed = 0, tries = 0;
  while (placed < n && tries < n * 40) {
    tries++;
    const x = r() * w, y = r() * h;
    if (inside(x, y, keep, 26 * scale)) continue;
    placed++;
    const g = `url(#cf${Math.floor(r() * kinds.length)})`;
    const t = r(), rot = Math.round(r() * 180), sz = (6 + r() * 10) * scale;
    if (t < 0.38) s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(sz * 0.55)}" fill="${g}"/><circle cx="${r1(x - sz * 0.15)}" cy="${r1(y - sz * 0.18)}" r="${r1(sz * 0.16)}" fill="#fff" fill-opacity=".6"/>`;
    else if (t < 0.7) s += `<rect x="${r1(-sz * 0.3)}" y="${r1(-sz)}" width="${r1(sz * 0.6)}" height="${r1(sz * 2)}" rx="1" fill="${g}" transform="translate(${r1(x)} ${r1(y)}) rotate(${rot})"/>`;
    else if (t < 0.85) s += `<path d="M0 0 c ${sz} ${-sz} ${sz * 2} ${sz} ${sz * 3} 0 s ${sz * 2} ${sz} ${sz * 3} 0" fill="none" stroke="${g}" stroke-width="${r1(sz * 0.32)}" stroke-linecap="round" transform="translate(${r1(x)} ${r1(y)}) rotate(${rot})"/>`;
    else s += `<path d="M0 ${-sz} L${sz * 0.3} ${-sz * 0.3} L${sz} 0 L${sz * 0.3} ${sz * 0.3} L0 ${sz} L${-sz * 0.3} ${sz * 0.3} L${-sz} 0 L${-sz * 0.3} ${-sz * 0.3}Z" fill="${g}" transform="translate(${r1(x)} ${r1(y)}) rotate(${rot / 4})"/>`;
  }
  return s;
}
export function confettiDefs(kinds: Metal[] = ["gold", "rose", "gold", "silver"]) {
  return kinds.map((k, i) => metalDefs(`cf${i}`, k)).join("");
}

/** One piped shell, tail at the origin, head along +x. */
function shell(L: number, Wd: number, fill: string, ridge: string) {
  const d = `M0 0C${r1(L * 0.32)} ${r1(-Wd * 0.18)} ${r1(L * 0.5)} ${r1(-Wd * 0.5)} ${r1(L * 0.76)} ${r1(-Wd * 0.5)}A${r1(Wd * 0.5)} ${r1(Wd * 0.5)} 0 0 1 ${r1(L * 0.76)} ${r1(Wd * 0.5)}C${r1(L * 0.5)} ${r1(Wd * 0.5)} ${r1(L * 0.32)} ${r1(Wd * 0.18)} 0 0Z`;
  const rid = [-0.22, 0.22].map((k) => `<path d="M${r1(L * 0.08)} 0Q${r1(L * 0.5)} ${r1(k * Wd * 0.9)} ${r1(L * 0.98)} ${r1(k * Wd * 0.75)}" fill="none" stroke="${ridge}" stroke-width="${r1(Wd * 0.06)}" stroke-linecap="round" stroke-opacity=".5"/>`).join("");
  return `<path d="${d}" fill="#6B4A3A" fill-opacity=".22" transform="translate(${r1(L * 0.06)} ${r1(Wd * 0.1)})"/><path d="${d}" fill="${fill}"/>${rid}<path d="M${r1(L * 0.55)} ${r1(-Wd * 0.32)}Q${r1(L * 0.85)} ${r1(-Wd * 0.42)} ${r1(L * 1.0)} ${r1(-Wd * 0.18)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="${r1(Wd * 0.07)}" stroke-linecap="round"/>`;
}
/** A shell-piped icing line from (x1,y1) to (x2,y2). fill may be a gradient url. */
export function piping(x1: number, y1: number, x2: number, y2: number, size = 26, fill = "url(#icing)", ridge = "#B78C78") {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const step = size * 0.55;
  const n = Math.max(1, Math.floor((len - size) / step));
  let s = "";
  for (let i = 0; i <= n; i++) s += `<g transform="translate(${r1(i * step)} 0)">${shell(size, size * 0.9, fill, ridge)}</g>`;
  return `<g transform="translate(${r1(x1)} ${r1(y1)}) rotate(${r1(a)})">${s}</g>`;
}
/** Piped shells around a rectangle (clockwise, outside the rect by `off`). */
export function pipedFrame(x: number, y: number, w: number, h: number, size = 26, off = 4, fill = "url(#icing)", ridge = "#B78C78") {
  const o = off + size * 0.36;
  return (
    piping(x - o, y - o, x + w + o, y - o, size, fill, ridge) +
    piping(x + w + o, y - o, x + w + o, y + h + o, size, fill, ridge) +
    piping(x + w + o, y + h + o, x - o, y + h + o, size, fill, ridge) +
    piping(x - o, y + h + o, x - o, y - o, size, fill, ridge)
  );
}
/** Piped shells around a circle. */
export function pipedRing(cx: number, cy: number, R: number, size = 26, fill = "url(#icing)", ridge = "#B78C78") {
  const n = Math.floor((2 * Math.PI * R) / (size * 0.62));
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360;
    const rad = (a * Math.PI) / 180;
    s += `<g transform="translate(${r1(cx + R * Math.cos(rad))} ${r1(cy + R * Math.sin(rad))}) rotate(${r1(a + 90 - 18)})">${shell(size, size * 0.72, fill, ridge)}</g>`;
  }
  return s;
}
export function icingDefs(id = "icing", light = "#FFFDF9", mid = "#F6E9DE", dark = "#C99D86") {
  return `<radialGradient id="${id}" cx=".72" cy=".3" r=".75"><stop offset="0" stop-color="${light}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;
}
/** A row of silver dragées (sugar pearls). */
export function dragees(x1: number, y1: number, x2: number, y2: number, r = 6, gap = 6) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.floor(len / (r * 2 + gap));
  let s = "";
  for (let i = 0; i <= n; i++) {
    const t = n ? i / n : 0;
    const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="url(#pearl)"/><circle cx="${r1(x - r * 0.3)}" cy="${r1(y - r * 0.35)}" r="${r1(r * 0.28)}" fill="#fff" fill-opacity=".9"/>`;
  }
  return s;
}
export const pearlDefs = `<radialGradient id="pearl" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#D5D9DF"/><stop offset="1" stop-color="#7D8590"/></radialGradient>`;

/** Satin ribbon sheen (vertical gradient for a horizontal band). */
export function satinDefs(id: string, c: string, dark: string, light: string, vertical = true) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${vertical ? 0 : 1}" y2="${vertical ? 1 : 0}"><stop offset="0" stop-color="${dark}"/><stop offset=".3" stop-color="${c}"/><stop offset=".5" stop-color="${light}"/><stop offset=".68" stop-color="${c}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
}
/** A tied bow centred at (cx,cy) of width ~2.4s, using gradient `id` and a darker `dark` for the folds. */
export function bow(cx: number, cy: number, s: number, id: string, dark: string, tails = true) {
  const loop = (dir: number) =>
    `<path d="M0 0C${dir * s * 0.35} ${-s * 0.75} ${dir * s * 1.25} ${-s * 0.85} ${dir * s * 1.2} ${-s * 0.1}C${dir * s * 1.18} ${s * 0.45} ${dir * s * 0.55} ${s * 0.4} 0 0Z" fill="url(#${id})"/>` +
    `<path d="M${dir * s * 0.15} ${-s * 0.05}C${dir * s * 0.5} ${-s * 0.45} ${dir * s * 0.95} ${-s * 0.5} ${dir * s * 1.0} ${-s * 0.15}" fill="none" stroke="${dark}" stroke-opacity=".45" stroke-width="${r1(s * 0.05)}" stroke-linecap="round"/>` +
    `<path d="M0 0C${dir * s * 0.4} ${s * 0.15} ${dir * s * 0.8} ${s * 0.2} ${dir * s * 1.1} ${s * 0.05}" fill="none" stroke="${dark}" stroke-opacity=".35" stroke-width="${r1(s * 0.04)}"/>`;
  const tail = (dir: number) =>
    `<path d="M${dir * s * 0.08} ${s * 0.1}L${dir * s * 0.55} ${s * 1.25}L${dir * s * 0.42} ${s * 1.05}L${dir * s * 0.3} ${s * 1.32}L${-dir * s * 0.12} ${s * 0.16}Z" fill="url(#${id})"/>` +
    `<path d="M${dir * s * 0.02} ${s * 0.14}L${dir * s * 0.4} ${s * 1.18}" stroke="${dark}" stroke-opacity=".3" stroke-width="${r1(s * 0.04)}"/>`;
  return `<g transform="translate(${r1(cx)} ${r1(cy)})">${tails ? tail(-1) + tail(1) : ""}${loop(-1)}${loop(1)}<ellipse cx="0" cy="0" rx="${r1(s * 0.22)}" ry="${r1(s * 0.26)}" fill="url(#${id})" stroke="${dark}" stroke-opacity=".4" stroke-width="${r1(s * 0.03)}"/></g>`;
}

/** A scalloped edge path around an ellipse. */
export function scallopOval(cx: number, cy: number, rx: number, ry: number, n = 36, depth = 0.05) {
  let d = "";
  for (let i = 0; i <= n * 6; i++) {
    const a = (i / (n * 6)) * Math.PI * 2;
    const k = 1 + depth * Math.abs(Math.sin((a * n) / 2));
    const x = cx + rx * k * Math.cos(a), y = cy + ry * k * Math.sin(a);
    d += (i ? "L" : "M") + r1(x) + " " + r1(y);
  }
  return d + "Z";
}
/** Scalloped circle (for round labels and photo plates). */
export const scallopCircle = (cx: number, cy: number, R: number, n = 40, depth = 0.04) => scallopOval(cx, cy, R, R, n, depth);

/** A round foil (or latex) balloon: centre (cx,cy), radius R, knot below, string to (sx,sy). */
export function roundBalloon(cx: number, cy: number, R: number, kind: Metal = "gold", id = "rb", sx?: number, sy?: number, string = "#B08A4A", latex = false) {
  const c = METAL[kind];
  const ry = R * 1.12;
  const body = `M${cx} ${cy + ry}C${cx - R * 0.55} ${cy + ry * 0.92} ${cx - R} ${cy + ry * 0.45} ${cx - R} ${cy - ry * 0.05}C${cx - R} ${cy - ry * 0.72} ${cx - R * 0.55} ${cy - ry} ${cx} ${cy - ry}C${cx + R * 0.55} ${cy - ry} ${cx + R} ${cy - ry * 0.72} ${cx + R} ${cy - ry * 0.05}C${cx + R} ${cy + ry * 0.45} ${cx + R * 0.55} ${cy + ry * 0.92} ${cx} ${cy + ry}Z`;
  const defs = `<radialGradient id="${id}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="${c[2]}"/><stop offset=".35" stop-color="${c[3]}"/><stop offset=".75" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/></radialGradient>`;
  const ky = cy + ry;
  const str = sx !== undefined ? `<path d="M${cx} ${ky + R * 0.12}C${cx + R * 0.25} ${ky + (sy! - ky) * 0.3} ${sx - R * 0.3} ${ky + (sy! - ky) * 0.55} ${sx} ${sy}" fill="none" stroke="${string}" stroke-width="2"/>` : "";
  const svg =
    str +
    `<path d="${body}" fill="url(#${id})"/>` +
    `<path d="M${cx - R * 0.12} ${ky + R * 0.14}L${cx + R * 0.12} ${ky + R * 0.14}L${cx} ${ky - R * 0.02}Z" fill="${c[1]}"/>` +
    `<ellipse cx="${r1(cx - R * 0.36)}" cy="${r1(cy - ry * 0.42)}" rx="${r1(R * 0.16)}" ry="${r1(R * 0.28)}" transform="rotate(32 ${r1(cx - R * 0.36)} ${r1(cy - ry * 0.42)})" fill="#fff" fill-opacity="${latex ? 0.55 : 0.75}"/>` +
    `<ellipse cx="${r1(cx + R * 0.42)}" cy="${r1(cy + ry * 0.38)}" rx="${r1(R * 0.07)}" ry="${r1(R * 0.16)}" transform="rotate(-30 ${r1(cx + R * 0.42)} ${r1(cy + ry * 0.38)})" fill="#fff" fill-opacity=".3"/>`;
  return { svg, defs };
}

/** A curled ribbon string (decorative ringlet) hanging from (x,y). */
export function curl(x: number, y: number, len: number, color = "#B08A4A", seed = 1) {
  const r = rng(seed);
  let d = `M${x} ${y}`;
  const loops = Math.max(3, Math.floor(len / 26));
  for (let i = 0; i < loops; i++) {
    const a = 9 + r() * 6;
    d += `c${a} 4 ${a} 16 0 14c-${a} -2 -${a * 0.6} 10 0 12`;
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`;
}

/** Diagonal stripes pattern for a pâtisserie box. */
export function stripeDefs(id: string, a: string, b: string, w = 36) {
  return `<pattern id="${id}" width="${w * 2}" height="${w * 2}" patternUnits="userSpaceOnUse"><rect width="${w * 2}" height="${w * 2}" fill="${a}"/><rect x="0" y="0" width="${w}" height="${w * 2}" fill="${b}"/></pattern>`;
}

/** A paper doily: scalloped edge, punched ring, petal cut-outs. Centre (cx,cy), radius R. */
export function doily(cx: number, cy: number, R: number, paper = "#FFFFFF", hole = "#F3E3DF") {
  let s = `<path d="${scallopCircle(cx, cy, R, 48, 0.05)}" fill="${paper}"/>`;
  const ring = (rad: number, n: number, rr: number) => {
    let o = "";
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      o += `<circle cx="${r1(cx + rad * Math.cos(a))}" cy="${r1(cy + rad * Math.sin(a))}" r="${rr}" fill="${hole}"/>`;
    }
    return o;
  };
  s += ring(R * 0.97, 48, R * 0.013);
  for (let i = 0; i < 48; i++) {
    const a = ((i + 0.5) / 48) * 360;
    s += `<ellipse cx="${r1(cx)}" cy="${r1(cy - R * 0.9)}" rx="${r1(R * 0.018)}" ry="${r1(R * 0.045)}" fill="${hole}" transform="rotate(${r1(a)} ${cx} ${cy})"/>`;
  }
  s += ring(R * 0.84, 72, R * 0.009);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * 360;
    s += `<path d="M${cx} ${r1(cy - R * 0.82)}q${r1(R * 0.03)} ${r1(R * 0.04)} 0 ${r1(R * 0.08)}q${r1(-R * 0.03)} ${r1(-R * 0.04)} 0 ${r1(-R * 0.08)}Z" fill="${hole}" transform="rotate(${r1(a)} ${cx} ${cy})"/>`;
  }
  s += ring(R * 0.74, 90, R * 0.006);
  return s;
}

/** A pleated paper liner around a rectangle (cupcake-case frame), `d` deep. */
export function pleatedFrame(x: number, y: number, w: number, h: number, d = 26, paper = "#F7E6E1", line = "#D9B9B2", bump = 14) {
  let path = `M${x - d} ${y - d}`;
  const edge = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(2, Math.round(len / (bump * 2)));
    const ux = (x2 - x1) / n, uy = (y2 - y1) / n;
    const nx = uy / Math.hypot(ux, uy), ny = -ux / Math.hypot(ux, uy);
    let o = "";
    for (let i = 0; i < n; i++) {
      const mx = x1 + ux * (i + 0.5) + nx * bump * 0.7, my = y1 + uy * (i + 0.5) + ny * bump * 0.7;
      o += `Q${r1(mx)} ${r1(my)} ${r1(x1 + ux * (i + 1))} ${r1(y1 + uy * (i + 1))}`;
    }
    return o;
  };
  path += edge(x - d, y - d, x + w + d, y - d) + edge(x + w + d, y - d, x + w + d, y + h + d) + edge(x + w + d, y + h + d, x - d, y + h + d) + edge(x - d, y + h + d, x - d, y - d) + "Z";
  let pleats = "";
  const step = bump * 2;
  for (let px = x - d + step; px < x + w + d - 2; px += step) pleats += `M${r1(px)} ${y - d}L${r1(Math.min(x + w, Math.max(x, px)))} ${y}M${r1(px)} ${y + h + d}L${r1(Math.min(x + w, Math.max(x, px)))} ${y + h}`;
  for (let py = y - d + step; py < y + h + d - 2; py += step) pleats += `M${x - d} ${r1(py)}L${x} ${r1(Math.min(y + h, Math.max(y, py)))}M${x + w + d} ${r1(py)}L${x + w} ${r1(Math.min(y + h, Math.max(y, py)))}`;
  return `<path d="${path}" fill="${paper}"/><path d="${pleats}" stroke="${line}" stroke-width="1.6" fill="none"/><path d="${path}" fill="none" stroke="${line}" stroke-width="1.2"/>`;
}
export const GOLD_DEEP_CSS = metalCss("deep");
export const deepGoldDefs = (id: string) => metalDefs(id, "deep");
