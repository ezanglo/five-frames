import { CENTER_FOCUS } from "../crop";
import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/** Wedding: the stationery suite (design-direction.md → "Occasion keepsakes and signage"). */
export const WEDDING_SINGLE = [
  { family: "single", id: "wedding.arch", label: "Arch window", line: "Your photo under a paper arch", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "wedding.placecard", label: "Place card", line: "A folded place card with your photo", uses: { image: true, color: true, hashtag: true } },
  { family: "single", id: "wedding.invitation", label: "Invitation", line: "Set like the invitation, name first", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "wedding.vellum", label: "Vellum wrap", line: "A print wrapped in vellum and ribbon", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const WEDDING_FULL_SET = [
  { family: "fullSet", id: "wedding.album", label: "Album spread", line: "Two album pages: one large, four below", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "wedding.gallery", label: "Gallery wall", line: "Matted prints hung on a wall", uses: { image: true, color: true, hashtag: true } },
  { family: "fullSet", id: "wedding.ribbon", label: "Ribbon column", line: "Your five down a ribbon", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "wedding.archrow", label: "Arch windows", line: "Five arched windows", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const WEDDING_GEOMETRY: OccasionGeometry = {
  windows: {
    "wedding.arch": { portrait: box(560, 700), landscape: box(640, 480) },
    "wedding.placecard": { portrait: box(720, 640), landscape: box(820, 560) },
    "wedding.invitation": { portrait: box(560, 560), landscape: box(640, 440) },
    "wedding.vellum": { portrait: box(820, 820), landscape: box(860, 620) },
  },
  slots: {
    "wedding.album": [s(150, 230, 900, 600), s(150, 960, 440, 330), s(610, 960, 440, 330), s(150, 1310, 440, 330), s(610, 1310, 440, 330)],
    "wedding.gallery": [s(90, 140, 520, 700), s(690, 140, 420, 420), s(690, 640, 420, 300), s(90, 960, 600, 420), s(780, 1020, 330, 440)],
    "wedding.ribbon": [s(250, 70, 400, 270), s(550, 360, 400, 270), s(250, 650, 400, 270), s(550, 940, 400, 270), s(250, 1230, 400, 270)],
    "wedding.archrow": [s(80, 90, 500, 700), s(620, 90, 500, 700), s(80, 870, 320, 480), s(440, 870, 320, 480), s(800, 870, 320, 480)],
  },
  themeBoxes: {
    "wedding.placecard": { width: 1080, height: 1350, focus: CENTER_FOCUS },
    "wedding.gallery": { width: 1200, height: 1800, focus: CENTER_FOCUS },
  },
};
