import "server-only";

import QRCode from "qrcode";
import sharp from "sharp";
import { LOCKUP, LOGO_TONES, lockupMarkup } from "@/lib/brand/logo";
import { coverCrop, type CropFocus } from "@/lib/keepsakes/crop";
import { keepsakeDate } from "@/lib/keepsakes/context";
import type { AccentRoles } from "@/lib/theme/accents";
import { measureText, outlineText } from "./signage-fonts";
import type { SignageFormat } from "./signage-formats";
import {
  INK,
  NIGHT,
  WHITE,
  layoutSignage,
  type Rect,
  type SignageCode,
  type SignageLayout,
} from "./signage-layout";
import { escapeXml } from "./svg";
import { formatJoinCode, JOIN_CODE_PLACEHOLDER } from "@/lib/join-code/code";
import { ornamentElements } from "@/lib/looks/ornaments";
import type { LookDefinition } from "@/lib/looks/schema";
import type { OccasionKey } from "@/lib/looks/occasions";
import type { SignDesignKey } from "./signage-occasions";

export { SIGNAGE_FORMATS, isSignageFormat, type SignageFormat } from "./signage-formats";

/**
 * Event signage (product.md §11.3, architecture §7c, decision D19): five formats of one themed
 * system, each a self-contained SVG rendered on demand and never persisted. The same function
 * draws the host's Look preview and the download; only the QR input differs.
 *
 * - Text is outlined from the bundled brand fonts (`signage-fonts.ts`) and the QR is a vector
 *   path, so a file prints and displays identically everywhere with nothing to load.
 * - The theme image is pre-cropped to the field (the `coverCrop` rule, focus 50% 35%) and
 *   embedded as a data URI: never a storage URL.
 * - The only event data this takes is the closed `SignageInput` below. There is no field for a
 *   destination: a live QR's value comes only from `liveSignageQr`.
 */

declare const liveCaptureUrl: unique symbol;
/** `{origin}/e/{event_token}` of an activated event; only `liveSignageQr` makes one. */
export type LiveCaptureUrl = string & { readonly [liveCaptureUrl]: true };

/**
 * `live` carries the real capture link. `preview` carries nothing at all: it draws a bundled,
 * non-decodable placeholder, so a Draft preview holds no URL or token even if screenshotted.
 */
export type SignageQr =
  | { kind: "live"; captureUrl: LiveCaptureUrl; joinCode: string | null }
  | { kind: "preview" };

/**
 * The live QR for an activated event with a current token; otherwise null (no code exists). The
 * join code travels with it: both come from the same activated event and the same token (D32),
 * so a sign can't pair one event's QR with another's code, and a preview has neither.
 */
export function liveSignageQr(
  event: { activated_at: string | null; event_token: string | null; join_code?: string | null },
  origin: string,
): SignageQr | null {
  if (!event.activated_at || !event.event_token) return null;
  return {
    kind: "live",
    captureUrl: `${origin}/e/${event.event_token}` as LiveCaptureUrl,
    joinCode: event.join_code ?? null,
  };
}

export { joinPageAddress } from "@/lib/join-code/code";

export const PREVIEW_QR: SignageQr = { kind: "preview" };

export type SignageInput = {
  eventName: string;
  /** `event_date` ("YYYY-MM-DD"), or null. */
  eventDate: string | null;
  /** Without "#". */
  hashtag: string | null;
  accent: AccentRoles;
  /** The normalized theme image, already authorized by the caller. Unused by the QR and table-number formats. */
  themeImage: Buffer | null;
  qr: SignageQr;
  /** `joinPageAddress(origin)`: where the join line sends guests who can't scan. */
  joinAddress: string;
  /** The table-number card's number, 1–100. Required by that format; the others ignore it. */
  tableNumber?: number;
  /** The event's look (D31), already gated by plan (`effectiveLook`). Absent = Original. */
  look?: LookDefinition;
  /** The event's occasion (D33): the sign's form. Absent or Other = the original signs. */
  occasion?: OccasionKey;
  /** The host's design among the occasion's (D34), already plan-gated. Absent = its default. */
  signDesign?: SignDesignKey | null;
};

