/* Christmas (D34): parol star lantern, capiz panes, warm string lights, fir wreath and garland,
   holly, snowflakes, taper candles, gift tag. All original vector drawings. */
import { r1, rng } from "./ornament-math";

const pt = (cx: number, cy: number, r: number, deg: number): [number, number] => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
const P2 = (p: [number, number]) => `${r1(p[0])} ${r1(p[1])}`;

/** Capiz pane fill: pearly, faintly iridescent. */
export function capizDefs(id = "capiz") {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF8EA"/><stop offset=".35" stop-color="#F7E7D6"/><stop offset=".55" stop-color="#EFE3EE"/><stop offset=".75" stop-color="#E2EEEC"/><stop offset="1" stop-color="#F8EBD7"/></linearGradient>`;
}
/** A capiz-window lattice pattern: square shell panes in a dark wood grid, with growth rings. */
export function capizPattern(id: string, cell = 64, wood = "#5A3A22", lit = false) {
  const c = cell, p = 3;
  const rings = [0.18, 0.3, 0.42].map((k) => `<path d="M${p + 4} ${r1(c - p - 4)}A${r1(c * k * 1.6)} ${r1(c * k * 1.6)} 0 0 1 ${r1(p + 4 + c * k * 1.6)} ${r1(c - p - 4)}" fill="none" stroke="#C9B39C" stroke-opacity=".35" stroke-width="1"/>`).join("");
  return `<pattern id="${id}" width="${c}" height="${c}" patternUnits="userSpaceOnUse"><rect width="${c}" height="${c}" fill="${wood}"/><rect x="${p}" y="${p}" width="${c - 2 * p}" height="${c - 2 * p}" rx="2" fill="url(#${id}p)"/>${rings}<rect x="${r1(c * 0.38)}" y="${r1(c * 0.38)}" width="${r1(c * 0.24)}" height="${r1(c * 0.24)}" fill="none" stroke="${wood}" stroke-opacity=".35" stroke-width="1" transform="rotate(45 ${c / 2} ${c / 2})"/><rect x="${p}" y="${p}" width="${c - 2 * p}" height="${(c - 2 * p) * 0.4}" fill="#fff" fill-opacity="${lit ? 0.25 : 0.12}"/></pattern>` +
    `<radialGradient id="${id}p" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${lit ? "#FFF6D8" : "#FFF9EE"}"/><stop offset=".5" stop-color="${lit ? "#F6DDB0" : "#F2E4D4"}"/><stop offset=".8" stop-color="${lit ? "#EBC9A0" : "#E6DCE6"}"/><stop offset="1" stop-color="${lit ? "#D9AE7C" : "#DCE7E4"}"/></radialGradient>`;
}

export const PAROL_PAL = {
  classic: { a: "#D8343F", b: "#F4B43C", hub: "#FFF4DA", frame: "#5B2E14", tailA: "#D8343F", tailB: "#F4B43C" },
  capiz: { a: "#F6E7D6", b: "#EAD7E4", hub: "#FFF8EE", frame: "#6B4325", tailA: "#E9C46A", tailB: "#F6E7D6" },
  blue: { a: "#2F6FB5", b: "#F4B43C", hub: "#FFF4DA", frame: "#3A2414", tailA: "#2F6FB5", tailB: "#F4B43C" },
};

/**
 * A parol: five-point star lantern with a ring, lit panes, hub and two hanging tails.
 * (cx,cy) is the star's centre, R its tip radius. `hubPhoto` leaves the hub empty (a photo goes there).
 */
