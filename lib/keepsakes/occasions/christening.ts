import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/** Christening & dedication: the keepsake box (design-direction.md → "Occasion keepsakes and signage"). */
export const CHRISTENING_SINGLE = [
  { family: "single", id: "christening.softarch", label: "Soft arch", line: "A gentle arch with the name in its crown", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "christening.card", label: "Scalloped card", line: "A scallop-edged keepsake card", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "christening.cloud", label: "Cloud", line: "Your photo above a soft cloud", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "christening.doily", label: "Lace doily", line: "Your photo laid on a lace doily", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const CHRISTENING_FULL_SET = [
  { family: "fullSet", id: "christening.keepsakebox", label: "Keepsake box", line: "Your five in a compartment box", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "christening.garland", label: "Garland", line: "Five photos pegged on a garland", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "christening.scallopsheet", label: "Scallop sheet", line: "One large and four small, scallop-edged", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "christening.archwindow", label: "Chapel window", line: "Your five inside one tall arch", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const CHRISTENING_GEOMETRY: OccasionGeometry = {
  windows: {
    "christening.softarch": { portrait: box(560, 600), landscape: box(660, 500) },
    "christening.card": { portrait: box(700, 720), landscape: box(760, 560) },
    "christening.cloud": { portrait: box(720, 760), landscape: box(820, 580) },
    "christening.doily": { portrait: box(560, 660), landscape: box(660, 500) },
  },
  slots: {
    "christening.keepsakebox": [s(90, 90, 490, 500), s(620, 90, 490, 500), s(90, 630, 490, 500), s(90, 1170, 490, 500), s(620, 1170, 490, 500)],
    "christening.garland": [s(60, 220, 320, 400), s(440, 290, 320, 400), s(820, 220, 320, 400), s(160, 880, 420, 520), s(620, 880, 420, 520)],
    "christening.scallopsheet": [s(120, 260, 960, 640), s(120, 960, 440, 340), s(640, 960, 440, 340), s(120, 1360, 440, 340), s(640, 1360, 440, 340)],
    "christening.archwindow": [s(300, 140, 600, 620), s(300, 790, 290, 360), s(610, 790, 290, 360), s(300, 1180, 290, 360), s(610, 1180, 290, 360)],
  },
  themeBoxes: {},
};
