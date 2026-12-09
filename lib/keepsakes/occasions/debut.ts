import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/** Debut: the grand entrance (design-direction.md → "Occasion keepsakes and signage"). */
export const DEBUT_SINGLE = [
  { family: "single", id: "debut.cover", label: "Magazine cover", line: "Your photo as the cover, name on the masthead", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "debut.ticket", label: "Entrance ticket", line: "A notched ticket with a tear-off stub", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "debut.programme", label: "Programme", line: "The evening’s programme card", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "debut.sash", label: "Sash", line: "A tall sash carrying the name", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const DEBUT_FULL_SET = [
  { family: "fullSet", id: "debut.coverstory", label: "Cover story", line: "One cover photo and four beside it", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "debut.cotillion", label: "Cotillion line", line: "Your five in a dancing zigzag", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "debut.rosewindow", label: "Rose window", line: "Five rounds in a rose window", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "debut.stage", label: "Grand stage", line: "Your first photo on stage, four in the footlights", uses: { image: true, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const DEBUT_GEOMETRY: OccasionGeometry = {
  windows: {
    "debut.cover": { portrait: box(952, 900), landscape: box(952, 720) },
    "debut.ticket": { portrait: box(720, 700), landscape: box(760, 560) },
    "debut.programme": { portrait: box(600, 620), landscape: box(640, 460) },
    "debut.sash": { portrait: box(620, 1000), landscape: box(640, 480) },
  },
  slots: {
    "debut.coverstory": [s(60, 260, 760, 1140), s(850, 260, 290, 270), s(850, 550, 290, 270), s(850, 840, 290, 270), s(850, 1130, 290, 270)],
    "debut.cotillion": [s(80, 80, 440, 400), s(680, 360, 440, 400), s(80, 640, 440, 400), s(680, 920, 440, 400), s(80, 1200, 440, 400)],
    "debut.rosewindow": [s(450, 100, 300, 300), s(830, 550, 300, 300), s(450, 930, 300, 300), s(70, 550, 300, 300), s(400, 500, 400, 400)],
    "debut.stage": [s(200, 260, 800, 640), s(60, 980, 255, 340), s(335, 980, 255, 340), s(610, 980, 255, 340), s(885, 980, 255, 340)],
  },
  themeBoxes: {
    "debut.stage": { width: 1200, height: 1800, focus: { x: 0.5, y: 0.35 } },
  },
};