export function parol(cx: number, cy: number, R: number, id = "pr", pal = PAROL_PAL.classic, opts: { tails?: number; ring?: boolean; hubPhoto?: boolean; glow?: boolean; bulbs?: boolean; hub?: number } = {}) {
  const { tails = 1.6, ring = true, hubPhoto = false, glow = true, bulbs = true, hub = 0.3 } = opts;
  const ri = R * Math.max(0.44, hub + 0.12);
  const tips = [0, 1, 2, 3, 4].map((i) => pt(cx, cy, R, -90 + i * 72));
  const vall = [0, 1, 2, 3, 4].map((i) => pt(cx, cy, ri, -54 + i * 72));
  const defs =
    `<radialGradient id="${id}A" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#FFF3C8"/><stop offset=".55" stop-color="${pal.a}"/><stop offset="1" stop-color="${pal.a}"/></radialGradient>` +
    `<radialGradient id="${id}B" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#FFF8DA"/><stop offset=".55" stop-color="${pal.b}"/><stop offset="1" stop-color="${pal.b}"/></radialGradient>` +
    `<radialGradient id="${id}G" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD88A" stop-opacity=".75"/><stop offset=".45" stop-color="#FFB45A" stop-opacity=".22"/><stop offset="1" stop-color="#FF9A3C" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}H" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="${pal.hub}"/></radialGradient>`;
  let s = "";
  if (glow) s += `<circle cx="${cx}" cy="${cy}" r="${r1(R * 2.1)}" fill="url(#${id}G)"/>`;
  // tails first (behind the star): from the two lower tips
  if (tails > 0) {
    [tips[2], tips[3]].forEach(([tx, ty], k) => {
      const dir = k ? 1 : -1;
      for (let j = 0; j < 7; j++) {
        const len = R * tails * (0.75 + 0.25 * Math.sin(j * 1.7));
        const sx = tx + dir * (j - 3) * R * 0.018;
        const col = j % 2 ? pal.tailA : pal.tailB;
        const sw = R * 0.03;
        s += `<path d="M${r1(sx)} ${r1(ty)}c${r1(dir * R * 0.12)} ${r1(len * 0.25)} ${r1(-dir * R * 0.1)} ${r1(len * 0.5)} ${r1(dir * R * 0.05 + (j - 3) * R * 0.025)} ${r1(len)}" fill="none" stroke="${col}" stroke-width="${r1(sw)}" stroke-linecap="round"/>`;
        if (j % 2 === 0) s += `<circle cx="${r1(sx + dir * R * 0.05 + (j - 3) * R * 0.025)}" cy="${r1(ty + len)}" r="${r1(R * 0.035)}" fill="${pal.tailB}"/>`;
      }
      s += `<circle cx="${r1(tx)}" cy="${r1(ty + R * 0.02)}" r="${r1(R * 0.05)}" fill="${pal.frame}"/>`;
    });
  }
  if (ring) {
    s += `<circle cx="${cx}" cy="${cy}" r="${r1(R * 1.02)}" fill="none" stroke="${pal.frame}" stroke-width="${r1(R * 0.05)}"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r1(R * 1.02)}" fill="none" stroke="${pal.b}" stroke-width="${r1(R * 0.022)}"/>`;
    if (bulbs) for (let i = 0; i < 30; i++) { const [x, y] = pt(cx, cy, R * 1.02, i * 12 + 6); s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(R * 0.028)}" fill="#FFF1C2"/><circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(R * 0.06)}" fill="#FFD27A" fill-opacity=".25"/>`; }
  }
  // the panes: each point split into two triangles, lit from inside
  for (let i = 0; i < 5; i++) {
    const t = tips[i], l = vall[(i + 4) % 5], r = vall[i];
    s += `<path d="M${cx} ${cy}L${P2(l)}L${P2(t)}Z" fill="url(#${id}A)"/><path d="M${cx} ${cy}L${P2(t)}L${P2(r)}Z" fill="url(#${id}B)"/>`;
    // an inner smaller star pane line (classic double outline)
    const t2 = pt(cx, cy, R * 0.7, -90 + i * 72);
    s += `<path d="M${P2(l)}L${P2(t2)}L${P2(r)}" fill="none" stroke="${pal.frame}" stroke-opacity=".45" stroke-width="${r1(R * 0.012)}"/>`;
    // scalloped capiz detail near the tip
    const t3 = pt(cx, cy, R * 0.86, -90 + i * 72);
    s += `<circle cx="${r1(t3[0])}" cy="${r1(t3[1])}" r="${r1(R * 0.035)}" fill="#FFF8E0" fill-opacity=".9"/>`;
  }
  const star = "M" + [0, 1, 2, 3, 4].map((i) => `${P2(tips[i])}L${P2(vall[i])}`).join("L") + "Z";
  s += `<path d="${star}" fill="none" stroke="${pal.frame}" stroke-width="${r1(R * 0.035)}" stroke-linejoin="round"/>`;
  for (let i = 0; i < 5; i++) s += `<path d="M${cx} ${cy}L${P2(tips[i])}M${cx} ${cy}L${P2(vall[i])}" stroke="${pal.frame}" stroke-width="${r1(R * 0.012)}" stroke-opacity=".6"/>`;
  // hub
  const hr = R * hub;
  s += `<circle cx="${cx}" cy="${cy}" r="${r1(hr + R * 0.04)}" fill="${pal.frame}"/>`;
  if (!hubPhoto) {
    s += `<circle cx="${cx}" cy="${cy}" r="${r1(hr)}" fill="url(#${id}H)"/>`;
    for (let i = 0; i < 10; i++) { const [x, y] = pt(cx, cy, hr * 0.55, i * 36); s += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1(hr * 0.12)}" ry="${r1(hr * 0.3)}" fill="${i % 2 ? pal.a : pal.b}" fill-opacity=".75" transform="rotate(${i * 36 + 90} ${r1(x)} ${r1(y)})"/>`; }
    s += `<circle cx="${cx}" cy="${cy}" r="${r1(hr * 0.2)}" fill="${pal.b}"/>`;
  } else {
    s += `<circle cx="${cx}" cy="${cy}" r="${r1(hr + R * 0.015)}" fill="${pal.b}"/>`;
  }
  return { svg: s, defs, hubR: hr };
}