export type SignageRenderOptions = {
  /** Long edge of the embedded theme image. Previews use a smaller one; the crop is identical. */
  imageMaxEdge?: number;
};

/** The field crop: centred across, biased to the upper third where faces are. */
export const SIGNAGE_IMAGE_FOCUS: CropFocus = { x: 0.5, y: 0.35 };

/** Fixed, never a host choice (architecture §7c). */
const ERROR_CORRECTION = "M" as const;

export async function renderEventSignage(
  format: SignageFormat,
  input: SignageInput,
  options: SignageRenderOptions = {},
): Promise<{ svg: string; layout: SignageLayout }> {
  const matrix = input.qr.kind === "live" ? qrMatrix(input.qr.captureUrl) : null;
  const code: SignageCode = matrix ? { kind: "live", modules: matrix.size } : { kind: "preview" };
  const layout = layoutSignage(
    format,
    {
      name: input.eventName,
      dateLabel: keepsakeDate(input.eventDate)?.label ?? null,
      hashtag: input.hashtag ? input.hashtag.replace(/^#/, "") || null : null,
      accent: input.accent,
      hasImage: formatTakesImage(format) && input.themeImage !== null,
      code,
      tableNumber: input.tableNumber,
      ...(input.look && input.look.id !== "original" ? { look: input.look } : {}),
      ...(input.occasion && input.occasion !== "other" ? { occasion: input.occasion } : {}),
      ...(input.signDesign ? { signDesign: input.signDesign } : {}),
      join:
        input.qr.kind === "live" && input.qr.joinCode
          ? { address: input.joinAddress, code: formatJoinCode(input.qr.joinCode), placeholder: false }
          : { address: input.joinAddress, code: JOIN_CODE_PLACEHOLDER, placeholder: true },
    },
    { measure: measureText },
  );
  const image = layout.image && input.themeImage
    ? await fieldImage(input.themeImage, layout.image, options.imageMaxEdge ?? 2400)
    : null;
  // An image that can't be decoded degrades to the no-image field rather than failing the sign.
  const finalLayout = layout.image && !image ? layoutWithoutImage(layout, input.accent) : layout;
  const ornament =
    finalLayout.ornament && input.look
      ? ornamentElements(finalLayout.ornament.id, finalLayout.ornament.box, finalLayout.ornament.band, input.look, input.accent, "night", format)
      : "";
  return { svg: writeSvg(finalLayout, input.eventName, image, matrix, ornament), layout: finalLayout };
}

/** The QR format is all white; table-number cards keep the number dominant (architecture §7c). */
export function formatTakesImage(format: SignageFormat): boolean {
  return format !== "qr" && format !== "table-number";
}

export async function renderEventSignageSvg(
  format: SignageFormat,
  input: SignageInput,
  options?: SignageRenderOptions,
): Promise<string> {
  return (await renderEventSignage(format, input, options)).svg;
}

function layoutWithoutImage(layout: SignageLayout, accent: AccentRoles): SignageLayout {
  return { ...layout, image: null, glow: layout.field?.ownGround ? null : { color: accent.base } };
}

// ------------------------------------------------------------------------------------ QR

type QrMatrix = { size: number; dark: (row: number, col: number) => boolean };

function qrMatrix(value: string): QrMatrix {
  const qr = QRCode.create(value, { errorCorrectionLevel: ERROR_CORRECTION });
  return { size: qr.modules.size, dark: (row, col) => Boolean(qr.modules.get(row, col)) };
}

/** One path of row runs: ink modules only, nothing else inside the plate. */
function qrPath(matrix: QrMatrix, rect: Rect, moduleSize: number): string {
  const parts: string[] = [];
  for (let row = 0; row < matrix.size; row++) {
    let col = 0;
    while (col < matrix.size) {
      if (!matrix.dark(row, col)) {
        col++;
        continue;
      }
      const start = col;
      while (col < matrix.size && matrix.dark(row, col)) col++;
      const x = n(rect.x + start * moduleSize);
      const y = n(rect.y + row * moduleSize);
      const w = n(rect.x + col * moduleSize) - x;
      const h = n(rect.y + (row + 1) * moduleSize) - y;
      parts.push(`M${x} ${y}h${n(w)}v${n(h)}h${n(-w)}z`);
    }
  }
  return `<path d="${parts.join("")}" fill="${INK}" shape-rendering="crispEdges"/>`;
}

/**
 * The Draft placeholder (board §09–10): the real code's footprint as a pale dot field with no
 * finder patterns (so it neither decodes nor looks like a working code) and a PREVIEW label.
 * It is a fixed pattern: nothing about it comes from the event.
 */
function placeholder(rect: Rect): string {
  const s = rect.width;
  const step = s / 22;
  const r = n(s * 0.0059);
  const dots: string[] = [];
  for (let row = 0; row < 22; row++) {
    for (let col = 0; col < 22; col++) {
      dots.push(`<circle cx="${n(rect.x + step / 2 + col * step)}" cy="${n(rect.y + step / 2 + row * step)}" r="${r}"/>`);
    }
  }
  const box = { width: s * 0.78, height: s * 0.3 };
  return (
    `<rect x="${n(rect.x)}" y="${n(rect.y)}" width="${n(s)}" height="${n(s)}" rx="${n(s * 0.04)}" fill="#F5F4F8"/>` +
    `<g fill="#C9C2DC">${dots.join("")}</g>` +
    `<rect x="${n(rect.x + (s - box.width) / 2)}" y="${n(rect.y + (s - box.height) / 2)}" width="${n(box.width)}" height="${n(box.height)}" rx="${n(s * 0.054)}" fill="${WHITE}" stroke="#C9C2DC" stroke-width="${n(s * 0.006)}" stroke-dasharray="${n(s * 0.02)} ${n(s * 0.014)}"/>`
  );
}

// ------------------------------------------------------------------------------------ image

/** The theme image cropped to exactly the field's shape, as a JPEG data URI. */
async function fieldImage(bytes: Buffer, box: Rect, maxEdge: number): Promise<string | null> {
  try {
    const meta = await sharp(bytes).metadata();
    if (!meta.width || !meta.height) return null;
    const crop = coverCrop(meta.width, meta.height, box.width, box.height, SIGNAGE_IMAGE_FOCUS);
    let pipeline = sharp(bytes).extract(crop);
    if (Math.max(crop.width, crop.height) > maxEdge) {
      pipeline = pipeline.resize({ width: maxEdge, height: maxEdge, fit: "inside" });
    }
    const jpeg = await pipeline.flatten({ background: NIGHT }).jpeg({ quality: 86 }).toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  } catch (error) {
    console.warn("signage: theme image unusable, drawing the no-image field", error);
    return null;
  }
}

// ------------------------------------------------------------------------------------ writer

function n(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function rect(r: Rect, fill: string, extra = ""): string {
  return `<rect x="${n(r.x)}" y="${n(r.y)}" width="${n(r.width)}" height="${n(r.height)}" fill="${fill}"${extra}/>`;
}

function fieldMarkup(layout: SignageLayout, image: string | null): string {
  const f = layout.field;
  if (!f) return "";
  if (image && layout.image) {
    const [a, b, c] = f.scrim;
    const tint = f.tint ?? f.night;
    return (
      `<defs><clipPath id="ff-field"><rect x="${n(f.x)}" y="${n(f.y)}" width="${n(f.width)}" height="${n(f.height)}"/></clipPath>` +
      `<linearGradient id="ff-scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint}" stop-opacity="${a}"/><stop offset=".5" stop-color="${tint}" stop-opacity="${b}"/><stop offset="1" stop-color="${tint}" stop-opacity="${c}"/></linearGradient></defs>` +
      `<g clip-path="url(#ff-field)"><image href="${image}" x="${n(f.x)}" y="${n(f.y)}" width="${n(f.width)}" height="${n(f.height)}" preserveAspectRatio="xMidYMid slice"/>` +
      rect(f, "url(#ff-scrim)") +
      `</g>`
    );
  }
  const glow = layout.glow?.color ?? f.night;
  return (
    `<defs><radialGradient id="ff-glow" cx="0.9" cy="0" r="0.9"><stop offset="0" stop-color="${glow}" stop-opacity=".6"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="ff-glow2" cx="0" cy="1" r="0.7"><stop offset="0" stop-color="${glow}" stop-opacity=".22"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>` +
    rect(f, f.night) +
    rect(f, "url(#ff-glow)") +
    rect(f, "url(#ff-glow2)")
  );
}

/**
 * The field and its ornament, clipped to the occasion's outline (D33). Without an occasion shape
 * the markup is exactly the original's.
 */
function shapedField(layout: SignageLayout, field: string, ornament: string): string[] {
  // Unshaped (Other): the original lines, including the original's empty field line on the QR card.
  if (!layout.shape) return [field, ...(ornament ? [ornament] : [])];
  const marks = layout.marks.filter((m) => m.on === "field").map((m) => m.svg).join("");
  const markup = field + ornament + marks;
  if (!markup) return [];
  return [
    `<defs><clipPath id="ff-shape"><path d="${layout.shape.d}" clip-rule="evenodd"/></clipPath></defs>`,
    `<g clip-path="url(#ff-shape)">${markup}</g>`,
  ];
}

/** The QR card's occasion border (D33), in its outer margin only. */
function frameMarkup(layout: SignageLayout): string[] {
  const frame = layout.frame;
  if (!frame) return [];
  return [
    ...(frame.strokeD ? [`<path d="${frame.strokeD}" fill="none" stroke="${frame.color}" stroke-width="${frame.stroke}" stroke-linejoin="round" stroke-linecap="round"/>`] : []),
    ...(frame.fillD ? [`<path d="${frame.fillD}" fill="${frame.color}"/>`] : []),
  ];
}

function bracketsMarkup(layout: SignageLayout): string {
  const { corners, arm, stroke, color } = layout.brackets;
  return corners
    .map(
      ({ x, y, dx, dy }) =>
        `<path d="M${n(x)} ${n(y + dy * arm)}V${n(y)}H${n(x + dx * arm)}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join("");
}

function writeSvg(layout: SignageLayout, eventName: string, image: string | null, matrix: QrMatrix | null, ornament: string): string {
  const { width, height, lockup, plate, code, band } = layout;
  const tone = LOGO_TONES[lockup.tone];
  const scale = lockup.height / LOCKUP.height;
  const title = `${eventName.normalize("NFC").trim()} · FiveFrames`;
  const codeMarkup =
    code.kind === "live" && matrix ? qrPath(matrix, code.rect, code.moduleSize) : placeholder(code.rect);

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">`,
    `<title>${escapeXml(title)}</title>`,
    rect({ x: 0, y: 0, width, height }, WHITE),
    ...shapedField(layout, fieldMarkup(layout, image), ornament),
    ...frameMarkup(layout),
    ...layout.marks.filter((m) => m.on === "scan").map((m) => m.svg),
    `<g transform="translate(${n(lockup.x)} ${n(lockup.y)}) scale(${n(scale * 1e6) / 1e6})">${lockupMarkup(tone)}</g>`,
    ...layout.texts
      .filter((t) => t.role !== "previewLabel" && t.role !== "previewNote")
      .map((t) => outlineText(t.text, t.style, t.x, t.baseline, t.fill, t.opacity)),
    bracketsMarkup(layout),
    `<rect x="${n(plate.x)}" y="${n(plate.y)}" width="${n(plate.width)}" height="${n(plate.height)}" rx="${n(plate.rx)}" fill="${WHITE}"/>`,
    codeMarkup,
    ...layout.texts
      .filter((t) => t.role === "previewLabel" || t.role === "previewNote")
      .map((t) => outlineText(t.text, t.style, t.x, t.baseline, t.fill, t.opacity)),
    rect(band, band.fill),
    `</svg>`,
  ].join("\n");
}
