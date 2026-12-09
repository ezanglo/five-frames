import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/**
 * Christmas (D34): three collections beside Print and Signature, ported from the occasion
 * prototypes: Parol & capiz, Classic evergreen and Noche Buena. Each owns its palette and faces
 * (D35). Christmas used Other's ten until these shipped. The family is read from the event name
 * when it says one ("Santos Family Christmas", `names.ts`), never guessed. "Maligayang Pasko",
 * "Noche Buena" and "Greetings from" are fixed flavour copy awaiting product sign-off
 * (docs/progress.md).
 */

export const CHRISTMAS_COLLECTIONS = {
  parol: { key: "parol", label: "Parol & capiz" },
  evergreen: { key: "evergreen", label: "Classic evergreen" },
  nochebuena: { key: "nochebuena", label: "Noche Buena" },
} as const;

const PAR = CHRISTMAS_COLLECTIONS.parol;
const EVG = CHRISTMAS_COLLECTIONS.evergreen;
const NB = CHRISTMAS_COLLECTIONS.nochebuena;
const uses = { image: false, color: true, hashtag: true } as const;
const PAR_FACES = ["dm-serif-400", "great-vibes-400", "cinzel-400"] as const;
const EVG_FACES = ["cinzel-deco-700", "cinzel-400", "great-vibes-400"] as const;
const NB_FACES = ["sacramento-400", "fraunces-600", "playfair-italic-400", "cinzel-400"] as const;

