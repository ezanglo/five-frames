import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/** Party: gig night (design-direction.md → "Occasion keepsakes and signage"). */
export const PARTY_SINGLE = [
  { family: "single", id: "party.flyer", label: "Gig flyer", line: "A slanted headline over your photo", uses: { image: true, color: true, hashtag: true } },
  { family: "single", id: "party.stub", label: "Ticket stub", line: "A torn stub with a big date stamp", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "party.wristband", label: "Wristband", line: "An event wristband across your photo’s card", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "party.sleeve", label: "Record sleeve", line: "Your photo as the record sleeve", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const PARTY_FULL_SET = [
  { family: "fullSet", id: "party.mosaic", label: "Mosaic", line: "Your five as tight tiles", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "party.pasteup", label: "Paste-up wall", line: "Taped up like flyers on a wall", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "party.ticketroll", label: "Ticket roll", line: "Five tickets on one roll", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "party.lightbox", label: "Light box", line: "A marquee of bulbs around your five", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const PARTY_GEOMETRY: OccasionGeometry = {
  windows: {
    "party.flyer": { portrait: box(860, 760), landscape: box(900, 620) },
    "party.stub": { portrait: box(800, 760), landscape: box(860, 600) },
    "party.wristband": { portrait: box(880, 820), landscape: box(920, 660) },
    "party.sleeve": { portrait: box(680, 680), landscape: box(680, 680) },
  },
  slots: {
    "party.mosaic": [s(60, 60, 700, 520), s(772, 60, 368, 520), s(60, 592, 368, 520), s(440, 592, 700, 520), s(60, 1124, 700, 470)],
    "party.pasteup": [s(90, 100, 470, 560), s(640, 150, 470, 560), s(100, 760, 470, 470), s(640, 800, 470, 560), s(110, 1320, 470, 380)],
    "party.ticketroll": [s(180, 85, 400, 270), s(180, 415, 400, 270), s(180, 745, 400, 270), s(180, 1075, 400, 270), s(180, 1405, 400, 270)],
    "party.lightbox": [s(130, 190, 460, 540), s(610, 190, 460, 540), s(130, 750, 300, 400), s(450, 750, 300, 400), s(770, 750, 300, 400)],
  },
  themeBoxes: {
    "party.flyer": { width: 1080, height: 1350, focus: { x: 0.5, y: 0.35 } },
  },
};
