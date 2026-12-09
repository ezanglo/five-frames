import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/**
 * Wedding (D34): three collections beside Print and Signature, each with four Single-photo and two
 * Full Set styles (design-direction.md → "Wedding collections"). The collection is a picker group
 * only. D33's Wedding ids (`wedding.arch`, `wedding.placecard`, `wedding.invitation`,
 * `wedding.vellum`, `wedding.album`, `wedding.gallery`, `wedding.ribbon`, `wedding.archrow`) are
 * retired: they are not in the registry, so the gate refuses them, and no new id reuses one.
 */

export const WEDDING_COLLECTIONS = {
  invitation: { key: "invitation", label: "Invitation suite" },
  botanical: { key: "botanical", label: "Romantic botanical" },
  editorial: { key: "editorial", label: "Wedding editorial" },
} as const;

export type WeddingCollectionKey = keyof typeof WEDDING_COLLECTIONS;

/** The collections' own faces (script names, the italic), loaded for every collection style. */
const FACES = ["pinyon-400", "playfair-italic-400", "great-vibes-400"] as const;

const INV = WEDDING_COLLECTIONS.invitation;
const BOT = WEDDING_COLLECTIONS.botanical;
const ED = WEDDING_COLLECTIONS.editorial;
const uses = { image: false, color: true, hashtag: true } as const;

export const WEDDING_SINGLE = [
  { family: "single", id: "wedding.card", label: "Invitation", line: "Your photo on a deckled invitation card", uses, collection: INV, faces: FACES },
  { family: "single", id: "wedding.envelope", label: "Envelope", line: "A print tucked into a lined envelope", uses, collection: INV, faces: FACES },
  { family: "single", id: "wedding.sealed", label: "Sealed", line: "Ribbon and a wax seal under your photo", uses, collection: INV, faces: FACES },
  { family: "single", id: "wedding.letterpress", label: "Letterpress", line: "A torn cotton sheet with a pressed plate", uses, collection: INV, faces: FACES },
  { family: "single", id: "wedding.wreath", label: "Wreath", line: "Your photo inside a wreath of roses", uses, collection: BOT, faces: FACES },
  { family: "single", id: "wedding.garland", label: "Arch garland", line: "A vine climbing an arched photo", uses, collection: BOT, faces: FACES },
  { family: "single", id: "wedding.pressed", label: "Pressed flowers", line: "A print taped among pressed flowers", uses, collection: BOT, faces: FACES },
  { family: "single", id: "wedding.watercolour", label: "Watercolour", line: "Climbing stems either side of your photo", uses, collection: BOT, faces: FACES },
  { family: "single", id: "wedding.cover", label: "Cover", line: "Your photo as a bridal magazine cover", uses, collection: ED, faces: FACES },
  { family: "single", id: "wedding.feature", label: "Feature", line: "A magazine page with a text column", uses, collection: ED, faces: FACES },
  { family: "single", id: "wedding.blacktie", label: "Black tie", line: "A dark page and a gold-ruled photo", uses, collection: ED, faces: FACES },
  { family: "single", id: "wedding.albumpage", label: "Album page", line: "A gilt-edged album page", uses, collection: ED, faces: FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

export const WEDDING_FULL_SET = [
  { family: "fullSet", id: "wedding.flatlay", label: "Flat-lay", line: "Your five as the invitation suite", uses, collection: INV, faces: FACES },
  { family: "fullSet", id: "wedding.gatefold", label: "Gatefold", line: "A gatefold card, sealed at the top", uses, collection: INV, faces: FACES },
  { family: "fullSet", id: "wedding.wreathfive", label: "Wreath of five", line: "Your five as a wreath's blooms", uses, collection: BOT, faces: FACES },
  { family: "fullSet", id: "wedding.garlandgrid", label: "Garland grid", line: "Your five under a garland", uses, collection: BOT, faces: FACES },
  { family: "fullSet", id: "wedding.spread", label: "Album spread", line: "Two album pages: one large, four below", uses, collection: ED, faces: FACES },
  { family: "fullSet", id: "wedding.magazine", label: "Magazine", line: "Your five as a magazine feature", uses, collection: ED, faces: FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

// The flat-lay's five cards (photo boxes in canvas coordinates, before each card's turn).
const FLATLAY = [s(110, 114, 520, 400), s(770, 140, 320, 360), s(160, 950, 440, 294), s(790, 730, 300, 400), s(790, 1350, 330, 280)] as const;
// The wreath of five: photos on a ring of 420 around (600, 780), first at the top.
const RING = Array.from({ length: 5 }, (_, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return s(Math.round(600 + Math.cos(a) * 420) - 140, Math.round(780 + Math.sin(a) * 420) - 140, 280, 280);
});

export const WEDDING_GEOMETRY: OccasionGeometry = {
  windows: {
    "wedding.card": { portrait: box(460, 560), landscape: box(640, 470) },
    "wedding.envelope": { portrait: box(470, 560), landscape: box(600, 450) },
    "wedding.sealed": { portrait: box(500, 620), landscape: box(784, 570) },
    "wedding.letterpress": { portrait: box(520, 660), landscape: box(728, 598) },
    "wedding.wreath": { portrait: box(400, 520), landscape: box(540, 405) },
    "wedding.garland": { portrait: box(500, 660), landscape: box(620, 470) },
    "wedding.pressed": { portrait: box(520, 620), landscape: box(676, 520) },
    "wedding.watercolour": { portrait: box(580, 740), landscape: box(700, 560) },
    "wedding.cover": { portrait: box(820, 900), landscape: box(1000, 760) },
    "wedding.feature": { portrait: box(560, 1150), landscape: box(560, 1150) },
    "wedding.blacktie": { portrait: box(600, 700), landscape: box(860, 680) },
    "wedding.albumpage": { portrait: box(560, 680), landscape: box(760, 600) },
  },
  slots: {
    "wedding.flatlay": [FLATLAY[0], FLATLAY[1], FLATLAY[2], FLATLAY[3], FLATLAY[4]],
    "wedding.gatefold": [s(410, 330, 380, 520), s(90, 350, 250, 340), s(90, 970, 250, 340), s(860, 350, 250, 340), s(860, 970, 250, 340)],
    "wedding.wreathfive": [RING[0], RING[1], RING[2], RING[3], RING[4]],
    "wedding.garlandgrid": [s(135, 200, 930, 620), s(110, 850, 475, 330), s(615, 850, 475, 330), s(110, 1210, 475, 330), s(615, 1210, 475, 330)],
    "wedding.spread": [s(120, 74, 960, 640), s(74, 960, 512, 342), s(614, 960, 512, 342), s(74, 1316, 512, 342), s(614, 1316, 512, 342)],
    "wedding.magazine": [s(64, 330, 600, 820), s(688, 330, 448, 396), s(688, 754, 448, 396), s(64, 1178, 448, 420), s(536, 1178, 600, 420)],
  },
  themeBoxes: {},
};
