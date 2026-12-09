import type { AccentRoles } from "@/lib/theme/accents";
import { LOOK_FONTS } from "@/lib/looks/fonts";
import type { LookDefinition, OrnamentId } from "@/lib/looks/schema";
import { lockupWidth } from "@/lib/brand/logo";
import type { SignageFormat } from "./signage-formats";
import type { TextMeasurer, TextStyle } from "./signage-fonts";
import type { OccasionKey } from "@/lib/looks/occasions";
import { fieldShape, qrFrame, signDesignFor, type BoundaryEdge, type SignDesignKey, type FieldShape, type QrFrame } from "./signage-occasions";
import { signMarks, type SignMark } from "./signage-marks";

/**
 * Signage geometry (docs/design-direction.md → "Signage"; board section 09). Pure: it turns the
 * event's presentation data into positioned rectangles and text lines, and the writer in
 * `signage.ts` only draws what this returns. That split is what lets the unit tests check
 * scannability as geometry — the plate, its quiet zone, and that nothing else touches it —
 * instead of comparing pixels.
 *
 * Every format is one system: an identity field (theme image or night + accent glow) carrying
 * the lockup, name, date and hashtag; a white scan side with the QR plate and the fixed copy; and
 * a thin accent band. The QR format is the all-white exception, with no field and no image.
 * The table-number card puts its number in the field, above the name, and never takes the image.
 *
 * The QR plate is never themed: it is white, it always rests on white, its padding is at least
 * four modules at every size, and nothing — image, tint, bracket, text — is drawn inside it.
 */

export type Rect = { x: number; y: number; width: number; height: number };

export const INK = "#15141A";
export const INK_MUTED = "#6B6A75";
export const NIGHT = "#141414";
export const WHITE = "#FFFFFF";

export const GUEST_INSTRUCTION = "Scan. You have five frames.";
export const NO_APP_REASSURANCE = "No app. No account.";
export const PREVIEW_LABEL = "PREVIEW";
export const PREVIEW_NOTE = "Not a working code";
export const TABLE_LABEL = "TABLE";
/** The join-code line under the scan copy (D32; design-direction.md → Join code). */
export const JOIN_PROMPT = "Can’t scan? Go to ";
export const JOIN_SEPARATOR = " · ";

/** A QR's quiet zone, in modules (ISO/IEC 18004). */
export const QUIET_ZONE_MODULES = 4;
/**
 * The plate is sized for a 29-module symbol (version 3), the smallest a capture URL can produce
 * (a 22-character token plus `/e/` and an origin is already 34+ bytes). Larger symbols keep the
 * format's QR size and get a wider quiet zone; a smaller one would shrink to keep four modules.
 */
const REFERENCE_MODULES = 29;

export type SignageCode = { kind: "live"; modules: number } | { kind: "preview" };

export type SignageContent = {
  name: string;
  /** "Sat, 18 Oct 2026", or null when the event has no date. */
  dateLabel: string | null;
  /** Without "#". */
  hashtag: string | null;
  accent: AccentRoles;
  /** Whether a theme image is available; only the field formats draw it. */
  hasImage: boolean;
  code: SignageCode;
  /** The table-number card's number (1–100); required by that format, ignored by the others. */
  tableNumber?: number;
  /**
   * The join line: the join page's address without a scheme (`fiveframes.app/join`) and the
   * grouped code (`K7Q-M4X`), or the visibly-not-a-code placeholder on a preview.
   */
  join: { address: string; code: string; placeholder: boolean };
  /**
   * The event's look (D31), or absent for FiveFrames Original. It sets the name's face, case,
   * tracking and size, the field's night and its edge ornament, and how strongly the field washes
   * the theme image. It never reaches the white scan side, the plate or the fixed copy.
   */
  look?: LookDefinition;
  /**
   * The event's occasion (D33): it sets the sign's form — the field's outline, the name and
   * lockup alignment, the QR card's border (`signage-occasions.ts`). Absent or Other = the
   * original signs.
   */
  occasion?: OccasionKey;
  /** The host's pick among the occasion's sign designs (D34). Absent = the occasion's default. */
  signDesign?: SignDesignKey;
};

export type TextRole =
  | "name"
  | "date"
  | "hashtag"
  | "instruction"
  | "reassurance"
  | "tableLabel"
  | "tableNumber"
  | "previewLabel"
  | "previewNote"
  | "joinPrompt"
  | "joinAddress"
  | "joinCode";

export type PlacedText = {
  role: TextRole;
  text: string;
  style: TextStyle;
  /** Left edge of the line (anchoring is resolved here, not in SVG). */
  x: number;
  baseline: number;
  fill: string;
  opacity?: number;
  /** Ink bounds. */
  box: Rect;
};

export type BracketSegment = Rect;

