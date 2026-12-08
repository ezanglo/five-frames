import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import { describe, expect, it } from "vitest";
import { renderFullSetKeepsakeJpeg, renderSingleKeepsakeJpeg } from "@/lib/keepsakes/render";
import { FULL_SET_STYLES, SINGLE_STYLES } from "@/lib/keepsakes/styles";
import { LOOK_DEFINITIONS } from "./registry";

/**
 * D31's validation suite, export half: every look × every style of both families renders through
 * the real Satori + resvg pipeline (bundled fonts, ornament and texture data URIs) to a correctly
 * sized JPEG. Run with `LOOK_SHEET_DIR=/some/dir` to also write a contact sheet per look for the
 * visual review (design-direction.md → "Occasions and looks").
 */

const PHOTOS = [
  "public/marketing/photos/guest-toast-string-lights-960.webp",
  "public/marketing/photos/occasion-wedding-dancing-960.webp",
  "public/marketing/photos/guest-group-selfie-960.webp",
  "public/marketing/photos/occasion-birthday-cake-960.webp",
  "public/marketing/photos/occasion-family-gathering-960.webp",
].map((file) => readFileSync(join(process.cwd(), file)));
const THEME = readFileSync(join(process.cwd(), "public/marketing/photos/theme-lights-in-trees-960.webp"));
const SHEET_DIR = process.env.LOOK_SHEET_DIR;

describe("every look renders every style", () => {
  for (const look of LOOK_DEFINITIONS) {
    it(`${look.id}`, async () => {
      const event = {
        name: "Ana & Marco",
        event_date: "2026-12-12",
        hashtag: "AnaAndMarco",
        accent_color: look.suggestedAccent ?? "violet",
        occasion: look.occasions[0],
        look: look.id,
        plan: "celebration" as const,
      };
      const tiles: Buffer[] = [];
      for (const [i, { id }] of SINGLE_STYLES.entries()) {
        const jpeg = await renderSingleKeepsakeJpeg({
          event,
          style: id,
          photo: PHOTOS[i % PHOTOS.length],
          message: i === 3 ? "Best night ever" : null,
          themeImage: i % 2 ? THEME : null,
        });
        const meta = await sharp(jpeg).metadata();
        expect([meta.width, meta.height]).toEqual([1080, 1350]);
        tiles.push(jpeg);
      }
      for (const [i, { id }] of FULL_SET_STYLES.entries()) {
        const jpeg = await renderFullSetKeepsakeJpeg({ event, style: id, photos: PHOTOS, themeImage: i % 2 ? THEME : null });
        const meta = await sharp(jpeg).metadata();
        expect([meta.width, meta.height]).toEqual([1200, 1800]);
        tiles.push(jpeg);
      }
      if (SHEET_DIR) {
        mkdirSync(join(SHEET_DIR, look.id), { recursive: true });
        tiles.forEach((t, i) => writeFileSync(join(SHEET_DIR, look.id, `${i}.jpg`), t));
        const thumbs = await Promise.all(tiles.map((t) => sharp(t).resize({ height: 450 }).png().toBuffer()));
        // Five per row, 450 tall.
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
          .toFile(join(SHEET_DIR, `${look.id}.png`));
      }
    }, 60_000);
  }
});
