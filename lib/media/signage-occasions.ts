import type { OccasionKey } from "@/lib/looks/occasions";
import type { Rect } from "./signage-layout";

/**
 * Each occasion's sign design (decision D33; design-direction.md → "Occasion keepsakes and
 * signage"). The occasion owns the sign's form: the identity field's outline, where the name and
 * lockup align, and the QR card's border. The look still owns finish (face, night, ornament). Other
 * has no entry, so its signs are exactly the original ones.
 *
 * Pure geometry, consumed by `signage-layout.ts` (which places everything) and drawn by
 * `signage.ts`. What never changes: the QR plate (white, untouched quiet zone, nothing inside),
 * the brackets, the scan copy, the join line, the brand lockup and the accent band. A shape only
 * ever clips the field; a frame only ever runs in the QR card's outer margin, and the tests hold
 * both clear of the plate, the brackets and every text.
 */

export type FieldShapeKind = "arch" | "ticket" | "pennant" | "scallop" | "slant" | "inset" | "perforated" | "deckle" | "bevel";
export type QrFrameKind = "arch" | "ticket" | "bunting" | "scallop" | "slashes" | "rule" | "perforated" | "double" | "garland" | "corners";

export type OccasionSignDesign = {
  field: FieldShapeKind;
  /** Name, meta and lockup alignment inside the field. */
  align: "start" | "middle";
  qrFrame: QrFrameKind;
};

/**
 * The host-picked sign designs (D34), closed keys stored in `events.sign_design` (the column's
 * check constraint lists the same keys). An occasion with more than one design offers the host a
 * choice; the first is its default, and a Free event is always served the default.
 */
export const SIGN_DESIGN_KEYS = ["invitation", "botanical", "editorial"] as const;
export type SignDesignKey = (typeof SIGN_DESIGN_KEYS)[number];

export function isSignDesignKey(value: unknown): value is SignDesignKey {
  return typeof value === "string" && (SIGN_DESIGN_KEYS as readonly string[]).includes(value);
}

export type SignDesignOption = { key: SignDesignKey; label: string; design: OccasionSignDesign };

export const OCCASION_SIGN_OPTIONS: Partial<Record<OccasionKey, readonly SignDesignOption[]>> = {
  wedding: [
    { key: "invitation", label: "Invitation", design: { field: "deckle", align: "middle", qrFrame: "double" } },
    { key: "botanical", label: "Botanical", design: { field: "arch", align: "middle", qrFrame: "garland" } },
    { key: "editorial", label: "Editorial", design: { field: "bevel", align: "start", qrFrame: "corners" } },
  ],
};

/** The designs a host may pick for the occasion: empty when there is nothing to choose. */
export function signDesignOptions(occasion: OccasionKey | undefined | null): readonly SignDesignOption[] {
  const options = (occasion && OCCASION_SIGN_OPTIONS[occasion]) || [];
  return options.length > 1 ? options : [];
}

/**
 * The design key a sign is drawn with: the stored pick when the occasion offers it and the plan
 * allows choosing (`allLooks`, the same gate as a look), else null (the occasion's default).
 */
export function resolveSignDesign(
  occasion: OccasionKey | undefined | null,
  stored: string | null | undefined,
  features: { allLooks: boolean },
): SignDesignKey | null {
  if (!features.allLooks || !isSignDesignKey(stored)) return null;
  return signDesignOptions(occasion).some((o) => o.key === stored) ? stored : null;
}

export const OCCASION_SIGN_DESIGNS: Partial<Record<OccasionKey, OccasionSignDesign>> = {
  wedding: OCCASION_SIGN_OPTIONS.wedding![0].design,
  debut: { field: "ticket", align: "middle", qrFrame: "ticket" },
  birthday: { field: "pennant", align: "start", qrFrame: "bunting" },
  christening: { field: "scallop", align: "middle", qrFrame: "scallop" },
  party: { field: "slant", align: "start", qrFrame: "slashes" },
  corporate: { field: "inset", align: "start", qrFrame: "rule" },
  reunion: { field: "perforated", align: "start", qrFrame: "perforated" },
};

/** The occasion's design: the picked one when the occasion offers it, else its default. */
export function signDesignFor(occasion: OccasionKey | undefined | null, pick?: SignDesignKey | null): OccasionSignDesign | null {
  if (!occasion) return null;
  const picked = pick ? OCCASION_SIGN_OPTIONS[occasion]?.find((o) => o.key === pick) : undefined;
  return picked?.design ?? OCCASION_SIGN_DESIGNS[occasion] ?? null;
}