export type SignageLayout = {
  format: SignageFormat;
  width: number;
  height: number;
  /** The identity field, or null (QR format). */
  field:
    | (Rect & {
        scrim: readonly [number, number, number];
        night: string;
        /** The scrim's colour over a theme image, when it isn't `night` (a design's own ground, D34). */
        tint?: string;
        /** The design paints its own flat ground: no accent glow, with or without an image. */
        ownGround?: true;
      })
    | null;
  /** The look's ornament, confined to a `band`-wide frame inside the field's edges (D31). */
  ornament: { id: OrnamentId; box: Rect; band: number } | null;
  /** Where the theme image is drawn: the whole field, or nowhere. */
  image: Rect | null;
  /** Night + two accent glows when there is a field but no image. */
  glow: { color: string } | null;
  lockup: Rect & { tone: "onLight" | "onDark" };
  /** The white QR plate; its padding is the quiet zone. */
  plate: Rect & { rx: number };
  code:
    | { kind: "live"; rect: Rect; modules: number; moduleSize: number }
    | { kind: "preview"; rect: Rect };
  /** Four L-shaped marks outside the plate, as their stroke rectangles (for intersection tests). */
  brackets: {
    color: string;
    stroke: number;
    arm: number;
    corners: { x: number; y: number; dx: 1 | -1; dy: 1 | -1 }[];
    segments: BracketSegment[];
  };
  band: Rect & { fill: string };
  texts: PlacedText[];
  /** Where content (everything but the field, image and band) must stay: trim/overscan safety. */
  safe: Rect;
  /** The occasion's field outline (D33): clips the field, image, glow and ornament. */
  shape: (FieldShape & { edge: BoundaryEdge }) | null;
  /** The occasion's QR-card border (D33), only in the card's outer margin. */
  frame: (QrFrame & { color: string }) | null;
  /**
   * The sign design's drawn ornament (D34, `signage-marks.ts`): `field` marks in the field's band
   * and a free top corner (clipped by its outline), `scan` marks beside the poster's plate. Each
   * carries the rectangles its ink covers, held clear of the plate, brackets, lockup and texts.
   */
  marks: SignMark[];
};

export type LayoutTools = { measure: TextMeasurer };

// ------------------------------------------------------------------------------------ helpers

export function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

export function contains(outer: Rect, inner: Rect): boolean {
  return (
    inner.x >= outer.x - 1e-6 &&
    inner.y >= outer.y - 1e-6 &&
    inner.x + inner.width <= outer.x + outer.width + 1e-6 &&
    inner.y + inner.height <= outer.y + outer.height + 1e-6
  );
}

function inset(width: number, height: number, x: number, y = x): Rect {
  return { x, y, width: width - 2 * x, height: height - 2 * y };
}

function plateSlot(qrSize: number): number {
  return (qrSize * (REFERENCE_MODULES + 2 * QUIET_ZONE_MODULES)) / REFERENCE_MODULES;
}

/** The plate, and the code centred in it with at least four modules of white on every side. */
function placePlate(
  x: number,
  y: number,
  qrSize: number,
  code: SignageCode,
): Pick<SignageLayout, "plate" | "code"> {
  const size = plateSlot(qrSize);
  const plate = { x, y, width: size, height: size, rx: size * 0.0432 };
  const centred = (s: number): Rect => ({ x: x + (size - s) / 2, y: y + (size - s) / 2, width: s, height: s });
  if (code.kind === "preview") return { plate, code: { kind: "preview", rect: centred(qrSize) } };
  const n = code.modules;
  const area = Math.min(qrSize, (size * n) / (n + 2 * QUIET_ZONE_MODULES));
  return { plate, code: { kind: "live", rect: centred(area), modules: n, moduleSize: area / n } };
}

function placeBrackets(plate: Rect, offset: number, arm: number, stroke: number, color: string): SignageLayout["brackets"] {
  const left = plate.x - offset;
  const top = plate.y - offset;
  const right = plate.x + plate.width + offset;
  const bottom = plate.y + plate.height + offset;
  const corners: SignageLayout["brackets"]["corners"] = [
    { x: left, y: top, dx: 1, dy: 1 },
    { x: right, y: top, dx: -1, dy: 1 },
    { x: left, y: bottom, dx: 1, dy: -1 },
    { x: right, y: bottom, dx: -1, dy: -1 },
  ];
  const h = stroke / 2;
  const segments = corners.flatMap(({ x, y, dx, dy }) => [
    // horizontal arm, round caps included
    { x: Math.min(x, x + dx * arm) - h, y: y - h, width: arm + stroke, height: stroke },
    // vertical arm
    { x: x - h, y: Math.min(y, y + dy * arm) - h, width: stroke, height: arm + stroke },
  ]);
  return { color, stroke, arm, corners, segments };
}

function place(
  tools: LayoutTools,
  role: TextRole,
  text: string,
  style: TextStyle,
  anchorX: number,
  anchor: "start" | "middle" | "end",
  baseline: number,
  fill: string,
  opacity?: number,
): PlacedText {
  const m = tools.measure(text, style);
  const x = anchor === "start" ? anchorX : anchor === "middle" ? anchorX - m.width / 2 : anchorX - m.width;
  return {
    role,
    text,
    style,
    x,
    baseline,
    fill,
    ...(opacity === undefined ? {} : { opacity }),
    box: { x, y: baseline + m.top, width: m.width, height: m.bottom - m.top },
  };
}