export const CHRISTMAS_SINGLE = [
  { family: "single", id: "christmas.parolnight", label: "Parol night", line: "A lit parol over your photo", uses, collection: PAR, faces: PAR_FACES },
  { family: "single", id: "christmas.capiz", label: "Capiz window", line: "Your photo in a capiz window", uses, collection: PAR, faces: PAR_FACES },
  { family: "single", id: "christmas.hub", label: "Parol heart", line: "Your photo at the heart of a parol", uses, collection: PAR, faces: PAR_FACES },
  { family: "single", id: "christmas.parols", label: "Parol garland", line: "A string of parols over your photo", uses, collection: PAR, faces: PAR_FACES },
  { family: "single", id: "christmas.wreath", label: "Wreath", line: "Your photo in an evergreen wreath", uses, collection: EVG, faces: EVG_FACES },
  { family: "single", id: "christmas.gifttag", label: "Gift tag", line: "Your photo on a gift tag", uses, collection: EVG, faces: EVG_FACES },
  { family: "single", id: "christmas.postcard", label: "Snowy postcard", line: "A postcard from a snowy night", uses, collection: EVG, faces: EVG_FACES },
  { family: "single", id: "christmas.wrapped", label: "Wrapped gift", line: "Your photo under a gold bow", uses, collection: EVG, faces: EVG_FACES },
  { family: "single", id: "christmas.menu", label: "Menu card", line: "Your photo on the Noche Buena menu", uses, collection: NB, faces: NB_FACES },
  { family: "single", id: "christmas.candles", label: "Candlelight", line: "Your photo between two tapers", uses, collection: NB, faces: NB_FACES },
  { family: "single", id: "christmas.placecard", label: "Place card", line: "A place card on a woven mat", uses, collection: NB, faces: NB_FACES },
  { family: "single", id: "christmas.note", label: "Handwritten note", line: "A note on a checked tablecloth", uses, collection: NB, faces: NB_FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

export const CHRISTMAS_FULL_SET = [
  { family: "fullSet", id: "christmas.points", label: "Five points", line: "Your five on a parol’s points", uses, collection: PAR, faces: PAR_FACES },
  { family: "fullSet", id: "christmas.capizfive", label: "Capiz panes", line: "Your five as capiz window panes", uses, collection: PAR, faces: PAR_FACES },
  { family: "fullSet", id: "christmas.baubles", label: "Ornaments", line: "Your five as ornaments on a garland", uses, collection: EVG, faces: EVG_FACES },
  { family: "fullSet", id: "christmas.card", label: "Christmas card", line: "Your five on a gold-ruled card", uses, collection: EVG, faces: EVG_FACES },
  { family: "fullSet", id: "christmas.courses", label: "Five courses", line: "Your five as a menu of courses", uses, collection: NB, faces: NB_FACES },
  { family: "fullSet", id: "christmas.table", label: "Laid table", line: "Your five as plates on the table", uses, collection: NB, faces: NB_FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

const sq = (cx: number, cy: number, r: number) => s(cx - r, cy - r, 2 * r, 2 * r);

/** The parol of five: photos on its points, R 470 around (600, 860), first at the top. */
const POINTS = Array.from({ length: 5 }, (_, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return sq(Math.round(600 + Math.cos(a) * 404), Math.round(860 + Math.sin(a) * 404), 158);
});
const BAUBLES = [sq(230, 560, 165), sq(600, 600, 165), sq(970, 560, 165), sq(405, 1060, 185), sq(795, 1060, 185)];
const PLATES = [sq(390, 330, 158), sq(810, 560, 158), sq(390, 790, 158), sq(810, 1020, 158), sq(390, 1250, 158)];
/** The capiz window of five: a frame at (90, 300), 1020 × 1380, 44 px rails, 26 px muntins. */
const CAPIZ = (() => {
  const ix = 134, iy = 344, iw = 932, top = 622, m = 26;
  const cw = (iw - m) / 2, rh = 309;
  return [s(ix, iy, iw, top), s(ix, iy + top + m, cw, rh), s(ix + cw + m, iy + top + m, cw, rh), s(ix, iy + top + rh + 2 * m, cw, rh), s(ix + cw + m, iy + top + rh + 2 * m, cw, rh)];
})();
/** The card of five: one wide, four below, inside a gold rule. */
const CARD = (() => {
  const x0 = 180, top = 470, g = 22, w = 840, big = 560, cw = (w - g) / 2, ch = 273;
  return [s(x0, top, w, big), s(x0, top + big + g, cw, ch), s(x0 + cw + g, top + big + g, cw, ch), s(x0, top + big + ch + 2 * g, cw, ch), s(x0 + cw + g, top + big + ch + 2 * g, cw, ch)];
})();
/** Five courses, alternating sides down the menu. */
const COURSES = Array.from({ length: 5 }, (_, i) => s(i % 2 ? 640 : 200, 404 + i * 252, 360, 240));

export const CHRISTMAS_GEOMETRY: OccasionGeometry = {
  windows: {
    "christmas.parolnight": { portrait: box(400, 480), landscape: box(780, 470) },
    "christmas.capiz": { portrait: box(620, 780), landscape: box(780, 585) },
    "christmas.hub": { portrait: box(300, 380), landscape: box(380, 285) },
    "christmas.parols": { portrait: box(500, 600), landscape: box(840, 600) },
    "christmas.wreath": { portrait: box(380, 480), landscape: box(480, 360) },
    "christmas.gifttag": { portrait: box(480, 600), landscape: box(640, 480) },
    "christmas.postcard": { portrait: box(480, 600), landscape: box(832, 620) },
    "christmas.wrapped": { portrait: box(500, 620), landscape: box(780, 585) },
    "christmas.menu": { portrait: box(520, 640), landscape: box(680, 510) },
    "christmas.candles": { portrait: box(600, 780), landscape: box(700, 525) },
    "christmas.placecard": { portrait: box(560, 700), landscape: box(740, 555) },
    "christmas.note": { portrait: box(440, 560), landscape: box(760, 560) },
  },
  slots: {
    "christmas.points": [POINTS[0], POINTS[1], POINTS[2], POINTS[3], POINTS[4]],
    "christmas.capizfive": [CAPIZ[0], CAPIZ[1], CAPIZ[2], CAPIZ[3], CAPIZ[4]],
    "christmas.baubles": [BAUBLES[0], BAUBLES[1], BAUBLES[2], BAUBLES[3], BAUBLES[4]],
    "christmas.card": [CARD[0], CARD[1], CARD[2], CARD[3], CARD[4]],
    "christmas.courses": [COURSES[0], COURSES[1], COURSES[2], COURSES[3], COURSES[4]],
    "christmas.table": [PLATES[0], PLATES[1], PLATES[2], PLATES[3], PLATES[4]],
  },
  themeBoxes: {},
};