/** A warm string of bulbs along a sagging curve from (x1,y1) to (x2,y2). */
export function lightString(x1: number, y1: number, x2: number, y2: number, sag: number, n: number, wire = "#3B2A1E", bulb = "#FFE3A0", seed = 1) {
  const r = rng(seed);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag;
  let s = `<path d="M${x1} ${y1}Q${mx} ${my + sag} ${x2} ${y2}" fill="none" stroke="${wire}" stroke-width="2"/>`;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (my + sag) + t * t * y2;
    const g = 10 + r() * 6;
    s += `<circle cx="${r1(x)}" cy="${r1(y + 14)}" r="${r1(g * 2.4)}" fill="url(#bulbGlow)"/><rect x="${r1(x - 3.5)}" y="${r1(y)}" width="7" height="7" rx="1" fill="${wire}"/><ellipse cx="${r1(x)}" cy="${r1(y + 16)}" rx="6.5" ry="9" fill="${bulb}"/><ellipse cx="${r1(x - 2)}" cy="${r1(y + 13)}" rx="2" ry="3.5" fill="#fff" fill-opacity=".8"/>`;
  }
  return s;
}
export const bulbGlowDefs = `<radialGradient id="bulbGlow"><stop offset="0" stop-color="#FFD98A" stop-opacity=".55"/><stop offset="1" stop-color="#FFB050" stop-opacity="0"/></radialGradient>`;

