import type { AccentRoles } from "@/lib/theme/accents";
import type { LookDefinition, OrnamentId, TextureId } from "./schema";

/**
 * Look ornaments and textures (decision D31), drawn in-house as deterministic, parametric SVG.
 * Client-safe and pure: the same function feeds the keepsake export (a data-URI image Satori
 * rasterizes), the DOM preview (the same data URI) and signage (inline elements).
 *
 * Rules this file keeps by construction:
 * - **Edge band only.** Every ornament is clipped to a frame `band` wide along the surface's edges
 *   (`frameClip`). The compositions keep every photo, name and mark further in than that
 *   (`looks.test.ts` checks the geometry), so an ornament can't touch a guest's photo.
 * - **Closed colors.** Colors come from the look's registry palette and the accent registry, never
 *   from host input, so nothing host-entered is interpolated into SVG.
 * - **Deterministic.** "Random" placements (confetti, sparkles, grain) come from a seeded PRNG, so a
 *   preview and its export are identical and a re-download is byte-identical.
 *
 * `botanical-corners` and `calado-border` are geometric placeholders for commissioned, hand-drawn
 * Filipino illustration (design-direction.md → "Occasions and looks"; docs/progress.md lists what
 * the illustrator must supply). They keep the same band and colors as the art that replaces them.
 */

/** Placeholder ornaments awaiting commissioned art. */
export const PLACEHOLDER_ORNAMENTS: ReadonlySet<OrnamentId> = new Set(["botanical-corners", "calado-border"]);

/** Keepsake ornament band, in canvas pixels. Every composition keeps content further in (≥ 56). */
export const KEEPSAKE_BAND = 40;

/** What an ornament sits on: the look's paper (or white/tint), a dark field, or the accent fill. */
export type OrnamentTone = "paper" | "night" | "fill";

type Palette = { primary: string; secondary: string; tertiary: string; ground: string; opacity: number };

function palette(look: LookDefinition, accent: AccentRoles, tone: OrnamentTone): Palette {
  const onAccent = look.accentUse === "ornament";
  if (tone === "fill") {
    return { primary: accent.fillText, secondary: accent.fillText, tertiary: accent.fillText, ground: accent.fill, opacity: 0.5 };
  }
  if (tone === "night") {
    return {
      primary: onAccent ? accent.onDark : look.palette.detail,
      secondary: look.palette.detail,
      tertiary: "#FFFFFF",
      ground: look.palette.night,
      opacity: 0.9,
    };
  }
  return {
    primary: onAccent ? accent.base : look.palette.detail,
    secondary: look.palette.detail,
    tertiary: onAccent ? accent.onDark : look.palette.muted,
    ground: look.palette.paper,
    opacity: 1,
  };
}

// ------------------------------------------------------------------------------------ helpers

const r3 = (v: number) => Math.round(v * 100) / 100;

