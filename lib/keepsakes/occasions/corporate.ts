import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/** Corporate: the conference kit (design-direction.md → "Occasion keepsakes and signage"). */
export const CORPORATE_SINGLE = [
  { family: "single", id: "corporate.badge", label: "Lanyard badge", line: "An event badge on a lanyard", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "corporate.press", label: "Press photo", line: "A news photo with a headline and caption", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "corporate.slide", label: "Slide", line: "Your photo on a presentation slide", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "corporate.report", label: "Report cover", line: "A report cover, title over your photo", uses: { image: true, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const CORPORATE_FULL_SET = [
  { family: "fullSet", id: "corporate.teamwall", label: "Team wall", line: "Your five as a team wall", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "corporate.deck", label: "Slide deck", line: "One main slide and four up next", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "corporate.agenda", label: "Agenda", line: "Your five down the day’s timeline", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "corporate.reportspread", label: "Report spread", line: "A report page laid out with your five", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const CORPORATE_GEOMETRY: OccasionGeometry = {
  windows: {
    "corporate.badge": { portrait: box(560, 640), landscape: box(600, 450) },
    "corporate.press": { portrait: box(952, 900), landscape: box(952, 660) },
    "corporate.slide": { portrait: box(520, 580), landscape: box(580, 420) },
    "corporate.report": { portrait: box(760, 660), landscape: box(952, 600) },
  },
  slots: {
    "corporate.teamwall": [s(60, 260, 320, 600), s(440, 260, 320, 600), s(820, 260, 320, 600), s(60, 900, 320, 600), s(440, 900, 320, 600)],
    "corporate.deck": [s(60, 200, 1080, 720), s(60, 1000, 255, 170), s(333, 1000, 255, 170), s(606, 1000, 255, 170), s(879, 1000, 255, 170)],
    "corporate.agenda": [s(260, 120, 435, 290), s(260, 440, 435, 290), s(260, 760, 435, 290), s(260, 1080, 435, 290), s(260, 1400, 435, 290)],
    "corporate.reportspread": [s(60, 60, 1080, 720), s(60, 820, 530, 400), s(610, 820, 530, 400), s(60, 1260, 350, 420), s(430, 1260, 350, 420)],
  },
  themeBoxes: {
    "corporate.report": { width: 1080, height: 520, focus: { x: 0.5, y: 0.4 } },
  },
};
