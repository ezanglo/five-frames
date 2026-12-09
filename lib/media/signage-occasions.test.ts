import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { OCCASION_KEYS } from "@/lib/looks/occasions";
import { LOOK_DEFINITIONS, lookById, OCCASION_LOOKS } from "@/lib/looks/registry";
import { liveSignageQr, PREVIEW_QR, renderEventSignage } from "@/lib/media/signage";
import { SIGNAGE_FORMATS } from "@/lib/media/signage-formats";
import { contains, intersects, WHITE } from "@/lib/media/signage-layout";
import { OCCASION_SIGN_DESIGNS, shapeContains } from "@/lib/media/signage-occasions";
import { deriveAccentRoles } from "@/lib/theme/accents";
import { decodedDestination, decodeSvgQr } from "@/test/qr-decode";

/**
 * D33's signage suite: every occasion × look × format keeps the QR rules — the plate white on
 * white and untouched, every mark in the safe area, nothing overlapping — and the occasion's form
 * stays decorative: every field text and the lockup sit inside the field's outline, and the QR
 * card's border never meets the plate, its brackets, the lockup or a text. A real decoder reads
 * the live code, and a preview decodes to nothing. Other has no design: its signs are the
 * original ones (the original signage tests hold them). Set `SIGN_SHEET_DIR` to write PNGs.
 */

const ORIGIN = "https://www.fiveframes.app";
const TOKEN = "M762o_Rv0ng2yesJu1VpAA";
const LIVE = liveSignageQr({ activated_at: "2026-10-01T00:00:00Z", event_token: TOKEN, join_code: "K7QM4X" }, ORIGIN)!;
const IMAGE = readFileSync(path.resolve(import.meta.dirname, "../../test/fixtures/theme-sample-transcoded.jpg"));
const NAMES = ["Ana & Marco", "The Reyes–Villanueva Family Homecoming Weekend and Grand Reunion"];
const SHEET_DIR = process.env.SIGN_SHEET_DIR;

const OCCASIONS = OCCASION_KEYS.filter((o) => o !== "other");

describe("occasion sign designs", () => {
  it("every occasion but Other has one; Other keeps the original signs", () => {
    expect(Object.keys(OCCASION_SIGN_DESIGNS).sort()).toEqual([...OCCASIONS].sort());
    expect(OCCASION_SIGN_DESIGNS.other).toBeUndefined();
  });

  it("each occasion's field outline and QR border differ from every other occasion's", () => {
    const designs = Object.values(OCCASION_SIGN_DESIGNS);
    expect(new Set(designs.map((d) => d.field)).size).toBe(designs.length);
    expect(new Set(designs.map((d) => d.qrFrame)).size).toBe(designs.length);
  });
});

const CASES = OCCASIONS.flatMap((occasion) =>
  SIGNAGE_FORMATS.map((format) => ({ occasion, format })),
);

describe("every occasion × look × signage format", () => {
  it.each(CASES)("$occasion · $format", async ({ occasion, format }) => {
    for (const [li, look] of (SHEET_DIR ? [lookById(OCCASION_LOOKS[occasion][0])] : LOOK_DEFINITIONS).entries()) {
      const i = li % 2;
      const { svg, layout } = await renderEventSignage(format, {
        eventName: NAMES[i],
        eventDate: "2026-12-12",
        hashtag: i ? "ReyesVillanuevaReunion2026" : "AnaAndMarco",
        accent: deriveAccentRoles(look.suggestedAccent ?? "violet"),
        themeImage: i ? null : IMAGE,
        qr: LIVE,
        joinAddress: "fiveframes.app/join",
        tableNumber: 100,
        look,
        occasion,
      });
      const what = `${look.id}`;

      expect(svg, what).toContain(`fill="${WHITE}"/>`);
      const marks = [{ what: "lockup", rect: layout.lockup }, ...layout.texts.map((t) => ({ what: `text:${t.role}`, rect: t.box }))];
      for (const m of marks) {
        expect(intersects(m.rect, layout.plate), `${what} ${m.what} touches the plate`).toBe(false);
        expect(contains(layout.safe, m.rect), `${what} ${m.what} leaves the safe area`).toBe(true);
      }
      const texts = layout.texts.filter((t) => t.role !== "previewLabel" && t.role !== "previewNote");
      for (const [j, a] of texts.entries()) {
        for (const b of texts.slice(j + 1)) expect(intersects(a.box, b.box), `${what} ${a.text} / ${b.text}`).toBe(false);
      }

      if (layout.field) {
        // The occasion's outline clips the field; everything on the field stays inside it.
        expect(layout.shape, what).not.toBeNull();
        expect(svg).toContain('clip-path="url(#ff-shape)"');
        const onField = [layout.lockup, ...layout.texts.filter((t) => ["name", "date", "hashtag", "tableNumber", "tableLabel"].includes(t.role)).map((t) => t.box)];
        for (const rect of onField) {
          expect(shapeContains(layout.shape!.kind, layout.field, layout.shape!.edge, rect), `${what} mark outside the ${layout.shape!.kind} outline`).toBe(true);
        }
        expect(intersects(layout.field, layout.plate)).toBe(false);
        expect(layout.frame).toBeNull();
      } else {
        // The QR card: its border runs in the outer margin, clear of every mark and the plate.
        expect(layout.frame, what).not.toBeNull();
        for (const b of layout.frame!.bounds) {
          expect(intersects(b, layout.plate), `${what} frame touches the plate`).toBe(false);
          for (const s of layout.brackets.segments) expect(intersects(b, s), `${what} frame touches a bracket`).toBe(false);
          for (const m of marks) expect(intersects(b, m.rect), `${what} frame touches ${m.what}`).toBe(false);
          expect(intersects(b, layout.band), `${what} frame touches the band`).toBe(false);
        }
      }

      expect(await decodeSvgQr(svg), what).toBe(`${ORIGIN}/e/${TOKEN}`);

      if (SHEET_DIR) {
        mkdirSync(path.join(SHEET_DIR, occasion), { recursive: true });
        await sharp(Buffer.from(svg)).png().toFile(path.join(SHEET_DIR, occasion, `${format}.png`));
      }
    }

    const preview = await renderEventSignage(format, {
      eventName: NAMES[0],
      eventDate: null,
      hashtag: null,
      accent: deriveAccentRoles("violet"),
      themeImage: null,
      qr: PREVIEW_QR,
      joinAddress: "fiveframes.app/join",
      tableNumber: 7,
      look: lookById("original"),
      occasion,
    });
    expect(await decodedDestination(preview.svg)).toBeNull();
  }, 240_000);
});