function seedOf(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** mulberry32: small, fast, deterministic. */
function prng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Points spaced about `step` apart along the band's centre line, all four sides. */
function perimeter(w: number, h: number, inset: number, step: number): { x: number; y: number; side: "t" | "r" | "b" | "l" }[] {
  const points: { x: number; y: number; side: "t" | "r" | "b" | "l" }[] = [];
  const run = (length: number) => Math.max(1, Math.round(length / step));
  const nx = run(w - 2 * inset);
  const ny = run(h - 2 * inset);
  for (let i = 0; i <= nx; i++) {
    const x = inset + ((w - 2 * inset) * i) / nx;
    points.push({ x, y: inset, side: "t" }, { x, y: h - inset, side: "b" });
  }
  for (let i = 1; i < ny; i++) {
    const y = inset + ((h - 2 * inset) * i) / ny;
    points.push({ x: inset, y, side: "l" }, { x: w - inset, y, side: "r" });
  }
  return points;
}

/** The band: the surface minus its inner rectangle (even-odd), relative to the surface's origin. */
export function frameClipPath(w: number, h: number, band: number): string {
  return `M0 0H${r3(w)}V${r3(h)}H0Z M${band} ${band}V${r3(h - band)}H${r3(w - band)}V${band}Z`;
}

function corners(w: number, h: number): { x: number; y: number; sx: 1 | -1; sy: 1 | -1 }[] {
  return [
    { x: 0, y: 0, sx: 1, sy: 1 },
    { x: w, y: 0, sx: -1, sy: 1 },
    { x: 0, y: h, sx: 1, sy: -1 },
    { x: w, y: h, sx: -1, sy: -1 },
  ];
}

function star(cx: number, cy: number, r: number, fill: string): string {
  const k = r * 0.22;
  return `<path d="M${r3(cx)} ${r3(cy - r)}Q${r3(cx + k)} ${r3(cy - k)} ${r3(cx + r)} ${r3(cy)}Q${r3(cx + k)} ${r3(cy + k)} ${r3(cx)} ${r3(cy + r)}Q${r3(cx - k)} ${r3(cy + k)} ${r3(cx - r)} ${r3(cy)}Q${r3(cx - k)} ${r3(cy - k)} ${r3(cx)} ${r3(cy - r)}Z" fill="${fill}"/>`;
}

// ---------------------------------------------------------------------------------- ornaments

/** The ornament's elements in surface coordinates (0,0 → w,h), unclipped. */
function ornamentBody(id: OrnamentId, w: number, h: number, b: number, c: Palette, seed: string): string {
  const s = b / 40;
  const out: string[] = [];
  const rect = (inset: number, stroke: number, color: string, extra = "") =>
    out.push(
      `<rect x="${r3(inset)}" y="${r3(inset)}" width="${r3(w - 2 * inset)}" height="${r3(h - 2 * inset)}" fill="none" stroke="${color}" stroke-width="${r3(stroke)}"${extra}/>`,
    );
  const random = prng(seedOf(`${id}:${seed}:${w}x${h}`));

  switch (id) {
    case "none":
      return "";
    case "keyline":
      rect(b * 0.55, 1.6 * s, c.primary);
      break;
    case "double-rule":
      rect(b * 0.4, 3 * s, c.primary);
      rect(b * 0.68, 1.2 * s, c.primary);
      break;
    case "corner-ticks":
      for (const k of corners(w, h)) {
        const at = (dx: number, dy: number) => `${r3(k.x + k.sx * dx)} ${r3(k.y + k.sy * dy)}`;
        out.push(
          `<path d="M${at(b * 0.12, b * 0.72)}H${r3(k.x + k.sx * b * 0.55)}M${at(b * 0.72, b * 0.12)}V${r3(k.y + k.sy * b * 0.55)}" stroke="${c.primary}" stroke-width="${r3(2.2 * s)}" fill="none"/>`,
        );
      }
      break;
    case "deco-corners":
      rect(b * 0.78, 1 * s, c.primary);
      for (const k of corners(w, h)) {
        const at = (dx: number, dy: number) => `${r3(k.x + k.sx * dx)} ${r3(k.y + k.sy * dy)}`;
        for (const [inset, arm, stroke] of [
          [0.22, 5.2, 2.4],
          [0.44, 4, 1.4],
          [0.62, 2.8, 1],
        ] as const) {
          out.push(
            `<path d="M${at(inset * b, arm * b)}L${at(inset * b, inset * b)}L${at(arm * b, inset * b)}" stroke="${c.primary}" stroke-width="${r3(stroke * s)}" fill="none"/>`,
          );
        }
        const d = b * 0.16;
        const cx = k.x + k.sx * b * 0.78;
        const cy = k.y + k.sy * b * 0.78;
        out.push(`<path d="M${r3(cx)} ${r3(cy - d)}L${r3(cx + d)} ${r3(cy)}L${r3(cx)} ${r3(cy + d)}L${r3(cx - d)} ${r3(cy)}Z" fill="${c.primary}"/>`);
      }
      break;
    case "sparkles": {
      for (const p of perimeter(w, h, b * 0.5, b * 2.6)) {
        const jx = (random() - 0.5) * b * 0.5;
        const jy = (random() - 0.5) * b * 0.5;
        const size = b * (0.14 + random() * 0.24);
        out.push(star(p.x + jx, p.y + jy, size, random() < 0.7 ? c.primary : c.tertiary));
      }
      break;
    }
    case "confetti": {
      const colors = [c.primary, c.secondary, c.tertiary];
      for (const p of perimeter(w, h, b * 0.5, b * 0.95)) {
        const x = p.x + (random() - 0.5) * b * 0.7;
        const y = p.y + (random() - 0.5) * b * 0.7;
        const fill = colors[Math.floor(random() * colors.length)];
        if (random() < 0.35) {
          out.push(`<circle cx="${r3(x)}" cy="${r3(y)}" r="${r3(b * (0.07 + random() * 0.06))}" fill="${fill}"/>`);
        } else {
          const lw = b * (0.1 + random() * 0.08);
          const lh = b * (0.28 + random() * 0.18);
          const angle = Math.round(random() * 180);
          out.push(
            `<rect x="${r3(x - lw / 2)}" y="${r3(y - lh / 2)}" width="${r3(lw)}" height="${r3(lh)}" rx="${r3(lw * 0.3)}" fill="${fill}" transform="rotate(${angle} ${r3(x)} ${r3(y)})"/>`,
          );
        }
      }
      break;
    }
    case "dots-border":
      for (const p of perimeter(w, h, b * 0.5, b * 0.9)) {
        out.push(`<circle cx="${r3(p.x)}" cy="${r3(p.y)}" r="${r3(b * 0.15)}" fill="${c.primary}"/>`);
      }
      break;
    case "retro-stripes": {
      const colors = [c.primary, c.secondary, c.tertiary];
      colors.forEach((fill, i) => {
        const y = b * (0.12 + i * 0.27);
        const hh = b * 0.17;
        out.push(`<rect x="0" y="${r3(y)}" width="${r3(w)}" height="${r3(hh)}" fill="${fill}"/>`);
        out.push(`<rect x="0" y="${r3(h - y - hh)}" width="${r3(w)}" height="${r3(hh)}" fill="${fill}"/>`);
      });
      break;
    }
    case "pop-blocks": {
      const arm = Math.min(w, h) * 0.22;
      const t = b * 0.62;
      const [tl, tr, bl, br] = corners(w, h);
      for (const k of [tl, br]) {
        const x0 = k.sx === 1 ? 0 : w - arm;
        const y0 = k.sy === 1 ? 0 : h - t;
        out.push(`<rect x="${r3(x0)}" y="${r3(y0)}" width="${r3(arm)}" height="${r3(t)}" fill="${c.primary}"/>`);
        const x1 = k.sx === 1 ? 0 : w - t;
        const y1 = k.sy === 1 ? 0 : h - arm;
        out.push(`<rect x="${r3(x1)}" y="${r3(y1)}" width="${r3(t)}" height="${r3(arm)}" fill="${c.primary}"/>`);
      }
      for (const k of [tr, bl]) {
        const size = b * 0.8;
        const x = k.sx === 1 ? b * 0.1 : w - b * 0.1 - size;
        const y = k.sy === 1 ? b * 0.1 : h - b * 0.1 - size;
        out.push(`<rect x="${r3(x)}" y="${r3(y)}" width="${r3(size)}" height="${r3(size)}" fill="${c.secondary}"/>`);
      }
      break;
    }
    case "scallop-border":
      for (const p of perimeter(w, h, 0, b * 0.9)) {
        out.push(`<circle cx="${r3(p.x)}" cy="${r3(p.y)}" r="${r3(b * 0.42)}" fill="${c.primary}" fill-opacity=".55"/>`);
      }
      for (const p of perimeter(w, h, b * 0.72, b * 0.9)) {
        out.push(`<circle cx="${r3(p.x)}" cy="${r3(p.y)}" r="${r3(b * 0.06)}" fill="${c.primary}"/>`);
      }
      break;
    case "perforation": {
      // An airmail-style edge in two tones, and a perforated rule inside it.
      const step = b * 0.9;
      const stripe = (x: number, y: number, horizontal: boolean, i: number) => {
        const fill = i % 2 ? c.primary : c.secondary;
        const k = b * 0.36;
        const d = horizontal
          ? `M${r3(x)} ${r3(y)}h${r3(step * 0.5)}l${r3(-k)} ${r3(k)}h${r3(-step * 0.5)}Z`
          : `M${r3(x)} ${r3(y)}v${r3(step * 0.5)}l${r3(k)} ${r3(-k)}v${r3(-step * 0.5)}Z`;
        out.push(`<path d="${d}" fill="${fill}"/>`);
      };
      for (let i = 0, x = 0; x < w + step; i++, x += step / 2) {
        stripe(x, 0, true, i);
        stripe(x - b * 0.36, h - b * 0.36, true, i);
      }
      for (let i = 0, y = 0; y < h + step; i++, y += step / 2) {
        stripe(0, y, false, i);
        stripe(w - b * 0.36, y - b * 0.36, false, i);
      }
      rect(b * 0.7, 1.6 * s, c.tertiary, ` stroke-dasharray="${r3(4 * s)} ${r3(5 * s)}"`);
      break;
    }
    case "sprockets": {
      const holeW = b * 0.42;
      const holeH = b * 0.3;
      out.push(`<rect x="0" y="0" width="${r3(b * 0.9)}" height="${r3(h)}" fill="${c.primary}"/>`);
      out.push(`<rect x="${r3(w - b * 0.9)}" y="0" width="${r3(b * 0.9)}" height="${r3(h)}" fill="${c.primary}"/>`);
      const step = b * 0.72;
      for (let y = step / 2; y < h; y += step) {
        for (const x of [b * 0.24, w - b * 0.24 - holeW]) {
          out.push(`<rect x="${r3(x)}" y="${r3(y - holeH / 2)}" width="${r3(holeW)}" height="${r3(holeH)}" rx="${r3(holeH * 0.28)}" fill="${c.ground}"/>`);
        }
      }
      break;
    }
    case "botanical-corners":
      // PLACEHOLDER (commissioned botanical illustration): a stem with paired leaves per corner.
      for (const k of corners(w, h)) {
        for (const along of ["x", "y"] as const) {
          const length = b * 5.2;
          const at = (u: number, v: number) =>
            along === "x" ? { x: k.x + k.sx * u, y: k.y + k.sy * v } : { x: k.x + k.sx * v, y: k.y + k.sy * u };
          const a = at(b * 0.3, b * 0.55);
          const m = at(length * 0.5, b * 0.2);
          const e = at(length, b * 0.5);
          out.push(
            `<path d="M${r3(a.x)} ${r3(a.y)}Q${r3(m.x)} ${r3(m.y)} ${r3(e.x)} ${r3(e.y)}" stroke="${c.primary}" stroke-width="${r3(1.6 * s)}" fill="none"/>`,
          );
          for (let i = 1; i <= 5; i++) {
            const t = i / 6;
            const p = at(b * 0.3 + (length - b * 0.3) * t, b * (0.5 - 0.3 * Math.sin(Math.PI * t)));
            const angle = (along === "x" ? 0 : 90) + (i % 2 ? 35 : -35) * k.sx * k.sy;
            out.push(
              `<ellipse cx="${r3(p.x)}" cy="${r3(p.y)}" rx="${r3(b * 0.26)}" ry="${r3(b * 0.1)}" fill="${i % 2 ? c.primary : c.secondary}" fill-opacity=".85" transform="rotate(${angle} ${r3(p.x)} ${r3(p.y)})"/>`,
            );
          }
        }
      }
      break;
    case "calado-border":
      // PLACEHOLDER (commissioned calado/piña lace illustration): eyelets between two fine rules.
      rect(b * 0.18, 1 * s, c.primary);
      rect(b * 0.82, 1 * s, c.primary);
      for (const p of perimeter(w, h, b * 0.5, b * 0.6)) {
        out.push(`<circle cx="${r3(p.x)}" cy="${r3(p.y)}" r="${r3(b * 0.14)}" fill="none" stroke="${c.primary}" stroke-width="${r3(1.3 * s)}"/>`);
      }
      for (const p of perimeter(w, h, b * 0.5, b * 0.6)) {
        const d = b * 0.07;
        const x = p.side === "t" || p.side === "b" ? p.x + b * 0.3 : p.x;
        const y = p.side === "l" || p.side === "r" ? p.y + b * 0.3 : p.y;
        out.push(`<path d="M${r3(x)} ${r3(y - d)}L${r3(x + d)} ${r3(y)}L${r3(x)} ${r3(y + d)}L${r3(x - d)} ${r3(y)}Z" fill="${c.secondary}"/>`);
      }
      break;
  }
  return out.join("");
}

/**
 * Inline ornament markup for an SVG document (signage), confined to the band of the rectangle at
 * (`x`, `y`). Empty for `none`.
 */
export function ornamentElements(
  id: OrnamentId,
  box: { x: number; y: number; width: number; height: number },
  band: number,
  look: LookDefinition,
  accent: AccentRoles,
  tone: OrnamentTone,
  seed = "",
): string {
  const c = palette(look, accent, tone);
  const body = ornamentBody(id, box.width, box.height, band, c, seed);
  if (!body) return "";
  const clip = `ff-orn-${id}`;
  return (
    `<defs><clipPath id="${clip}"><path d="${frameClipPath(box.width, box.height, band)}" clip-rule="evenodd"/></clipPath></defs>` +
    `<g transform="translate(${r3(box.x)} ${r3(box.y)})" clip-path="url(#${clip})" opacity="${c.opacity}">${body}</g>`
  );
}

function svgDocument(w: number, h: number, inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
}

function dataUri(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/** A keepsake ornament layer as a data URI covering the whole canvas, or null for `none`. */
export function keepsakeOrnament(
  look: LookDefinition,
  accent: AccentRoles,
  canvas: { width: number; height: number },
  tone: OrnamentTone,
  seed: string,
): string | null {
  const id = look.ornaments.keepsake;
  if (id === "none") return null;
  const c = palette(look, accent, tone);
  const body = ornamentBody(id, canvas.width, canvas.height, KEEPSAKE_BAND, c, seed);
  return dataUri(
    svgDocument(
      canvas.width,
      canvas.height,
      `<defs><clipPath id="b"><path d="${frameClipPath(canvas.width, canvas.height, KEEPSAKE_BAND)}" clip-rule="evenodd"/></clipPath></defs><g clip-path="url(#b)" opacity="${c.opacity}">${body}</g>`,
    ),
  );
}

// ----------------------------------------------------------------------------------- textures

function textureBody(id: TextureId, w: number, h: number, look: LookDefinition): string {
  const ink = look.palette.ink;
  switch (id) {
    case "none":
      return "";
    case "grain": {
      const random = prng(seedOf(`grain:${look.id}`));
      const specks: string[] = [];
      for (let i = 0; i < 90; i++) {
        specks.push(`<rect x="${r3(random() * 120)}" y="${r3(random() * 120)}" width="1.4" height="1.4" fill-opacity="${r3(0.05 + random() * 0.08)}"/>`);
      }
      return `<defs><pattern id="t" width="120" height="120" patternUnits="userSpaceOnUse"><g fill="${ink}">${specks.join("")}</g></pattern></defs><rect width="${w}" height="${h}" fill="url(#t)"/>`;
    }
    case "linen":
      return `<defs><pattern id="t" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 .5H6M.5 0V6" stroke="${ink}" stroke-opacity=".035" stroke-width="1"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#t)"/>`;
    case "dots":
      return `<defs><pattern id="t" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.6" fill="${look.palette.detail}" fill-opacity=".28"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#t)"/>`;
  }
}

/** The look's paper texture over a whole canvas, as a data URI, or null for `none`. */
export function keepsakeTexture(look: LookDefinition, canvas: { width: number; height: number }): string | null {
  const body = textureBody(look.surface.texture, canvas.width, canvas.height, look);
  return body ? dataUri(svgDocument(canvas.width, canvas.height, body)) : null;
}