/** Every design any occasion can draw (defaults and picks), for the tests. */
export function allSignDesigns(): { occasion: OccasionKey; pick: SignDesignKey | null; design: OccasionSignDesign }[] {
  const out: { occasion: OccasionKey; pick: SignDesignKey | null; design: OccasionSignDesign }[] = [];
  for (const [occasion, design] of Object.entries(OCCASION_SIGN_DESIGNS) as [OccasionKey, OccasionSignDesign][]) {
    const options = OCCASION_SIGN_OPTIONS[occasion];
    if (options) for (const o of options) out.push({ occasion, pick: o.key, design: o.design });
    else out.push({ occasion, pick: null, design });
  }
  return out;
}

/** Which field edge meets the white scan side: the bottom (poster, table number) or the right. */
export type BoundaryEdge = "bottom" | "right";

export type FieldShape = {
  kind: FieldShapeKind;
  /** The outline as an SVG path, in sign units. */
  d: string;
  /** How deep the outline cuts in from the field rectangle at its deepest. */
  depth: number;
};

const f = (n: number) => Math.round(n * 1000) / 1000;

function shapeDepth(field: Rect): number {
  return Math.round(Math.min(field.width, field.height) * 0.04 * 10) / 10;
}

function archRadius(field: Rect): number {
  return Math.min(field.width / 2, field.height * 0.4);
}

function ticketRadius(field: Rect): number {
  return Math.min(field.width, field.height) * 0.09;
}

/** The slant's drop: twice the depth on a tall poster field, about the depth elsewhere. */
function slantDepth(field: Rect, edge: BoundaryEdge): number {
  const d = shapeDepth(field);
  if (edge === "right") return d;
  return field.height > 500 ? 2 * d : d * 1.1;
}

/** The deckle's torn-edge depth: a little under the shared depth. */
function deckleDepth(field: Rect): number {
  return shapeDepth(field) * 0.7;
}

/** The bevel's chamfer: cut at 45° from every corner. */
function bevelCut(field: Rect): number {
  return Math.min(field.width, field.height) * 0.07;
}

function perfRadius(field: Rect): number {
  return Math.max(5, shapeDepth(field) * 0.55);
}

