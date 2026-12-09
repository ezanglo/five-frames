import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { describe, expect, it } from "vitest";
import { renderFullSetKeepsakeJpeg, renderSingleKeepsakeJpeg } from "@/lib/keepsakes/render";
import { OCCASION_STYLES, SINGLE_STYLES, FULL_SET_STYLES } from "@/lib/keepsakes/styles";
import { OCCASION_KEYS } from "@/lib/looks/occasions";
import { LOOK_DEFINITIONS, OCCASION_LOOKS } from "@/lib/looks/registry";

/**
 * D33's export suite: every occasion's own styles render through the real Satori + resvg
 * pipeline at the family canvas, in every look. Names vary in length across looks (the long-name
 * fixture included), and theme image, message, date and hashtag come and go, so every style is
 * exercised with and without each. Run with `OCCASION_SHEET_DIR=/some/dir` to also write a
 * contact sheet per occasion × look for the visual review.
 */

const PHOTOS = [
  "public/marketing/photos/guest-toast-string-lights-960.webp",
  "public/marketing/photos/occasion-wedding-dancing-960.webp",
  "public/marketing/photos/guest-group-selfie-960.webp",
  "public/marketing/photos/occasion-birthday-cake-960.webp",
  "public/marketing/photos/occasion-family-gathering-960.webp",
].map((file) => readFileSync(join(process.cwd(), file)));
const THEME = readFileSync(join(process.cwd(), "public/marketing/photos/theme-lights-in-trees-960.webp"));
const SHEET_DIR = process.env.OCCASION_SHEET_DIR;
const ONLY = process.env.OCCASION_ONLY;

const NAMES = ["Ana & Marco", "Sofia’s Debut", "The Reyes–Villanueva Family Homecoming Weekend", "Leo’s Graduation Party"];

const OCCASIONS = OCCASION_KEYS.filter((o) => o !== "other" && (!ONLY || ONLY === o));

describe("every occasion's styles render in every look", () => {
  for (const occasion of OCCASIONS) {
    const looks = SHEET_DIR ? [...OCCASION_LOOKS[occasion], "original"].map((id) => LOOK_DEFINITIONS.find((l) => l.id === id)!) : LOOK_DEFINITIONS;
    for (const [li, look] of looks.entries()) {
      it(`${occasion} × ${look.id}`, async () => {
        const event = {
          name: SHEET_DIR ? "Ana & Marco" : NAMES[li % NAMES.length],
          event_date: li % 5 === 4 ? null : "2026-12-12",
          hashtag: li % 7 === 6 ? null : "AnaAndMarco",
          accent_color: look.suggestedAccent ?? "violet",
          occasion,
          look: look.id,
          plan: "celebration" as const,
        };
        const own = OCCASION_STYLES[occasion];
        const tiles: Buffer[] = [];
        for (const [i, { id }] of own.single.entries()) {
          const jpeg = await renderSingleKeepsakeJpeg({
            event,
            style: id,
            photo: PHOTOS[(i + li) % PHOTOS.length],
            message: (i + li) % 3 === 0 ? "Best night ever" : null,
            themeImage: (i + li) % 2 ? THEME : null,
          });
          const meta = await sharp(jpeg).metadata();
          expect([meta.width, meta.height]).toEqual([1080, 1350]);
          tiles.push(jpeg);
        }
        for (const [i, { id }] of own.fullSet.entries()) {
          const jpeg = await renderFullSetKeepsakeJpeg({ event, style: id, photos: PHOTOS, themeImage: (i + li) % 2 ? THEME : null });
          const meta = await sharp(jpeg).metadata();
          expect([meta.width, meta.height]).toEqual([1200, 1800]);
          tiles.push(jpeg);
        }
        if (SHEET_DIR) await contactSheet(join(SHEET_DIR, occasion), look.id, tiles);
      }, 120_000);
    }
  }

  it("Other keeps the original ten, unchanged", () => {
    expect(OCCASION_STYLES.other.single).toBe(SINGLE_STYLES);
    expect(OCCASION_STYLES.other.fullSet).toBe(FULL_SET_STYLES);
  });
});

async function contactSheet(dir: string, name: string, tiles: Buffer[]) {
  mkdirSync(dir, { recursive: true });
  const thumbs = await Promise.all(tiles.map((t) => sharp(t).resize({ height: 450 }).png().toBuffer()));
  const widths = await Promise.all(thumbs.map(async (t) => (await sharp(t).metadata()).width ?? 0));
  const composites: OverlayOptions[] = [];
  let x = 0;
  let y = 0;
  thumbs.forEach((input, i) => {
    if (i === 5) {
      x = 0;
      y = 470;
    }
    composites.push({ input, left: x, top: y });
    x += widths[i] + 20;
  });
  await sharp({ create: { width: 1900, height: 920, channels: 3, background: "#d9d7de" } })
    .composite(composites)
    .png()
    .toFile(join(dir, `${name}.png`));
  writeFileSync(join(dir, `${name}.txt`), "");
}