/** Fir needles clustered along a ring: the base of a wreath. */
export function firRing(cx: number, cy: number, R: number, width: number, seed = 3, greens = ["#1F4A33", "#2B5E40", "#3C7550", "#163826", "#4C8A5C"], density = 1) {
  const r = rng(seed);
  let s = "";
  const n = Math.floor(R * 4.2 * density);
  for (let i = 0; i < n; i++) {
    const a = r() * 360;
    const rad = R + (r() - 0.5) * width;
    const [x, y] = pt(cx, cy, rad, a);
    const len = width * (0.22 + r() * 0.22);
    const ang = a + 90 + (r() - 0.5) * 120;
    const [x2, y2] = pt(x, y, len, ang);
    s += `<path d="M${r1(x)} ${r1(y)}L${r1(x2)} ${r1(y2)}" stroke="${greens[Math.floor(r() * greens.length)]}" stroke-width="${r1(2 + r() * 2.2)}" stroke-linecap="round"/>`;
  }
  return s;
}
/** Fir needles along a line (garland / swag). */
export function firLine(x1: number, y1: number, x2: number, y2: number, width: number, sag = 0, seed = 5, greens = ["#1F4A33", "#2B5E40", "#3C7550", "#163826", "#4C8A5C"]) {
  const r = rng(seed);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.floor(len * 1.6);
  let s = "";
  for (let i = 0; i < n; i++) {
    const t = r();
    const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + sag * 4 * t * (1 - t) + (r() - 0.5) * width;
    const l = width * (0.25 + r() * 0.25);
    const a = r() * 360;
    const [xb, yb] = pt(x, y, l, a);
    s += `<path d="M${r1(x)} ${r1(y)}L${r1(xb)} ${r1(yb)}" stroke="${greens[Math.floor(r() * greens.length)]}" stroke-width="${r1(2 + r() * 2.2)}" stroke-linecap="round"/>`;
  }
  return s;
}
/** A spiky holly leaf from (x,y) pointing at angle a. */
export function holly(x: number, y: number, a: number, L: number, fill = "#2F6B3E", vein = "#1C4527") {
  const w = L * 0.36;
  const n = 4;
  let top = `M0 0`, bot = "";
  for (let i = 1; i <= n; i++) {
    const t = i / (n + 0.4);
    const hw = w * Math.sin(Math.PI * Math.min(1, t * 1.05)) * 0.5 + w * 0.06;
    top += `Q${r1(L * (t - 0.5 / (n + 0.4)))} ${r1(-hw * 0.55)} ${r1(L * t)} ${r1(-hw - w * 0.12)}`;
  }
  top += `L${L} 0`;
  for (let i = n; i >= 1; i--) {
    const t = i / (n + 0.4);
    const hw = w * Math.sin(Math.PI * Math.min(1, t * 1.05)) * 0.5 + w * 0.06;
    bot += `L${r1(L * t)} ${r1(hw + w * 0.12)}Q${r1(L * (t - 0.5 / (n + 0.4)))} ${r1(hw * 0.55)} ${i === 1 ? "0 0" : `${r1(L * ((i - 1) / (n + 0.4)))} ${r1(w * Math.sin(Math.PI * ((i - 1) / (n + 0.4)) * 1.05) * 0.5 + w * 0.18)}`}`;
  }
  return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})"><path d="${top}${bot}Z" fill="${fill}"/><path d="M0 0L${r1(L * 0.92)} 0" stroke="${vein}" stroke-width="${r1(L * 0.03)}"/><path d="M${r1(L * 0.1)} ${r1(-w * 0.12)}Q${r1(L * 0.5)} ${r1(-w * 0.5)} ${r1(L * 0.85)} ${r1(-w * 0.2)}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="${r1(L * 0.03)}"/></g>`;
}
export function berries(x: number, y: number, r = 9, n = 3, color = "#B81D2C") {
  let s = "";
  const off = [[0, 0], [r * 1.5, r * 0.6], [r * 0.3, r * 1.7], [-r * 1.3, r * 0.8]];
  for (let i = 0; i < n; i++) s += `<circle cx="${r1(x + off[i][0])}" cy="${r1(y + off[i][1])}" r="${r}" fill="${color}"/><circle cx="${r1(x + off[i][0] - r * 0.3)}" cy="${r1(y + off[i][1] - r * 0.35)}" r="${r1(r * 0.3)}" fill="#fff" fill-opacity=".7"/>`;
  return s;
}
/** A full evergreen wreath: fir ring, holly clusters, berries, pine cones. */
export function wreath(cx: number, cy: number, R: number, width: number, seed = 9, holAngles = [200, 290, 20, 110], bowAt: number | null = 90) {
  let s = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#163826" stroke-width="${r1(width * 0.62)}"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#1F4A33" stroke-width="${r1(width * 0.4)}"/>` + firRing(cx, cy, R, width * 0.95, seed, undefined, 2.4) + firRing(cx, cy, R, width * 0.6, seed + 1, ["#4C8A5C", "#5E9C6A", "#3C7550"], 0.8);
  holAngles.forEach((a, i) => {
    const [x, y] = pt(cx, cy, R, a);
    s += holly(x, y, a + 60, width * 1.05) + holly(x, y, a + 150, width * 0.95) + holly(x, y, a - 30, width * 0.85) + berries(x, y, width * 0.1, 3);
    const [cx2, cy2] = pt(cx, cy, R + width * 0.1, a + 40);
    s += pineCone(cx2, cy2, width * 0.36, a + 40 + 90 + i * 10);
  });
  for (let i = 0; i < 16; i++) { const [x, y] = pt(cx, cy, R + ((i % 3) - 1) * width * 0.25, i * 22.5 + 11); s += berries(x, y, width * 0.045, 1, i % 2 ? "#B81D2C" : "#D9A441"); }
  void bowAt;
  return s;
}
export function pineCone(x: number, y: number, L: number, a: number) {
  let s = "";
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const w = L * 0.32 * Math.sin(Math.PI * (0.2 + t * 0.8));
    s += `<ellipse cx="${r1(L * t)}" cy="0" rx="${r1(L * 0.14)}" ry="${r1(w)}" fill="${i % 2 ? "#6E4626" : "#87573A"}" stroke="#4A2D17" stroke-width="1"/>`;
  }
  return `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})">${s}</g>`;
}
/** A six-armed snowflake. */
export function snowflake(x: number, y: number, R: number, color = "#FFFFFF", op = 0.85, sw = 2) {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = i * 60;
    const [ex, ey] = pt(x, y, R, a);
    d += `M${r1(x)} ${r1(y)}L${r1(ex)} ${r1(ey)}`;
    [0.45, 0.72].forEach((k) => {
      const [bx, by] = pt(x, y, R * k, a);
      const [l1x, l1y] = pt(bx, by, R * 0.28 * (1.1 - k * 0.5), a + 45);
      const [l2x, l2y] = pt(bx, by, R * 0.28 * (1.1 - k * 0.5), a - 45);
      d += `M${r1(bx)} ${r1(by)}L${r1(l1x)} ${r1(l1y)}M${r1(bx)} ${r1(by)}L${r1(l2x)} ${r1(l2y)}`;
    });
  }
  return `<path d="${d}" stroke="${color}" stroke-opacity="${op}" stroke-width="${sw}" stroke-linecap="round"/>`;
}
type Box = { x: number; y: number; w: number; h: number };
export function snowfall(w: number, h: number, keep: Box[], seed = 2, n = 120, color = "#FFFFFF") {
  const r = rng(seed);
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h;
    if (keep.some((b) => x > b.x - 20 && x < b.x + b.w + 20 && y > b.y - 20 && y < b.y + b.h + 20)) continue;
    const k = r();
    s += k < 0.12 ? snowflake(x, y, 10 + r() * 12, color, 0.7, 1.6) : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(1.5 + r() * 3.5)}" fill="${color}" fill-opacity="${r1(0.4 + r() * 0.5)}"/>`;
  }
  return s;
}
/** A taper candle (base at (x,y), height h) with a lit flame and glow. */
export function taper(x: number, y: number, h: number, w = 22, holder = "url(#brass)") {
  const top = y - h;
  return `<circle cx="${x}" cy="${top - 30}" r="${r1(h * 0.55)}" fill="url(#flameGlow)"/>` +
    `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${h}" rx="3" fill="url(#wax)"/>` +
    `<path d="M${x - w / 2 + 3} ${top + 4}q-2 20 3 32" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>` +
    `<path d="M${x} ${top}v-10" stroke="#2a1a10" stroke-width="2"/>` +
    `<path d="M${x} ${top - 52}C${x + 12} ${top - 32} ${x + 9} ${top - 12} ${x} ${top - 8}C${x - 9} ${top - 12} ${x - 12} ${top - 32} ${x} ${top - 52}Z" fill="url(#flame)"/>` +
    `<ellipse cx="${x}" cy="${top - 16}" rx="3" ry="6" fill="#fff" fill-opacity=".9"/>` +
    `<path d="M${x - w * 1.3} ${y}h${w * 2.6}l-${w * 0.4} ${w * 0.7}h-${w * 1.8}z" fill="${holder}"/><rect x="${x - w * 0.35}" y="${y + w * 0.7}" width="${w * 0.7}" height="${w * 1.4}" fill="${holder}"/><ellipse cx="${x}" cy="${y + w * 2.2}" rx="${w * 1.5}" ry="${w * 0.35}" fill="${holder}"/>`;
}
export const candleDefs = `<radialGradient id="flameGlow"><stop offset="0" stop-color="#FFD47A" stop-opacity=".55"/><stop offset=".5" stop-color="#FFA640" stop-opacity=".15"/><stop offset="1" stop-color="#FF8A20" stop-opacity="0"/></radialGradient>` +
  `<linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#FFE08A"/><stop offset="1" stop-color="#FF8A2A"/></linearGradient>` +
  `<linearGradient id="wax" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E2D3BC"/><stop offset=".4" stop-color="#FBF5EA"/><stop offset="1" stop-color="#D8C6AA"/></linearGradient>` +
  `<linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7A5418"/><stop offset=".4" stop-color="#E6C470"/><stop offset=".7" stop-color="#A87A2A"/><stop offset="1" stop-color="#6A4A14"/></linearGradient>`;

