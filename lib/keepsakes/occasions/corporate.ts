import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/**
 * Corporate (D34, provisional): three collections beside Print and Signature, ported from the
 * occasion prototypes: Gala night, Conference grid and Annual report. Each owns its palette and
 * faces (D35). The organisation and the year are read from the event name (`corpParts`), never
 * guessed. D33's Corporate ids (`corporate.badge`, `corporate.press`, `corporate.slide`,
 * `corporate.report`, `corporate.teamwall`, `corporate.deck`, `corporate.agenda`,
 * `corporate.reportspread`) are retired, and no new id reuses one.
 */

export const CORPORATE_COLLECTIONS = {
  gala: { key: "gala", label: "Gala night" },
  conference: { key: "conference", label: "Conference grid" },
  report: { key: "report", label: "Annual report" },
} as const;

const GALA = CORPORATE_COLLECTIONS.gala;
const CONF = CORPORATE_COLLECTIONS.conference;
const REP = CORPORATE_COLLECTIONS.report;
const uses = { image: false, color: true, hashtag: true } as const;
const GALA_FACES = ["cinzel-deco-700", "cinzel-400", "playfair-italic-400"] as const;
const CONF_FACES = ["archivo-black-400", "space-mono-700"] as const;
const REP_FACES = ["instrument-400", "instrument-italic-400"] as const;

export const CORPORATE_SINGLE = [
  { family: "single", id: "corporate.certificate", label: "Certificate", line: "Your photo on an engraved certificate", uses, collection: GALA, faces: GALA_FACES },
  { family: "single", id: "corporate.blacktie", label: "Black tie", line: "Your photo in an art-deco border", uses, collection: GALA, faces: GALA_FACES },
  { family: "single", id: "corporate.ticket", label: "Gala ticket", line: "Your photo on a gala ticket", uses, collection: GALA, faces: GALA_FACES },
  { family: "single", id: "corporate.medallion", label: "Medallion", line: "Your photo in a gold medallion", uses, collection: GALA, faces: GALA_FACES },
  { family: "single", id: "corporate.presspass", label: "Press pass", line: "Your photo on a lanyard pass", uses, collection: CONF, faces: CONF_FACES },
  { family: "single", id: "corporate.swiss", label: "Swiss poster", line: "A grid poster in black and vermilion", uses, collection: CONF, faces: CONF_FACES },
  { family: "single", id: "corporate.session", label: "Session card", line: "A black session card", uses, collection: CONF, faces: CONF_FACES },
  { family: "single", id: "corporate.stage", label: "Stage", line: "Your photo on the stage screen", uses, collection: CONF, faces: CONF_FACES },
  { family: "single", id: "corporate.cover", label: "Report cover", line: "An annual report cover", uses, collection: REP, faces: REP_FACES },
  { family: "single", id: "corporate.keynote", label: "Keynote", line: "Your photo on a keynote slide", uses, collection: REP, faces: REP_FACES },
  { family: "single", id: "corporate.figure", label: "Figure", line: "Your photo as Figure 1", uses, collection: REP, faces: REP_FACES },
  { family: "single", id: "corporate.pullquote", label: "Pull quote", line: "Your message as a pull quote", uses, collection: REP, faces: REP_FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

export const CORPORATE_FULL_SET = [
  { family: "fullSet", id: "corporate.decogallery", label: "Deco gallery", line: "Your five in art-deco borders", uses, collection: GALA, faces: GALA_FACES },
  { family: "fullSet", id: "corporate.folio", label: "Engraved folio", line: "Your five in a guilloche border", uses, collection: GALA, faces: GALA_FACES },
  { family: "fullSet", id: "corporate.modular", label: "Modular grid", line: "Your five on a Swiss grid", uses, collection: CONF, faces: CONF_FACES },
  { family: "fullSet", id: "corporate.schedule", label: "Schedule board", line: "Your five down a vermilion board", uses, collection: CONF, faces: CONF_FACES },
  { family: "fullSet", id: "corporate.review", label: "Year in review", line: "Your five as report figures", uses, collection: REP, faces: REP_FACES },
  { family: "fullSet", id: "corporate.boarddeck", label: "Board deck", line: "Your five as keynote slides", uses, collection: REP, faces: REP_FACES },
] as const satisfies readonly KeepsakeStyleMeta[];

export const CORPORATE_GEOMETRY: OccasionGeometry = {
  windows: {
    "corporate.certificate": { portrait: box(400, 500), landscape: box(680, 500) },
    "corporate.blacktie": { portrait: box(560, 700), landscape: box(760, 570) },
    "corporate.ticket": { portrait: box(420, 520), landscape: box(780, 520) },
    "corporate.medallion": { portrait: box(360, 460), landscape: box(460, 345) },
    "corporate.presspass": { portrait: box(420, 520), landscape: box(660, 495) },
    "corporate.swiss": { portrait: box(488, 610), landscape: box(600, 450) },
    "corporate.session": { portrait: box(500, 620), landscape: box(826, 620) },
    "corporate.stage": { portrait: box(688, 860), landscape: box(1080, 810) },
    "corporate.cover": { portrait: box(460, 700), landscape: box(460, 345) },
    "corporate.keynote": { portrait: box(432, 540), landscape: box(960, 540) },
    "corporate.figure": { portrait: box(500, 620), landscape: box(826, 620) },
    "corporate.pullquote": { portrait: box(240, 300), landscape: box(300, 225) },
  },
  slots: {
    "corporate.decogallery": [s(240, 470, 720, 480), s(120, 1020, 438, 292), s(642, 1020, 438, 292), s(120, 1382, 438, 292), s(642, 1382, 438, 292)],
    "corporate.folio": [s(120, 520, 468, 312), s(612, 520, 468, 312), s(280, 856, 640, 427), s(120, 1307, 468, 312), s(612, 1307, 468, 312)],
    "corporate.modular": [s(60, 560, 530, 728), s(610, 560, 530, 354), s(610, 934, 530, 354), s(60, 1308, 530, 400), s(610, 1308, 530, 400)],
    "corporate.schedule": [s(822, 470, 318, 212), s(822, 714, 318, 212), s(822, 958, 318, 212), s(822, 1202, 318, 212), s(822, 1446, 318, 212)],
    "corporate.review": [s(240, 450, 720, 480), s(120, 990, 465, 310), s(615, 990, 465, 310), s(120, 1360, 465, 310), s(615, 1360, 465, 310)],
    "corporate.boarddeck": [s(210, 400, 780, 520), s(90, 970, 495, 330), s(615, 970, 495, 330), s(90, 1350, 495, 330), s(615, 1350, 495, 330)],
  },
  themeBoxes: {},
};