/** The field's outline for the occasion. */
export function fieldShape(kind: FieldShapeKind, field: Rect, edge: BoundaryEdge): FieldShape {
  const { x, y, width: w, height: h } = field;
  const d = shapeDepth(field);
  switch (kind) {
    case "arch": {
      const r = archRadius(field);
      return {
        kind,
        depth: r,
        d: `M${f(x)} ${f(y + h)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h)}Z`,
      };
    }
    case "ticket": {
      const r = ticketRadius(field);
      return {
        kind,
        depth: r,
        d:
          `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 0 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}` +
          `A${f(r)} ${f(r)} 0 0 0 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 0 ${f(x)} ${f(y + h - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 0 ${f(x + r)} ${f(y)}Z`,
      };
    }
    case "pennant":
    case "scallop": {
      // Teeth (pennant) or bites (scallop) along the boundary edge, `d` deep.
      const length = edge === "bottom" ? w : h;
      const n = Math.max(3, Math.round(length / (d * (kind === "pennant" ? 2.6 : 2.2))));
      const step = length / n;
      let path: string;
      if (edge === "bottom") {
        path = `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h - d)}`;
        for (let i = n - 1; i >= 0; i--) {
          const x0 = x + (i + 1) * step;
          const x1 = x + i * step;
          path +=
            kind === "pennant"
              ? `L${f((x0 + x1) / 2)} ${f(y + h)}L${f(x1)} ${f(y + h - d)}`
              : `A${f(step / 2)} ${f(d)} 0 0 1 ${f(x1)} ${f(y + h - d)}`;
        }
        path += "Z";
      } else {
        path = `M${f(x)} ${f(y)}H${f(x + w - d)}`;
        for (let i = 0; i < n; i++) {
          const y0 = y + i * step;
          const y1 = y + (i + 1) * step;
          path +=
            kind === "pennant"
              ? `L${f(x + w)} ${f((y0 + y1) / 2)}L${f(x + w - d)} ${f(y1)}`
              : `A${f(d)} ${f(step / 2)} 0 0 1 ${f(x + w - d)} ${f(y1)}`;
        }
        path += `H${f(x)}Z`;
      }
      return { kind, depth: d, d: path };
    }
    case "slant": {
      const s = slantDepth(field, edge);
      const path =
        edge === "bottom"
          ? `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h - s)}L${f(x)} ${f(y + h)}Z`
          : `M${f(x)} ${f(y)}H${f(x + w - s)}L${f(x + w)} ${f(y + h)}H${f(x)}Z`;
      return { kind, depth: s, d: path };
    }
    case "inset": {
      const m = d;
      const r = d * 1.2;
      const [ix, iy, iw, ih] = [x + m, y + m, w - 2 * m, h - 2 * m];
      return {
        kind,
        depth: m,
        d: `M${f(ix + r)} ${f(iy)}H${f(ix + iw - r)}Q${f(ix + iw)} ${f(iy)} ${f(ix + iw)} ${f(iy + r)}V${f(iy + ih - r)}Q${f(ix + iw)} ${f(iy + ih)} ${f(ix + iw - r)} ${f(iy + ih)}H${f(ix + r)}Q${f(ix)} ${f(iy + ih)} ${f(ix)} ${f(iy + ih - r)}V${f(iy + r)}Q${f(ix)} ${f(iy)} ${f(ix + r)} ${f(iy)}Z`,
      };
    }
    case "deckle": {
      // Handmade paper: an uneven, deterministic torn edge along the boundary, never past `dd`.
      const dd = deckleDepth(field);
      const length = edge === "bottom" ? w : h;
      const n = Math.max(6, Math.round(length / (dd * 0.9)));
      const step = length / n;
      // A fixed sequence, so the same field always tears the same way.
      const frac = (v: number) => ((v % 1) + 1) % 1;
      const jag = (i: number) => dd * (0.25 + 0.75 * frac(Math.sin(i * 12.9898) * 43758.5453));
      let path: string;
      if (edge === "bottom") {
        path = `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h - dd)}`;
        for (let i = n - 1; i >= 0; i--) path += `L${f(x + i * step + step / 2)} ${f(y + h - dd + jag(i))}L${f(x + i * step)} ${f(y + h - dd)}`;
        path += "Z";
      } else {
        path = `M${f(x)} ${f(y)}H${f(x + w - dd)}`;
        for (let i = 0; i < n; i++) path += `L${f(x + w - dd + jag(i))} ${f(y + i * step + step / 2)}L${f(x + w - dd)} ${f(y + (i + 1) * step)}`;
        path += `H${f(x)}Z`;
      }
      return { kind, depth: dd, d: path };
    }
    case "bevel": {
      const c = bevelCut(field);
      return {
        kind,
        depth: c,
        d: `M${f(x + c)} ${f(y)}H${f(x + w - c)}L${f(x + w)} ${f(y + c)}V${f(y + h - c)}L${f(x + w - c)} ${f(y + h)}H${f(x + c)}L${f(x)} ${f(y + h - c)}V${f(y + c)}Z`,
      };
    }
    case "perforated": {
      // A stamp: the rectangle, with round bites drawn out of every edge (evenodd holes).
      const r = perfRadius(field);
      const gap = r * 3.2;
      const holes: string[] = [];
      const nx = Math.max(2, Math.round(w / gap));
      const ny = Math.max(2, Math.round(h / gap));
      const circle = (cx: number, cy: number) => `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
      for (let i = 1; i < nx; i++) holes.push(circle(x + (i * w) / nx, y), circle(x + (i * w) / nx, y + h));
      for (let i = 1; i < ny; i++) holes.push(circle(x, y + (i * h) / ny), circle(x + w, y + (i * h) / ny));
      return { kind, depth: r, d: `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z${holes.join("")}` };
    }
  }
}

/**
 * Whether `rect` lies inside the field's outline. Used by the tests (every text and the lockup
 * stay inside the shape) and nowhere on a render path.
 */
export function shapeContains(kind: FieldShapeKind, field: Rect, edge: BoundaryEdge, rect: Rect): boolean {
  const { x, y, width: w, height: h } = field;
  const inRect = (rx: number, ry: number, rw: number, rh: number) =>
    rect.x >= rx - 1e-6 && rect.y >= ry - 1e-6 && rect.x + rect.width <= rx + rw + 1e-6 && rect.y + rect.height <= ry + rh + 1e-6;
  const cornerPoints: [number, number][] = [
    [rect.x, rect.y],
    [rect.x + rect.width, rect.y],
    [rect.x, rect.y + rect.height],
    [rect.x + rect.width, rect.y + rect.height],
  ];
  const d = shapeDepth(field);
  switch (kind) {
    case "arch": {
      if (!inRect(x, y, w, h)) return false;
      const r = archRadius(field);
      return cornerPoints.every(([px, py]) => {
        if (py >= y + r) return true;
        if (px < x + r) return Math.hypot(px - (x + r), py - (y + r)) <= r + 1e-6;
        if (px > x + w - r) return Math.hypot(px - (x + w - r), py - (y + r)) <= r + 1e-6;
        return true;
      });
    }
    case "ticket": {
      if (!inRect(x, y, w, h)) return false;
      const r = ticketRadius(field);
      const corners: [number, number][] = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
      return cornerPoints.every(([px, py]) => corners.every(([cx, cy]) => Math.hypot(px - cx, py - cy) >= r - 1e-6));
    }
    case "pennant":
    case "scallop":
      return edge === "bottom" ? inRect(x, y, w, h - d) : inRect(x, y, w - d, h);
    case "slant": {
      const sd = slantDepth(field, edge);
      return edge === "bottom" ? inRect(x, y, w, h - sd) : inRect(x, y, w - sd, h);
    }
    case "inset": {
      const m = d;
      const r = d * 1.2;
      if (!inRect(x + m, y + m, w - 2 * m, h - 2 * m)) return false;
      const centres: [number, number][] = [[x + m + r, y + m + r], [x + w - m - r, y + m + r], [x + m + r, y + h - m - r], [x + w - m - r, y + h - m - r]];
      return cornerPoints.every(([px, py]) =>
        centres.every(([cx, cy]) => {
          const outX = (cx < x + w / 2 ? px < cx : px > cx);
          const outY = (cy < y + h / 2 ? py < cy : py > cy);
          return !(outX && outY) || Math.hypot(px - cx, py - cy) <= r + 1e-6;
        }),
      );
    }
    case "perforated": {
      const r = perfRadius(field);
      return inRect(x + r, y + r, w - 2 * r, h - 2 * r);
    }
    case "deckle": {
      const dd = deckleDepth(field);
      return edge === "bottom" ? inRect(x, y, w, h - dd) : inRect(x, y, w - dd, h);
    }
    case "bevel": {
      if (!inRect(x, y, w, h)) return false;
      const c = bevelCut(field);
      // Inside every chamfer: distance along each corner's diagonal at least the cut.
      return cornerPoints.every(
        ([px, py]) =>
          px - x + (py - y) >= c - 1e-6 &&
          x + w - px + (py - y) >= c - 1e-6 &&
          px - x + (y + h - py) >= c - 1e-6 &&
          x + w - px + (y + h - py) >= c - 1e-6,
      );
    }
  }
}

/** A QR card frame: its path and the rectangles its stroke covers (for the intersection tests). */
export type QrFrame = { kind: QrFrameKind; strokeD: string; fillD: string; stroke: number; bounds: Rect[] };

/**
 * The QR card's occasion border, drawn only in the outer margin (between the card edge and the
 * 32-unit safe inset's content), never near the plate or a text line.
 */
export function qrFrame(kind: QrFrameKind, width: number, bottom: number): QrFrame {
  const e = 16;
  const r = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x: Math.min(x0, x1), y: Math.min(y0, y1), width: Math.abs(x1 - x0), height: Math.abs(y1 - y0) });
  const sides = (inset: number, pad: number): Rect[] => [
    r(inset - pad, inset - pad, width - inset + pad, inset + pad),
    r(inset - pad, bottom - inset - pad, width - inset + pad, bottom - inset + pad),
    r(inset - pad, inset - pad, inset + pad, bottom - inset + pad),
    r(width - inset - pad, inset - pad, width - inset + pad, bottom - inset + pad),
  ];
  const box = (inset: number) => `M${inset} ${inset}H${width - inset}V${bottom - inset}H${inset}Z`;
  switch (kind) {
    case "arch":
      // The top edge rises in a shallow arch; the rest is a plain rule.
      return {
        kind,
        stroke: 3,
        fillD: "",
        strokeD: `M${e} ${bottom - e}V30Q${width / 2} -6 ${width - e} 30V${bottom - e}Z`,
        bounds: [r(e - 2, 10, width - e + 2, 32), ...sides(e, 2).slice(1)],
      };
    case "ticket": {
      const n = 14;
      const cy = bottom / 2;
      return {
        kind,
        stroke: 3,
        fillD: "",
        strokeD: `M${e} ${e}H${width - e}V${cy - n}A${n} ${n} 0 0 0 ${width - e} ${cy + n}V${bottom - e}H${e}V${cy + n}A${n} ${n} 0 0 0 ${e} ${cy - n}Z`,
        bounds: [...sides(e, 2), r(e - 2, cy - n - 2, e + n + 2, cy + n + 2), r(width - e - n - 2, cy - n - 2, width - e + 2, cy + n + 2)],
      };
    }
    case "bunting": {
      const flags: string[] = [];
      const count = 14;
      const step = (width - 2 * e) / count;
      for (let i = 0; i < count; i++) {
        const a = e + i * step + 3;
        const b = e + (i + 1) * step - 3;
        flags.push(`M${f(a)} ${e}L${f(b)} ${e}L${f((a + b) / 2)} 36Z`);
      }
      return { kind, stroke: 3, strokeD: box(e), fillD: flags.join(""), bounds: [...sides(e, 2), r(e, e, width - e, 37)] };
    }
    case "scallop": {
      const inset = 18;
      const bump = 7;
      const w = width - 2 * inset;
      const h = bottom - 2 * inset;
      const nx = Math.round(w / (2 * bump));
      const ny = Math.round(h / (2 * bump));
      const sx = w / nx;
      const sy = h / ny;
      let d = `M${inset} ${inset}`;
      for (let i = 0; i < nx; i++) d += `A${f(sx / 2)} ${bump} 0 0 1 ${f(inset + (i + 1) * sx)} ${inset}`;
      for (let i = 0; i < ny; i++) d += `A${bump} ${f(sy / 2)} 0 0 1 ${width - inset} ${f(inset + (i + 1) * sy)}`;
      for (let i = 0; i < nx; i++) d += `A${f(sx / 2)} ${bump} 0 0 1 ${f(width - inset - (i + 1) * sx)} ${bottom - inset}`;
      for (let i = 0; i < ny; i++) d += `A${bump} ${f(sy / 2)} 0 0 1 ${inset} ${f(bottom - inset - (i + 1) * sy)}`;
      return { kind, stroke: 2.5, strokeD: `${d}Z`, fillD: "", bounds: sides(inset, bump + 2) };
    }
    case "slashes": {
      const parts: string[] = [];
      const corner = (cx: number, cy: number, sx: number, sy: number) => {
        for (let k = 0; k < 3; k++) {
          const o = 8 + k * 9;
          parts.push(`M${cx + sx * o} ${cy}L${cx} ${cy + sy * o}`);
        }
      };
      corner(12, 12, 1, 1);
      corner(width - 12, 12, -1, 1);
      corner(12, bottom - 12, 1, -1);
      corner(width - 12, bottom - 12, -1, -1);
      const k = 8 + 2 * 9 + 3;
      return {
        kind,
        stroke: 4,
        fillD: "",
        strokeD: parts.join(""),
        bounds: [r(10, 10, 12 + k, 12 + k), r(width - 12 - k, 10, width - 10, 12 + k), r(10, bottom - 12 - k, 12 + k, bottom - 10), r(width - 12 - k, bottom - 12 - k, width - 10, bottom - 10)],
      };
    }
    case "rule":
      return { kind, stroke: 2, strokeD: box(14) + box(22), fillD: "", bounds: [...sides(14, 1.5), ...sides(22, 1.5)] };
    case "double": {
      // An invitation's double rule, with a small diamond at the middle of the top and bottom.
      const inner = 24;
      const dm = 7;
      const diamond = (cx: number, cy: number) => `M${f(cx)} ${f(cy - dm)}L${f(cx + dm)} ${f(cy)}L${f(cx)} ${f(cy + dm)}L${f(cx - dm)} ${f(cy)}Z`;
      const cx = width / 2;
      return {
        kind,
        stroke: 1.5,
        strokeD: box(14) + box(inner),
        fillD: diamond(cx, 14) + diamond(cx, bottom - 14),
        bounds: [...sides(14, 1), ...sides(inner, 1), r(cx - dm - 1, 14 - dm - 1, cx + dm + 1, 14 + dm + 1), r(cx - dm - 1, bottom - 14 - dm - 1, cx + dm + 1, bottom - 14 + dm + 1)],
      };
    }
    case "garland": {
      // Leaf sprigs climbing from each corner along the card's edges, on a fine rule.
      const leaves: string[] = [];
      const leaf = (cx: number, cy: number, angle: number) => {
        const len = 13;
        const wid = 5;
        const ca = Math.cos(angle);
        const sa = Math.sin(angle);
        const tip = [cx + ca * len, cy + sa * len];
        const nx = -sa * wid;
        const ny = ca * wid;
        const mx = (cx + tip[0]) / 2;
        const my = (cy + tip[1]) / 2;
        return `M${f(cx)} ${f(cy)}Q${f(mx + nx)} ${f(my + ny)} ${f(tip[0])} ${f(tip[1])}Q${f(mx - nx)} ${f(my - ny)} ${f(cx)} ${f(cy)}Z`;
      };
      const sprig = (cx: number, cy: number, dx: number, dy: number) => {
        // Along the edge (dx, dy), alternating leaves angled off it.
        const along = Math.atan2(dy, dx);
        for (let k = 0; k < 5; k++) {
          const px = cx + dx * (8 + k * 15);
          const py = cy + dy * (8 + k * 15);
          leaves.push(leaf(px, py, along + (k % 2 ? 0.6 : -0.6)));
        }
      };
      const g = 16;
      sprig(g, g, 1, 0); sprig(g, g, 0, 1);
      sprig(width - g, g, -1, 0); sprig(width - g, g, 0, 1);
      sprig(g, bottom - g, 1, 0); sprig(g, bottom - g, 0, -1);
      sprig(width - g, bottom - g, -1, 0); sprig(width - g, bottom - g, 0, -1);
      const reach = 8 + 4 * 15 + 14;
      const k = 10;
      return {
        kind,
        stroke: 1.25,
        strokeD: box(g),
        fillD: leaves.join(""),
        bounds: [
          ...sides(g, 1),
          r(g - k, g - k, g + reach, g + k), r(g - k, g - k, g + k, g + reach),
          r(width - g - reach, g - k, width - g + k, g + k), r(width - g - k, g - k, width - g + k, g + reach),
          r(g - k, bottom - g - k, g + reach, bottom - g + k), r(g - k, bottom - g - reach, g + k, bottom - g + k),
          r(width - g - reach, bottom - g - k, width - g + k, bottom - g + k), r(width - g - k, bottom - g - reach, width - g + k, bottom - g + k),
        ],
      };
    }
    case "corners": {
      // Editorial crop corners: an L at each corner, no full border.
      const c = 14;
      const len = 54;
      const parts = [
        `M${c} ${c + len}V${c}H${c + len}`,
        `M${width - c - len} ${c}H${width - c}V${c + len}`,
        `M${c} ${bottom - c - len}V${bottom - c}H${c + len}`,
        `M${width - c - len} ${bottom - c}H${width - c}V${bottom - c - len}`,
      ];
      const p = 2.5;
      return {
        kind,
        stroke: 4,
        strokeD: parts.join(""),
        fillD: "",
        bounds: [
          r(c - p, c - p, c + len + p, c + p), r(c - p, c - p, c + p, c + len + p),
          r(width - c - len - p, c - p, width - c + p, c + p), r(width - c - p, c - p, width - c + p, c + len + p),
          r(c - p, bottom - c - p, c + len + p, bottom - c + p), r(c - p, bottom - c - len - p, c + p, bottom - c + p),
          r(width - c - len - p, bottom - c - p, width - c + p, bottom - c + p), r(width - c - p, bottom - c - len - p, width - c + p, bottom - c + p),
        ],
      };
    }
    case "perforated": {
      const dots: string[] = [];
      const inset = 18;
      const rr = 3.5;
      const step = 16;
      const circle = (cx: number, cy: number) => `M${f(cx - rr)} ${f(cy)}a${rr} ${rr} 0 1 0 ${2 * rr} 0a${rr} ${rr} 0 1 0 ${-2 * rr} 0Z`;
      const nx = Math.round((width - 2 * inset) / step);
      const ny = Math.round((bottom - 2 * inset) / step);
      for (let i = 0; i <= nx; i++) {
        const cx = inset + (i * (width - 2 * inset)) / nx;
        dots.push(circle(cx, inset), circle(cx, bottom - inset));
      }
      for (let i = 1; i < ny; i++) {
        const cy = inset + (i * (bottom - 2 * inset)) / ny;
        dots.push(circle(inset, cy), circle(width - inset, cy));
      }
      return { kind, stroke: 0, strokeD: "", fillD: dots.join(""), bounds: sides(inset, rr + 1) };
    }
  }
}
