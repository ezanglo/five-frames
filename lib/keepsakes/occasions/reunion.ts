import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/**
 * Reunion & trips: the travel scrapbook (design-direction.md → "Occasion keepsakes and signage").
 * A stamp or tag carries the date and hashtag only, never a place.
 */
export const REUNION_SINGLE = [
  { family: "single", id: "reunion.stamp", label: "Postage stamp", line: "A perforated stamp with a date postmark", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "reunion.luggage", label: "Luggage tag", line: "A luggage tag on a string", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "reunion.scrapbook", label: "Scrapbook page", line: "Taped onto a scrapbook page", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "reunion.snapshot", label: "Snapshot", line: "A deckle-edged snapshot in an old album", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const REUNION_FULL_SET = [
  { family: "fullSet", id: "reunion.contactsheet", label: "Contact sheet", line: "Your five on strips of negatives", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "reunion.scrapspread", label: "Scrapbook spread", line: "Taped at angles across a page", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "reunion.stampsheet", label: "Stamp sheet", line: "A sheet of perforated stamps", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "reunion.itinerary", label: "Itinerary", line: "Your five along a dotted route", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const REUNION_GEOMETRY: OccasionGeometry = {
  windows: {
    "reunion.stamp": { portrait: box(660, 760), landscape: box(720, 540) },
    "reunion.luggage": { portrait: box(620, 680), landscape: box(660, 480) },
    "reunion.scrapbook": { portrait: box(720, 800), landscape: box(820, 600) },
    "reunion.snapshot": { portrait: box(760, 820), landscape: box(840, 620) },
  },
  slots: {
    "reunion.contactsheet": [s(120, 190, 450, 300), s(630, 190, 450, 300), s(120, 690, 450, 300), s(630, 690, 450, 300), s(120, 1190, 450, 300)],
    "reunion.scrapspread": [s(90, 110, 540, 400), s(700, 90, 410, 520), s(120, 620, 460, 560), s(640, 720, 480, 360), s(110, 1300, 520, 390)],
    "reunion.stampsheet": [s(110, 120, 460, 560), s(630, 120, 460, 560), s(110, 740, 460, 560), s(630, 740, 460, 560), s(110, 1360, 460, 330)],
    "reunion.itinerary": [s(90, 80, 480, 320), s(630, 400, 480, 320), s(90, 720, 480, 320), s(630, 1040, 480, 320), s(90, 1360, 480, 320)],
  },
  themeBoxes: {},
};
