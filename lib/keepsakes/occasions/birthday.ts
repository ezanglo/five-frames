import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/**
 * Birthday (D34, provisional): three collections beside Print and Signature, ported from the
 * occasion prototypes: Pâtisserie, Foil balloon party and Milestone editorial. Each owns its
 * palette and faces (D35). The age and the honoree are read from the event name when it says them
 * (`names.ts`), never guessed. D33's Birthday ids (`birthday.instant`, `birthday.banner`,
 * `birthday.sticker`, `birthday.gifttag`, `birthday.photostrip`, `birthday.stickersheet`,
 * `birthday.balloons`, `birthday.partyboard`) are retired, and no new id reuses one.
 */

export const BIRTHDAY_COLLECTIONS = {
  patisserie: { key: "patisserie", label: "Pâtisserie" },
  balloon: { key: "balloon", label: "Foil balloon party" },
  milestone: { key: "milestone", label: "Milestone editorial" },
} as const;

const PAT = BIRTHDAY_COLLECTIONS.patisserie;
const BAL = BIRTHDAY_COLLECTIONS.balloon;
const MIL = BIRTHDAY_COLLECTIONS.milestone;
const uses = { image: false, color: true, hashtag: true } as const;
const PAT_FACES = ["pinyon-400", "cinzel-400", "playfair-italic-400"] as const;
const BAL_FACES = ["dm-serif-400", "great-vibes-400", "fredoka-600"] as const;
const MIL_FACES = ["abril-400", "instrument-400", "instrument-italic-400", "pinyon-400"] as const;

export const BIRTHDAY_SINGLE = [
  { family: "single", id: "birthday.cakebox", label: "Cake box", line: "Your photo on a ribboned cake box", uses, collection: PAT, faces: PAT_FACES },
  { family: "single", id: "birthday.plaque", label: "Cake plaque", line: "A chocolate plaque under your photo", uses, collection: PAT, faces: PAT_FACES },
  { family: "single", id: "birthday.doily", label: "Doily", line: "Your photo on a paper doily", uses, collection: PAT, faces: PAT_FACES },
  { family: "single", id: "birthday.raspberry", label: "Raspberry foil", line: "Gold script on raspberry", uses, collection: PAT, faces: PAT_FACES },
  { family: "single", id: "birthday.numerals", label: "Balloon numbers", line: "Foil balloon numbers over your photo", uses, collection: BAL, faces: BAL_FACES },
  { family: "single", id: "birthday.bouquet", label: "Balloon bouquet", line: "An arched photo between balloon bouquets", uses, collection: BAL, faces: BAL_FACES },
  { family: "single", id: "birthday.letters", label: "Balloon letters", line: "The name in silver foil letters", uses, collection: BAL, faces: BAL_FACES },
  { family: "single", id: "birthday.snapshot", label: "Snapshot", line: "A tilted print tied to a balloon", uses, collection: BAL, faces: BAL_FACES },
  { family: "single", id: "birthday.cover", label: "Cover", line: "A magazine cover with a gold numeral", uses, collection: MIL, faces: MIL_FACES },
  { family: "single", id: "birthday.numeral", label: "Numeral", line: "A giant gold number beside your photo", uses, collection: MIL, faces: MIL_FACES },
  { family: "single", id: "birthday.feature", label: "Feature", line: "A feature page with a big number", uses, collection: MIL, faces: MIL_FACES },
  { family: "single", id: "birthday.contents", label: "Contents", line: "A contents page in black and gold", uses, collection: MIL, faces: MIL_FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

export const BIRTHDAY_FULL_SET = [
  { family: "fullSet", id: "birthday.pastrybox", label: "Pastry box", line: "Your five in a ribboned pastry box", uses, collection: PAT, faces: PAT_FACES },
  { family: "fullSet", id: "birthday.tiered", label: "Tiered cake", line: "Your five as the tiers of a cake", uses, collection: PAT, faces: PAT_FACES },
  { family: "fullSet", id: "birthday.bunch", label: "Balloon bunch", line: "Your five as foil balloons on one bow", uses, collection: BAL, faces: BAL_FACES },
  { family: "fullSet", id: "birthday.champagne", label: "Champagne grid", line: "Your five under balloon numbers", uses, collection: BAL, faces: BAL_FACES },
  { family: "fullSet", id: "birthday.blackgrid", label: "Black grid", line: "Your five on a black and gold page", uses, collection: MIL, faces: MIL_FACES },
  { family: "fullSet", id: "birthday.essay", label: "Photo essay", line: "Your five as an ivory photo essay", uses, collection: MIL, faces: MIL_FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

const BUNCH = [
  { cx: 600, cy: 420, R: 200 },
  { cx: 290, cy: 790, R: 165 },
  { cx: 910, cy: 790, R: 165 },
  { cx: 430, cy: 1140, R: 150 },
  { cx: 770, cy: 1140, R: 150 },
].map((b) => s(b.cx - b.R, b.cy - b.R, 2 * b.R, 2 * b.R));

export const BIRTHDAY_GEOMETRY: OccasionGeometry = {
  windows: {
    "birthday.cakebox": { portrait: box(500, 620), landscape: box(780, 600) },
    "birthday.plaque": { portrait: box(580, 720), landscape: box(760, 600) },
    "birthday.doily": { portrait: box(440, 540), landscape: box(560, 420) },
    "birthday.raspberry": { portrait: box(640, 760), landscape: box(800, 600) },
    "birthday.numerals": { portrait: box(400, 480), landscape: box(820, 480) },
    "birthday.bouquet": { portrait: box(540, 640), landscape: box(660, 500) },
    "birthday.letters": { portrait: box(560, 680), landscape: box(840, 620) },
    "birthday.snapshot": { portrait: box(520, 600), landscape: box(608, 456) },
    "birthday.cover": { portrait: box(1080, 1350), landscape: box(1080, 810) },
    "birthday.numeral": { portrait: box(600, 740), landscape: box(860, 600) },
    "birthday.feature": { portrait: box(650, 740), landscape: box(650, 488) },
    "birthday.contents": { portrait: box(520, 640), landscape: box(940, 640) },
  },
  slots: {
    "birthday.pastrybox": [s(210, 380, 780, 520), s(120, 940, 460, 310), s(620, 940, 460, 310), s(120, 1290, 460, 310), s(620, 1290, 460, 310)],
    "birthday.tiered": [s(355, 450, 490, 330), s(200, 840, 388, 330), s(612, 840, 388, 330), s(90, 1230, 498, 340), s(612, 1230, 498, 340)],
    "birthday.bunch": [BUNCH[0], BUNCH[1], BUNCH[2], BUNCH[3], BUNCH[4]],
    "birthday.champagne": [s(180, 440, 840, 560), s(100, 1022, 489, 330), s(611, 1022, 489, 330), s(100, 1374, 489, 330), s(611, 1374, 489, 330)],
    "birthday.blackgrid": [s(180, 400, 840, 560), s(70, 1010, 500, 334), s(630, 1010, 500, 334), s(70, 1394, 500, 334), s(630, 1394, 500, 334)],
    "birthday.essay": [s(70, 560, 560, 720), s(660, 560, 470, 345), s(660, 935, 470, 345), s(70, 1310, 500, 334), s(600, 1310, 530, 354)],
  },
  themeBoxes: {},
};
