/* Corporate (D34): guilloche (rosettes and border bands), art-deco frames and fans, laurel,
   an embossed medallion, a lanyard strap and a decorative barcode. Original parametric drawings. */
import { r1, rng } from "./ornament-math";

/** Guilloche rosette: overlapping epitrochoid-like loops. */
export function rosette(cx: number, cy: number, R: number, stroke = "url(#g1)", n = 18, k = 7, amp = 0.16, sw = 1, layers = 2) {
  let s = "";
  for (let L = 0; L < layers; L++) {
    const rr = R * (1 - L * 0.22);
    for (let j = 0; j < n; j++) {
      const ph = (j / n) * Math.PI * 2 / k;
      let d = "";
      for (let t = 0; t <= 360; t += 2) {
        const a = (t * Math.PI) / 180;
        const r = rr * (1 - amp + amp * Math.cos(k * a + ph * k));
        d += (t ? "L" : "M") + r1(cx + r * Math.cos(a)) + " " + r1(cy + r * Math.sin(a));
      }
      s += `<path d="${d}Z" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-opacity=".75"/>`;
    }
  }
  return s;
}
/** A guilloche band running round a rectangle: interlaced sine waves between two rules. */
export function guillocheFrame(x: number, y: number, w: number, h: number, band = 30, stroke = "url(#g1)", waves = 5, period = 26) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${stroke}" stroke-width="2"/><rect x="${x + band}" y="${y + band}" width="${w - 2 * band}" height="${h - 2 * band}" fill="none" stroke="${stroke}" stroke-width="2"/>`;
  const side = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy, ny = ux;
    let o = "";
    for (let wv = 0; wv < waves; wv++) {
      const ph = (wv / waves) * Math.PI * 2;
      let d = "";
      for (let t = 0; t <= len; t += 3) {
        const off = (band / 2 - 4) * Math.sin((t / period) * Math.PI * 2 + ph);
        d += (t ? "L" : "M") + r1(x1 + ux * t + nx * off) + " " + r1(y1 + uy * t + ny * off);
      }
      o += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width=".9" stroke-opacity=".8"/>`;
    }
    return o;
  };
  const m = band / 2;
  s += side(x + band, y + m, x + w - band, y + m) + side(x + band, y + h - m, x + w - band, y + h - m) + side(x + m, y + band, x + m, y + h - band) + side(x + w - m, y + band, x + w - m, y + h - band);
  [[x + m, y + m], [x + w - m, y + m], [x + m, y + h - m], [x + w - m, y + h - m]].forEach(([cx, cy]) => { s += rosette(cx, cy, band * 0.5, stroke, 8, 5, 0.25, 0.8, 1); });
  return s;
}
/** Art-deco frame: a double rule with stepped corners and a sunburst fan centred on top and bottom. */
export function decoFrame(x: number, y: number, w: number, h: number, stroke = "url(#g1)", step = 22, fans = true) {
  const st = (k: number) => {
    const o = k * 12, s2 = step;
    const X = x - o, Y = y - o, Wd = w + 2 * o, Ht = h + 2 * o;
    return `<path d="M${X + s2} ${Y}H${X + Wd - s2}V${Y + s2}H${X + Wd}V${Y + Ht - s2}H${X + Wd - s2}V${Y + Ht}H${X + s2}V${Y + Ht - s2}H${X}V${Y + s2}H${X + s2}Z" fill="none" stroke="${stroke}" stroke-width="${k ? 1.2 : 2.5}"/>`;
  };
  let s = st(0) + st(1) + st(2);
  if (fans) {
    [[x + w / 2, y - 24, -1], [x + w / 2, y + h + 24, 1]].forEach(([cx, cy, dir]) => { s += fan(cx as number, cy as number, 64, dir as number, stroke); });
  }
  return s;
}
/** A deco sunburst fan, opening up (dir=-1) or down (dir=1). */
export function fan(cx: number, cy: number, R: number, dir = -1, stroke = "url(#g1)", n = 9) {
  let s = `<path d="M${cx - R} ${cy}A${R} ${R} 0 0 ${dir < 0 ? 1 : 0} ${cx + R} ${cy}" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M${cx - R * 0.6} ${cy}A${R * 0.6} ${R * 0.6} 0 0 ${dir < 0 ? 1 : 0} ${cx + R * 0.6} ${cy}" fill="none" stroke="${stroke}" stroke-width="1.2"/>`;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    const ex = cx + R * Math.cos(a), ey = cy + dir * -R * Math.sin(a) * -1;
    s += `<path d="M${cx} ${cy}L${r1(ex)} ${r1(cy + (dir < 0 ? R * Math.sin(a) : -R * Math.sin(a)))}" stroke="${stroke}" stroke-width="1.2"/>`;
    void ey;
  }
  // A straight rule has a zero-height box, so an objectBoundingBox gradient would paint nothing: a rect.
  return s + `<rect x="${cx - R - 40}" y="${cy - 1}" width="${2 * R + 80}" height="2" fill="${stroke}"/>`;
}
/** Laurel: two branches rising from the bottom of a circle (cx,cy,R) towards its sides, `span` degrees each. */
export function laurel(cx: number, cy: number, R: number, fill = "url(#g1)", span = 120, n = 11, size = 1) {
  let s = "";
  const P = (dir: number, u: number) => { const a = ((90 + dir * u * span) * Math.PI) / 180; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
  for (const dir of [-1, 1]) {
    let d = "";
    for (let i = 0; i <= 40; i++) { const [x, y] = P(dir, i / 40); d += (i ? "L" : "M") + r1(x) + " " + r1(y); }
    s += `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${r1(3 * size)}" stroke-linecap="round"/>`;
    for (let i = 1; i <= n; i++) {
      const u = i / (n + 0.5);
      const [x, y] = P(dir, u), [x2, y2] = P(dir, u + 0.01);
      const tang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
      const L = 34 * size * (1 - u * 0.3), Wd = 12 * size * (1 - u * 0.3);
      [-38, 38].forEach((sp) => {
        s += `<ellipse cx="${r1(L / 2)}" cy="0" rx="${r1(L / 2)}" ry="${r1(Wd / 2)}" fill="${fill}" transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(tang + sp)})"/>`;
      });
    }
    const [tx, ty] = P(dir, 1), [tx2, ty2] = P(dir, 1.01);
    s += `<ellipse cx="${r1(17 * size)}" cy="0" rx="${r1(17 * size)}" ry="${r1(6 * size)}" fill="${fill}" transform="translate(${r1(tx)} ${r1(ty)}) rotate(${r1((Math.atan2(ty2 - ty, tx2 - tx) * 180) / Math.PI)})"/>`;
  }
  return s;
}
/** Gold medallion ring with guilloche, around a circle of radius r at (cx,cy). */
export function medallion(cx: number, cy: number, r: number, ring = 46) {
  const R = r + ring;
  let s = `<circle cx="${cx}" cy="${cy}" r="${R + 6}" fill="#000" fill-opacity=".35"/><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#g1)"/>`;
  s += rosette(cx, cy, r + ring * 0.5, "#6E4A12", 36, 36, 0.05, 0.9, 1);
  s += `<circle cx="${cx}" cy="${cy}" r="${R - 4}" fill="none" stroke="#FFF2C0" stroke-opacity=".7" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="none" stroke="#5A3A0E" stroke-width="4"/>`;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    s += `<path d="M${r1(cx + (R - 2) * Math.cos(a))} ${r1(cy + (R - 2) * Math.sin(a))}L${r1(cx + (R - 10) * Math.cos(a))} ${r1(cy + (R - 10) * Math.sin(a))}" stroke="#6E4A12" stroke-width="2"/>`;
  }
  return s;
}
/** A gold seal: scalloped disc with rosette, plus ribbon tails. */
export function goldSeal(cx: number, cy: number, R: number, ribbon = "#14213D") {
  let d = "";
  const n = 32;
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? R : R * 0.92;
    d += (i ? "L" : "M") + r1(cx + rr * Math.cos(a)) + " " + r1(cy + rr * Math.sin(a));
  }
  const tail = (dir: number) => `<path d="M${cx + dir * R * 0.2} ${cy}L${cx + dir * R * 0.75} ${cy + R * 1.7}L${cx + dir * R * 0.5} ${cy + R * 1.5}L${cx + dir * R * 0.3} ${cy + R * 1.78}L${cx - dir * R * 0.15} ${cy + R * 0.2}Z" fill="${ribbon}"/>`;
  return tail(-1) + tail(1) + `<path d="${d}Z" fill="url(#g1)"/><circle cx="${cx}" cy="${cy}" r="${R * 0.74}" fill="none" stroke="#6E4A12" stroke-width="2"/>` + rosette(cx, cy, R * 0.62, "#6E4A12", 14, 6, 0.22, 0.9, 2);
}
/** A decorative barcode in a w×h box. */
export function barcode(x: number, y: number, w: number, h: number, color = "#111", seed = 3) {
  const r = rng(seed);
  let s = "", px = x;
  while (px < x + w) { const bw = 1 + Math.floor(r() * 4); if (r() > 0.4) s += `<rect x="${r1(px)}" y="${y}" width="${bw}" height="${h}" fill="${color}"/>`; px += bw + 1; }
  return s;
}

/** A decorative line-chart motif (not data): a few rising polylines with end dots, in a w×h box at (x,y). */
export function chartMotif(x: number, y: number, w: number, h: number, colors = ["#B5683A", "#8FA59A", "#10282B"], seed = 5) {
  const r = rng(seed);
  let s = "";
  colors.forEach((c, k) => {
    let d = "", py = y + h * (0.8 - k * 0.12);
    const pts: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const px = x + (w * i) / 8;
      py = Math.max(y + 4, Math.min(y + h - 4, py - h * (0.02 + r() * 0.12) + h * (r() < 0.25 ? 0.12 : 0)));
      pts.push([px, py]);
      d += (i ? "L" : "M") + r1(px) + " " + r1(py);
    }
    s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${k ? 2 : 3}" stroke-linejoin="round"/>`;
    const [ex, ey] = pts[pts.length - 1];
    s += `<circle cx="${r1(ex)}" cy="${r1(ey)}" r="${k ? 4 : 6}" fill="${c}"/>`;
  });
  for (let i = 0; i <= 4; i++) s += `<rect x="${x}" y="${r1(y + (h * i) / 4)}" width="${w}" height="1" fill="#10282B" fill-opacity=".12"/>`;
  return s;
}