/** Gift-tag outline (w×h): notched top corners and a punched hole. */
export function tagPath(w: number, h: number, notch = 70) {
  return `M${notch} 0H${w - notch}L${w} ${notch}V${h - 10}Q${w} ${h} ${w - 10} ${h}H10Q0 ${h} 0 ${h - 10}V${notch}Z`;
}

/** Woven banig-style placemat pattern (two-tone diagonal weave). */
export function weaveDefs(id: string, a = "#C99B62", b = "#A8774A", s = 28) {
  return `<pattern id="${id}" width="${s * 2}" height="${s * 2}" patternUnits="userSpaceOnUse"><rect width="${s * 2}" height="${s * 2}" fill="${a}"/><rect x="0" y="0" width="${s}" height="${s}" fill="${b}"/><rect x="${s}" y="${s}" width="${s}" height="${s}" fill="${b}"/><path d="M0 ${s / 2}H${s}M${s} ${s * 1.5}H${s * 2}M${s * 1.5} 0V${s}M${s / 2} ${s}V${s * 2}" stroke="#000" stroke-opacity=".12" stroke-width="1"/></pattern>`;
}

/** Capiz panes laid explicitly over (x,y,w,h): each shell its own pearly tint with growth rings. Uses capizGridDefs(). */
export function capizGrid(x: number, y: number, w: number, h: number, cell = 64, seed = 4, wood = "#4E321D", skip?: { x: number; y: number; w: number; h: number }[]) {
  const r = rng(seed);
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wood}"/>`;
  const p = 3;
  for (let yy = y; yy < y + h; yy += cell) for (let xx = x; xx < x + w; xx += cell) {
    if (skip?.some((b) => xx + cell > b.x && xx < b.x + b.w && yy + cell > b.y && yy < b.y + b.h)) continue;
    const k = Math.floor(r() * 4);
    const px = xx + p, py = yy + p, ps = cell - 2 * p;
    const ox = px + ps * (0.15 + r() * 0.2), oy = py + ps * (0.75 + r() * 0.2);
    let rings = "";
    for (let i = 1; i <= 4; i++) rings += `<path d="M${r1(ox - ps * 0.18 * i)} ${r1(oy)}A${r1(ps * 0.18 * i)} ${r1(ps * 0.16 * i)} 0 0 1 ${r1(ox + ps * 0.18 * i)} ${r1(oy)}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="1.1"/>`;
    s += `<rect x="${px}" y="${py}" width="${ps}" height="${ps}" rx="2" fill="url(#cg${k})"/><g clip-path="none">${rings}</g>`;
  }
  return s;
}
export function capizGridDefs() {
  const tints = [["#FFF6E2", "#F1DDBF"], ["#FCEDEB", "#EBCFD4"], ["#F0F4EE", "#D5E3DF"], ["#FFF2D2", "#EBCB92"]];
  return tints.map(([a, b], i) => `<radialGradient id="cg${i}" cx=".3" cy=".25" r="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join("");
}

/** Dark table wood: gradient and fine grain lines (deterministic). Needs woodDefs(). */
export function woodTable(w: number, h: number, seed = 3, vertical = false) {
  const r = rng(seed);
  let s = `<rect width="${w}" height="${h}" fill="url(#woodT)"/>`;
  const n = Math.floor((vertical ? w : h) / 9);
  for (let i = 0; i < n; i++) {
    const p = i * 9 + r() * 6;
    const a = 2 + r() * 5, f = 0.004 + r() * 0.004;
    let d = "";
    for (let t = 0; t <= (vertical ? h : w); t += 24) {
      const o = p + a * Math.sin(t * f + i);
      d += (t ? "L" : "M") + (vertical ? `${r1(o)} ${t}` : `${t} ${r1(o)}`);
    }
    s += `<path d="${d}" fill="none" stroke="${r() < 0.5 ? "#000" : "#E0A870"}" stroke-opacity="${r1(0.04 + r() * 0.06)}" stroke-width="${r1(1 + r() * 1.5)}"/>`;
  }
  return s + `<rect width="${w}" height="${h}" fill="url(#woodV)"/>`;
}
export const woodDefs = `<linearGradient id="woodT" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A2C1C"/><stop offset=".5" stop-color="#3A2216"/><stop offset="1" stop-color="#2A170E"/></linearGradient><radialGradient id="woodV" cx=".5" cy=".45" r=".8"><stop offset=".4" stop-color="#FFB060" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>`;

/** Fork and knife either side of a plate at (cx,cy) radius R. */
export function cutlery(cx: number, cy: number, R: number, color = "url(#brass)") {
  const fx = cx - R - 34, kx = cx + R + 34, top = cy - R * 0.75, bot = cy + R * 0.75;
  return `<rect x="${fx - 4}" y="${top + 52}" width="8" height="${bot - top - 52}" rx="4" fill="${color}"/><path d="M${fx - 14} ${top}v40q0 14 14 14q14 0 14-14v-40" fill="none" stroke="${color}" stroke-width="5"/><path d="M${fx - 5} ${top}v36M${fx + 5} ${top}v36" stroke="${color}" stroke-width="4"/>` +
    `<path d="M${kx - 6} ${top}q16 10 12 80h-12z" fill="${color}"/><rect x="${kx - 6}" y="${top + 80}" width="10" height="${bot - top - 80}" rx="4" fill="${color}"/>`;
}
