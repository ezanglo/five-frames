import type { KeepsakeStyleMeta } from "../styles";
import { box, s, type OccasionGeometry } from "./types";

/** Birthday: the party table (design-direction.md → "Occasion keepsakes and signage"). */
export const BIRTHDAY_SINGLE = [
  { family: "single", id: "birthday.instant", label: "Instant print", line: "A thick-lipped instant print", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "birthday.banner", label: "Bunting", line: "Party flags over your photo", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "birthday.sticker", label: "Die-cut sticker", line: "Your photo as a sticker, name on a badge", uses: { image: false, color: true, hashtag: true } },
  { family: "single", id: "birthday.gifttag", label: "Gift tag", line: "A gift tag on a string", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const BIRTHDAY_FULL_SET = [
  { family: "fullSet", id: "birthday.photostrip", label: "Booth pair", line: "Two photobooth strips side by side", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "birthday.stickersheet", label: "Sticker sheet", line: "Your five as kiss-cut stickers", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "birthday.balloons", label: "Balloon bunch", line: "Five balloons on one string", uses: { image: false, color: true, hashtag: true } },
  { family: "fullSet", id: "birthday.partyboard", label: "Party board", line: "A big name board over your five", uses: { image: false, color: true, hashtag: true } },
] as const satisfies readonly KeepsakeStyleMeta[];

export const BIRTHDAY_GEOMETRY: OccasionGeometry = {
  windows: {
    "birthday.instant": { portrait: box(760, 800), landscape: box(800, 620) },
    "birthday.banner": { portrait: box(800, 720), landscape: box(880, 600) },
    "birthday.sticker": { portrait: box(680, 780), landscape: box(800, 600) },
    "birthday.gifttag": { portrait: box(600, 660), landscape: box(660, 500) },
  },
  slots: {
    "birthday.photostrip": [s(130, 150, 400, 380), s(130, 560, 400, 380), s(130, 970, 400, 380), s(670, 250, 400, 380), s(670, 660, 400, 380)],
    "birthday.stickersheet": [s(100, 110, 460, 460), s(620, 130, 480, 340), s(620, 540, 480, 480), s(120, 640, 420, 420), s(120, 1130, 520, 400)],
    "birthday.balloons": [s(90, 100, 340, 340), s(450, 60, 340, 340), s(810, 110, 300, 300), s(230, 470, 340, 340), s(620, 440, 360, 360)],
    "birthday.partyboard": [s(60, 560, 520, 520), s(620, 560, 520, 520), s(60, 1120, 340, 440), s(430, 1120, 340, 440), s(800, 1120, 340, 440)],
  },
  themeBoxes: {},
};