function words(text: string): string[] {
  return text.normalize("NFC").trim().split(/\s+/).filter(Boolean);
}

/** Greedy word wrap; a word wider than the line is broken between characters. */
export function wrapText(text: string, style: TextStyle, maxWidth: number, tools: LayoutTools): string[] {
  const width = (s: string) => tools.measure(s, style).width;
  const lines: string[] = [];
  let line = "";
  for (const word of words(text)) {
    const candidate = line ? `${line} ${word}` : word;
    if (width(candidate) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    if (width(word) <= maxWidth) {
      line = word;
      continue;
    }
    let chunk = "";
    for (const char of Array.from(word)) {
      if (chunk && width(chunk + char) > maxWidth) {
        lines.push(chunk);
        chunk = "";
      }
      chunk += char;
    }
    line = chunk;
  }
  if (line) lines.push(line);
  return lines;
}

/** The text, or as much of it as fits followed by "…" (the last-resort fallback only). */
export function ellipsize(text: string, style: TextStyle, maxWidth: number, tools: LayoutTools): string {
  if (tools.measure(text, style).width <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length && tools.measure(`${chars.join("").trimEnd()}…`, style).width > maxWidth) chars.pop();
  return `${chars.join("").trimEnd()}…`;
}

type NameRule = {
  font: TextStyle["font"];
  steps: readonly number[];
  maxLines: number;
  lineHeight: number;
  letterSpacing?: number;
  /** A look's tracking in em; replaces `letterSpacing`, scaled with each step. */
  tracking?: number;
  maxWidth: number;
};

/** The name rule in the event's look: its face, sizes and tracking. Original keeps the rule. */
function lookRule<R extends NameRule>(content: SignageContent, rule: R): R {
  const look = content.look;
  if (!look || look.id === "original") return rule;
  const { display, scale, tracking } = look.typography;
  const font = LOOK_FONTS[display];
  return {
    ...rule,
    font: font.signage,
    steps: rule.steps.map((step) => Math.round(step * scale * 10) / 10),
    lineHeight: font.script ? Math.max(rule.lineHeight, 1.18) : rule.lineHeight,
    ...(tracking === null ? {} : { tracking, letterSpacing: undefined }),
  };
}

function ruleStyle(rule: NameRule, size: number): TextStyle {
  return { font: rule.font, size, letterSpacing: rule.tracking !== undefined ? size * rule.tracking : rule.letterSpacing };
}

/**
 * The long-name rule: the largest step at which the name wraps into `maxLines` and its block
 * fits the region; otherwise the smallest step with an ellipsis on the last line.
 */
function fitName(
  name: string,
  rule: NameRule,
  tools: LayoutTools,
  fits: (lines: string[], style: TextStyle) => boolean,
): { lines: string[]; style: TextStyle } {
  for (const size of rule.steps) {
    const style = ruleStyle(rule, size);
    const lines = wrapText(name, style, rule.maxWidth, tools);
    if (lines.length <= rule.maxLines && fits(lines, style)) return { lines, style };
  }
  const size = rule.steps[rule.steps.length - 1];
  const style = ruleStyle(rule, size);
  const lines = wrapText(name, style, rule.maxWidth, tools);
  if (lines.length <= rule.maxLines) return { lines, style };
  const kept = lines.slice(0, rule.maxLines - 1);
  const rest = lines.slice(rule.maxLines - 1).join(" ");
  return { lines: [...kept, ellipsize(rest, style, rule.maxWidth, tools)], style };
}

/** A single line (a hashtag) at the largest step that fits, ellipsized only at the smallest. */
function fitLine(
  text: string,
  font: TextStyle["font"],
  steps: readonly number[],
  maxWidth: number,
  tools: LayoutTools,
): { text: string; style: TextStyle } {
  for (const size of steps) {
    const style: TextStyle = { font, size };
    if (tools.measure(text, style).width <= maxWidth) return { text, style };
  }
  const style: TextStyle = { font, size: steps[steps.length - 1] };
  return { text: ellipsize(text, style, maxWidth, tools), style };
}

function blockInk(lines: string[], style: TextStyle, lastBaseline: number, lineHeight: number, tools: LayoutTools) {
  const lh = style.size * lineHeight;
  const first = lastBaseline - (lines.length - 1) * lh;
  return {
    top: first + tools.measure(lines[0], style).top,
    bottom: lastBaseline + tools.measure(lines[lines.length - 1], style).bottom,
  };
}

function placePreviewLabels(tools: LayoutTools, rect: Rect): PlacedText[] {
  const s = rect.width;
  const cx = rect.x + s / 2;
  const cy = rect.y + s / 2;
  return [
    place(tools, "previewLabel", PREVIEW_LABEL, { font: "body800", size: s * 0.085, letterSpacing: s * 0.008 }, cx, "middle", cy - s * 0.012, INK),
    place(tools, "previewNote", PREVIEW_NOTE, { font: "body600", size: s * 0.05 }, cx, "middle", cy + s * 0.078, INK_MUTED),
  ];
}

function scanCopy(
  tools: LayoutTools,
  cx: number,
  baseline: number,
  instruction: TextStyle,
  reassurance: TextStyle,
  gap: number,
): PlacedText[] {
  return [
    place(tools, "instruction", GUEST_INSTRUCTION, instruction, cx, "middle", baseline, INK),
    place(tools, "reassurance", NO_APP_REASSURANCE, reassurance, cx, "middle", baseline + gap, INK_MUTED),
  ];
}

/**
 * "Can't scan? Go to **fiveframes.app/join** · **K7Q-M4X**", one centred line of three weights
 * under the reassurance, at the largest step that fits `maxWidth` (and scaled to fit below the
 * smallest, so an unusually long preview host can never overflow). The code is set in the body
 * face with wide tracking, never in a display face.
 */
function joinLine(
  tools: LayoutTools,
  join: SignageContent["join"],
  cx: number,
  baseline: number,
  steps: readonly number[],
  maxWidth: number,
): PlacedText[] {
  const runs = (size: number) =>
    [
      { role: "joinPrompt" as const, text: JOIN_PROMPT, style: { font: "body500", size } as TextStyle, fill: INK_MUTED },
      { role: "joinAddress" as const, text: join.address, style: { font: "body700", size } as TextStyle, fill: INK },
      { role: "joinPrompt" as const, text: JOIN_SEPARATOR, style: { font: "body500", size } as TextStyle, fill: INK_MUTED },
      join.placeholder
        ? {
            // A preview's stand-in reads as "not a code": light and muted, never the code's weight.
            role: "joinCode" as const,
            text: join.code,
            style: { font: "body500", size, letterSpacing: size * 0.04 } as TextStyle,
            fill: INK_MUTED,
          }
        : {
            role: "joinCode" as const,
            text: join.code,
            style: { font: "body700", size, letterSpacing: size * 0.08 } as TextStyle,
            fill: INK,
          },
    ];
  const total = (size: number) => runs(size).reduce((sum, r) => sum + tools.measure(r.text, r.style).width, 0);
  let size = steps.find((s) => total(s) <= maxWidth) ?? steps[steps.length - 1];
  if (total(size) > maxWidth) size = (size * maxWidth) / total(size);

  let x = cx - total(size) / 2;
  return runs(size).map((r) => {
    const placed = place(tools, r.role, r.text, r.style, x, "start", baseline, r.fill);
    x += tools.measure(r.text, r.style).width;
    return placed;
  });
}

type FieldMetaRule = {
  x: number;
  maxWidth: number;
  /** Date size; the hashtag uses `hashtagSteps`. */
  size: number;
  /** Space between the date and a hashtag beside it; null = the hashtag always has its own line. */
  inlineGap: number | null;
  hashtagSteps: readonly number[];
  /** Baseline of the meta when it is one line. */
  singleBaseline: number;
  /** Baselines of date and hashtag when the hashtag drops to its own line. */
  stacked: readonly [number, number];
  /** Distance from the first meta baseline up to the name's last baseline. */
  nameGap: number;
};

/**
 * Date and hashtag under the name, bottom-anchored in the field. A hashtag that doesn't fit
 * beside the date drops to its own line; an absent one takes no space.
 */
function fieldMeta(
  tools: LayoutTools,
  content: SignageContent,
  rule: FieldMetaRule,
): { texts: PlacedText[]; nameBaseline: number } {
  const dateStyle: TextStyle = { font: "body600", size: rule.size };
  const hashtag = content.hashtag ? `#${content.hashtag}` : null;
  const date = content.dateLabel;
  // On a design's own ground the hashtag takes the design's ink, never the host's accent (D34).
  const design = signDesignFor(content.occasion, content.signDesign);
  const onDark = design?.night !== undefined ? (design.ink ?? WHITE) : content.accent.onDark;

  if (!date && !hashtag) return { texts: [], nameBaseline: rule.singleBaseline };

  if (date && hashtag && rule.inlineGap !== null) {
    const dateWidth = tools.measure(date, dateStyle).width;
    const hashStyle: TextStyle = { font: "body700", size: rule.hashtagSteps[0] };
    if (dateWidth + rule.inlineGap + tools.measure(hashtag, hashStyle).width <= rule.maxWidth) {
      return {
        texts: [
          place(tools, "date", date, dateStyle, rule.x, "start", rule.singleBaseline, WHITE, 0.82),
          place(tools, "hashtag", hashtag, hashStyle, rule.x + dateWidth + rule.inlineGap, "start", rule.singleBaseline, onDark),
        ],
        nameBaseline: rule.singleBaseline - rule.nameGap,
      };
    }
  }

  if (date && hashtag) {
    const [dateBaseline, hashBaseline] = rule.stacked;
    const fitted = fitLine(hashtag, "body700", rule.hashtagSteps, rule.maxWidth, tools);
    return {
      texts: [
        place(tools, "date", date, dateStyle, rule.x, "start", dateBaseline, WHITE, 0.82),
        place(tools, "hashtag", fitted.text, fitted.style, rule.x, "start", hashBaseline, onDark),
      ],
      nameBaseline: dateBaseline - rule.nameGap,
    };
  }

  const only = date
    ? place(tools, "date", date, dateStyle, rule.x, "start", rule.singleBaseline, WHITE, 0.82)
    : (() => {
        const fitted = fitLine(hashtag!, "body700", rule.hashtagSteps, rule.maxWidth, tools);
        return place(tools, "hashtag", fitted.text, fitted.style, rule.x, "start", rule.singleBaseline, onDark);
      })();
  return { texts: [only], nameBaseline: rule.singleBaseline - rule.nameGap };
}

/** Name lines bottom-anchored on `lastBaseline`, as large as the rule and the region allow. */
function fieldName(
  tools: LayoutTools,
  name: string,
  rule: NameRule & { x: number },
  lastBaseline: number,
  regionTop: number,
): PlacedText[] {
  const { lines, style } = fitName(name, rule, tools, (l, s) =>
    blockInk(l, s, lastBaseline, rule.lineHeight, tools).top >= regionTop,
  );
  const lh = style.size * rule.lineHeight;
  return lines.map((line, i) =>
    place(tools, "name", line, style, rule.x, "start", lastBaseline - (lines.length - 1 - i) * lh, WHITE),
  );
}

/**
 * The theme-image wash in the look's treatment: `hero` lightens the upper stops so the photo leads,
 * `quiet` deepens them so type leads. The last stop, under the name and meta, never lightens.
 */
function washed(scrim: readonly [number, number, number], content: SignageContent): readonly [number, number, number] {
  const treatment = content.look?.themeImage ?? "standard";
  if (treatment === "hero") return [Math.round(scrim[0] * 40) / 100, Math.round(scrim[1] * 60) / 100, scrim[2]];
  if (treatment === "quiet") return [Math.min(0.6, scrim[0] + 0.2), Math.min(0.75, scrim[1] + 0.2), scrim[2]];
  return scrim;
}

function fieldOrnament(content: SignageContent, box: Rect, band: number): SignageLayout["ornament"] {
  // A design with its own ornament replaces the look's (D34).
  if (signDesignFor(content.occasion, content.signDesign)?.marks) return null;
  const id = content.look?.ornaments.signage ?? "none";
  return id === "none" ? null : { id, box, band };
}

/** The field's colour: the sign design's own night (D34), else the look's, else the original. */
function fieldNight(content: SignageContent): string {
  return signDesignFor(content.occasion, content.signDesign)?.night ?? content.look?.palette.night ?? NIGHT;
}

/** The neutral a theme image is darkened with: the look's night, else the original's. */
function neutralNight(content: SignageContent): string {
  return content.look?.palette.night ?? NIGHT;
}

function field(width: number, height: number, content: SignageContent, scrim: readonly [number, number, number], band: number, edge: BoundaryEdge) {
  const rect = { x: 0, y: 0, width, height };
  // A design with its own ground (D34) shows it flat, without the accent glow, and darkens a theme
  // image with a neutral scrim, so the photo keeps its true colours.
  const own = signDesignFor(content.occasion, content.signDesign)?.night !== undefined;
  return {
    shape: occasionShape(content, rect, edge),
    field: {
      ...rect,
      scrim: washed(scrim, content),
      night: fieldNight(content),
      ...(own ? { tint: neutralNight(content), ownGround: true as const } : {}),
    },
    image: content.hasImage ? rect : null,
    glow: content.hasImage || own ? null : { color: content.accent.base },
    ornament: fieldOrnament(content, rect, band),
  };
}

function occasionShape(content: SignageContent, rect: Rect, edge: BoundaryEdge): SignageLayout["shape"] {
  const design = signDesignFor(content.occasion, content.signDesign);
  return design ? { ...fieldShape(design.field, rect, edge), edge } : null;
}

/** Whether the occasion centres the field's name, meta and lockup. */
function centred(content: SignageContent): boolean {
  return signDesignFor(content.occasion, content.signDesign)?.align === "middle";
}

/**
 * Re-anchors start-aligned field lines on the field's centre: each name line on its own, and the
 * date and hashtag of one meta line as a group.
 */
function centreLines(texts: PlacedText[], cx: number): PlacedText[] {
  const groups = new Map<number, PlacedText[]>();
  for (const t of texts) {
    const key = t.role === "name" ? t.baseline + 0.5 : t.baseline;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return texts.map((t) => {
    const group = groups.get(t.role === "name" ? t.baseline + 0.5 : t.baseline)!;
    const left = Math.min(...group.map((g) => g.box.x));
    const right = Math.max(...group.map((g) => g.box.x + g.box.width));
    const dx = cx - (left + right) / 2;
    return { ...t, x: t.x + dx, box: { ...t.box, x: t.box.x + dx } };
  });
}

// ------------------------------------------------------------------------------------ formats

function qrFormat(content: SignageContent, tools: LayoutTools): SignageLayout {
  const width = 600;
  const height = 720;
  const lockup = { x: 48, y: 44, width: lockupWidth(22), height: 22, tone: "onLight" as const };
  const { plate, code } = placePlate((width - plateSlot(300)) / 2, 176, 300, content.code);
  const brackets = placeBrackets(plate, 12, 30, 5, content.accent.base);
  const texts: PlacedText[] = [];

  if (content.hashtag) {
    const maxWidth = width - 48 - (lockup.x + lockup.width + 16);
    const fitted = fitLine(`#${content.hashtag}`, "body700", [17, 15, 13], maxWidth, tools);
    texts.push(place(tools, "hashtag", fitted.text, fitted.style, width - 48, "end", 61, content.accent.ink));
  }

  const regionTop = lockup.y + lockup.height + 10;
  const regionBottom = plate.y - 12 - brackets.stroke / 2;
  const centre = 132;
  const rule = lookRule(content, { font: "display600", steps: [36, 32, 28], maxLines: 2, lineHeight: 1.12, maxWidth: width - 68 });
  const lineHeight = rule.lineHeight;
  const { lines, style } = fitName(
    content.name,
    rule,
    tools,
    (l, s) => {
      const last = centre + ((l.length - 1) / 2) * s.size * lineHeight;
      const ink = blockInk(l, s, last, lineHeight, tools);
      return ink.top >= regionTop && ink.bottom <= regionBottom;
    },
  );
  lines.forEach((line, i) => {
    const baseline = centre + (i - (lines.length - 1) / 2) * style.size * lineHeight;
    texts.push(place(tools, "name", line, style, width / 2, "middle", baseline, content.look?.palette.ink ?? INK));
  });

  const qrCopy = plate.y + plate.height + 52;
  texts.push(
    ...scanCopy(tools, width / 2, qrCopy, { font: "body700", size: 26 }, { font: "body500", size: 17 }, 28),
    ...joinLine(tools, content.join, width / 2, qrCopy + 57, [15, 14, 13], width - 96),
  );
  if (code.kind === "preview") texts.push(...placePreviewLabels(tools, code.rect));

  return {
    format: "qr",
    width,
    height,
    field: null,
    ornament: null,
    image: null,
    glow: null,
    lockup,
    plate,
    code,
    brackets,
    band: { x: 0, y: 704, width, height: 16, fill: content.accent.fill },
    texts,
    // Above the band, 32 in from the other edges.
    safe: { x: 32, y: 32, width: width - 64, height: 704 - 32 - 2 },
    shape: null,
    frame: (() => {
      const design = signDesignFor(content.occasion, content.signDesign);
      return design ? { ...qrFrame(design.qrFrame, width, 704), color: content.accent.base } : null;
    })(),
    marks: [],
  };
}

function tableCard(content: SignageContent, tools: LayoutTools): SignageLayout {
  const width = 700;
  const height = 500;
  const fieldWidth = 280;
  const scanCentre = fieldWidth + (width - fieldWidth) / 2;
  const lockup = { x: 28, y: 30, width: lockupWidth(16), height: 16, tone: "onDark" as const };
  // Centred designs centre on the text column (x 28, width fieldWidth − 44), which keeps the
  // longest line inside the safe area; the field's own centre would push it past the left edge.
  const column = 28 + (fieldWidth - 44) / 2;
  if (centred(content)) lockup.x = column - lockup.width / 2;
  const { plate, code } = placePlate(scanCentre - plateSlot(212) / 2, 50, 212, content.code);
  // 11 units out with a 4-unit stroke keeps the design's ≥ 9-unit clear gap to the plate.
  const brackets = placeBrackets(plate, 11, 22, 4, content.accent.base);

  const meta = fieldMeta(tools, content, {
    x: 28,
    maxWidth: fieldWidth - 44,
    size: 14,
    inlineGap: null,
    hashtagSteps: [15, 13, 12],
    singleBaseline: 456,
    stacked: [430, 456],
    nameGap: 22,
  });
  const fieldTexts = [
    ...meta.texts,
    ...fieldName(
      tools,
      content.name,
      lookRule(content, { font: "display600", steps: [30, 26, 22], maxLines: 3, lineHeight: 1.1, maxWidth: fieldWidth - 44, x: 28 }),
      meta.nameBaseline,
      lockup.y + lockup.height + 24,
    ),
  ];
  const texts = centred(content) ? centreLines(fieldTexts, column) : fieldTexts;
  texts.push(
    ...scanCopy(tools, scanCentre, plate.y + plate.height + 50, { font: "body700", size: 20 }, { font: "body500", size: 14 }, 24),
    ...joinLine(tools, content.join, scanCentre, plate.y + plate.height + 100, [13, 12, 11], width - fieldWidth - 60),
  );
  if (code.kind === "preview") texts.push(...placePreviewLabels(tools, code.rect));

  return {
    format: "table-card",
    width,
    height,
    ...field(fieldWidth, height, content, [0.15, 0.45, 0.9], 16, "right"),
    frame: null,
    marks: [],
    lockup,
    plate,
    code,
    brackets,
    band: { x: fieldWidth, y: 488, width: width - fieldWidth, height: 12, fill: content.accent.fill },
    texts,
    // 0.25 in at 100 units per inch.
    safe: inset(width, height, 25),
  };
}

function poster(content: SignageContent, tools: LayoutTools): SignageLayout {
  const width = 1200;
  const height = 1800;
  const fieldHeight = 780;
  const lockup = { x: 80, y: 76, width: lockupWidth(40), height: 40, tone: "onDark" as const };
  if (centred(content)) lockup.x = (width - lockup.width) / 2;
  const { plate, code } = placePlate((width - plateSlot(500)) / 2, 856, 500, content.code);
  const brackets = placeBrackets(plate, 20, 60, 9, content.accent.base);

  const meta = fieldMeta(tools, content, {
    x: 80,
    maxWidth: width * 0.94 - 80,
    size: 34,
    inlineGap: 26,
    hashtagSteps: [34, 30, 26],
    singleBaseline: 692,
    stacked: [650, 696],
    nameGap: 64,
  });
  const posterField = [
    ...meta.texts,
    ...fieldName(
      tools,
      content.name,
      lookRule(content, { font: "display600", steps: [108, 92, 76, 64], maxLines: 2, lineHeight: 1.04, letterSpacing: -1, maxWidth: width * 0.94 - 80, x: 80 }),
      meta.nameBaseline,
      lockup.y + lockup.height + 40,
    ),
  ];
  const texts = [
    ...(centred(content) ? centreLines(posterField, width / 2) : posterField),
    ...scanCopy(
      tools,
      width / 2,
      plate.y + plate.height + 92,
      { font: "body800", size: 56, letterSpacing: -0.5 },
      { font: "body500", size: 32 },
      52,
    ),
    ...joinLine(tools, content.join, width / 2, plate.y + plate.height + 196, [30, 28, 26], width * 0.84),
  ];
  if (code.kind === "preview") texts.push(...placePreviewLabels(tools, code.rect));

  return {
    format: "poster",
    width,
    height,
    ...field(width, fieldHeight, content, [0.25, 0.4, 0.92], 40, "bottom"),
    frame: null,
    marks: [],
    lockup,
    plate,
    code,
    brackets,
    band: { x: 0, y: 1768, width, height: 32, fill: content.accent.fill },
    texts,
    // The 6% inset: an A-series print (1 : 1.414) scaled to width trims only field and band.
    safe: inset(width, height, width * 0.06),
  };
}

function digital(content: SignageContent, tools: LayoutTools): SignageLayout {
  const width = 1920;
  const height = 1080;
  const fieldWidth = 1040;
  // The scan column sits a little left of the white side's centre so the plate, its brackets
  // and the instruction all stay inside the 5% title-safe inset.
  const scanCentre = 1464;
  const lockup = { x: 96, y: 84, width: lockupWidth(40), height: 40, tone: "onDark" as const };
  const column = 96 + (fieldWidth - 160) / 2; // centred designs centre on the text column
  if (centred(content)) lockup.x = column - lockup.width / 2;
  const { plate, code } = placePlate(scanCentre - plateSlot(520) / 2, 120, 520, content.code);
  const brackets = placeBrackets(plate, 18, 54, 8, content.accent.base);

  const meta = fieldMeta(tools, content, {
    x: 96,
    maxWidth: fieldWidth - 160,
    size: 40,
    inlineGap: 30,
    hashtagSteps: [40, 34, 30],
    singleBaseline: 930,
    stacked: [884, 938],
    nameGap: 70,
  });
  const digitalField = [
    ...meta.texts,
    ...fieldName(
      tools,
      content.name,
      lookRule(content, { font: "display600", steps: [120, 102, 84, 72], maxLines: 3, lineHeight: 1.04, letterSpacing: -1, maxWidth: fieldWidth - 160, x: 96 }),
      meta.nameBaseline,
      lockup.y + lockup.height + 40,
    ),
  ];
  const texts = [
    ...(centred(content) ? centreLines(digitalField, column) : digitalField),
    ...scanCopy(
      tools,
      scanCentre,
      plate.y + plate.height + 104,
      { font: "body800", size: 54, letterSpacing: -0.5 },
      { font: "body500", size: 34 },
      54,
    ),
    ...joinLine(tools, content.join, scanCentre, plate.y + plate.height + 210, [30, 28, 26, 24], 2 * (1824 - scanCentre) - 8),
  ];
  if (code.kind === "preview") texts.push(...placePreviewLabels(tools, code.rect));

  return {
    format: "digital",
    width,
    height,
    ...field(fieldWidth, height, content, [0.2, 0.4, 0.9], 48, "right"),
    frame: null,
    marks: [],
    lockup,
    plate,
    code,
    brackets,
    band: { x: fieldWidth, y: 1052, width: width - fieldWidth, height: 28, fill: content.accent.fill },
    texts,
    // 5% title-safe for TV overscan.
    safe: inset(width, height, width * 0.05, height * 0.05),
  };
}

/**
 * One standing card per table (product.md §11.3; architecture §7c "Table-number cards"). The
 * field carries the lockup, a "TABLE" kicker, the number as large as the field allows, the name
 * and the hashtag; the white side is the plate and the fixed copy. No theme image and no date:
 * the number has to dominate from across a room. The number's size is fixed across a set (it
 * steps down only if "100" wouldn't fit), so 7 and 100 on neighbouring tables match.
 */
function tableNumberCard(content: SignageContent, tools: LayoutTools): SignageLayout {
  const width = 500;
  const height = 700;
  const fieldHeight = 372;
  const margin = 40;
  const cx = width / 2;
  const number = content.tableNumber;
  if (!Number.isInteger(number) || number! < 1 || number! > 100) {
    throw new Error("table-number signage needs a table number from 1 to 100");
  }
  const lockup = { x: 28, y: 28, width: lockupWidth(16), height: 16, tone: "onDark" as const };
  if (centred(content)) lockup.x = cx - lockup.width / 2;
  const { plate, code } = placePlate(cx - plateSlot(144) / 2, 392, 144, content.code);
  const brackets = placeBrackets(plate, 11, 20, 4, content.accent.base);
  const texts: PlacedText[] = [];

  texts.push(
    place(tools, "tableLabel", TABLE_LABEL, { font: "body800", size: 17, letterSpacing: 5 }, cx, "middle", 92, content.accent.onDark),
  );

  // Sized against the widest number a set can contain, never the card's own.
  const numberSteps = [236, 212, 188];
  const maxNumberWidth = width - 2 * margin;
  const numberFont = lookRule(content, { font: "display600", steps: numberSteps, maxLines: 1, lineHeight: 1, maxWidth: maxNumberWidth }).font;
  const numberStyle: TextStyle = {
    font: numberFont,
    size: numberSteps.find((size) => tools.measure("100", { font: numberFont, size }).width <= maxNumberWidth) ?? numberSteps.at(-1)!,
  };
  const numberBaseline = 280;
  texts.push(place(tools, "tableNumber", String(number), numberStyle, cx, "middle", numberBaseline, WHITE));

  const hashtagBaseline = 348;
  const nameBaseline = content.hashtag ? 320 : 338;
  const { lines, style } = fitName(
    content.name,
    lookRule(content, { font: "display600", steps: [24, 21, 18], maxLines: 1, lineHeight: 1.1, maxWidth: maxNumberWidth }),
    tools,
    () => true,
  );
  texts.push(place(tools, "name", lines[0], style, cx, "middle", nameBaseline, WHITE));
  if (content.hashtag) {
    const fitted = fitLine(`#${content.hashtag}`, "body700", [15, 13, 12], maxNumberWidth, tools);
    texts.push(place(tools, "hashtag", fitted.text, fitted.style, cx, "middle", hashtagBaseline, content.accent.onDark));
  }

  texts.push(
    ...scanCopy(tools, cx, plate.y + plate.height + 40, { font: "body700", size: 19 }, { font: "body500", size: 14 }, 21),
    ...joinLine(tools, content.join, cx, plate.y + plate.height + 82, [12, 11.5, 11], width - 2 * margin),
  );
  if (code.kind === "preview") texts.push(...placePreviewLabels(tools, code.rect));

  return {
    format: "table-number",
    width,
    height,
    field: { x: 0, y: 0, width, height: fieldHeight, scrim: [0, 0, 0], night: fieldNight(content) },
    image: null,
    glow: { color: content.accent.base },
    ornament: fieldOrnament(content, { x: 0, y: 0, width, height: fieldHeight }, 18),
    shape: occasionShape(content, { x: 0, y: 0, width, height: fieldHeight }, "bottom"),
    frame: null,
    marks: [],
    lockup,
    plate,
    code,
    brackets,
    band: { x: 0, y: 688, width, height: 12, fill: content.accent.fill },
    texts,
    // 0.25 in at 100 units per inch, like the table card.
    safe: inset(width, height, 25),
  };
}

/** The look ornament band per field format; a design's marks keep to the same band. */
const FIELD_BAND: Record<Exclude<SignageFormat, "qr">, number> = { "table-card": 16, poster: 40, digital: 48, "table-number": 18 };

/** Places the sign design's marks (D34) once everything else on the sign is placed. */
function withMarks(layout: SignageLayout, content: SignageContent): SignageLayout {
  const design = signDesignFor(content.occasion, content.signDesign);
  if (!design?.marks || !layout.field || !layout.shape || layout.format === "qr") return layout;
  const marks = signMarks(
    design.marks,
    {
      format: layout.format,
      field: layout.field,
      edge: layout.shape.edge,
      band: FIELD_BAND[layout.format],
      depth: layout.shape.depth,
      safe: layout.safe,
      centred: design.align === "middle",
      obstacles: [layout.lockup, ...layout.texts.map((t) => t.box)],
      plate: layout.plate,
      brackets: layout.brackets.segments,
    },
    layout.lockup,
  );
  return { ...layout, marks };
}

export function layoutSignage(format: SignageFormat, content: SignageContent, tools: LayoutTools): SignageLayout {
  const name = words(content.name).join(" ") || "Your event";
  const upper = content.look?.typography.case === "upper";
  const clean = { ...content, name: upper ? name.toLocaleUpperCase("en") : name };
  switch (format) {
    case "qr":
      return qrFormat(clean, tools);
    case "table-card":
      return withMarks(tableCard(clean, tools), clean);
    case "poster":
      return withMarks(poster(clean, tools), clean);
    case "digital":
      return withMarks(digital(clean, tools), clean);
    case "table-number":
      return withMarks(tableNumberCard(clean, tools), clean);
  }
}
