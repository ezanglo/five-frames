import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { liveSignageQr, PREVIEW_QR, renderEventSignage } from "@/lib/media/signage";
import { SIGNAGE_FORMATS } from "@/lib/media/signage-formats";
import { contains, intersects, type Rect, WHITE } from "@/lib/media/signage-layout";
import { deriveAccentRoles } from "@/lib/theme/accents";
import { decodedDestination, decodeSvgQr } from "@/test/qr-decode";
import { frameClipPath } from "./ornaments";
import { LOOK_DEFINITIONS } from "./registry";

/**
 * D31's validation suite, signage half: every look × every format keeps the QR rules (criteria
 * 49–53) — the plate white on white and untouched, every mark inside the safe area, the name on
 * the field, the ornament inside the field's band and clear of every mark — and a real decoder
 * reads the live code (and nothing from a preview) in every look.
 */

const ORIGIN = "https://www.fiveframes.app";
const TOKEN = "M762o_Rv0ng2yesJu1VpAA";
const LIVE = liveSignageQr({ activated_at: "2026-10-01T00:00:00Z", event_token: TOKEN, join_code: "K7QM4X" }, ORIGIN)!;
const IMAGE = readFileSync(path.resolve(import.meta.dirname, "../../test/fixtures/theme-sample-transcoded.jpg"));
const NAMES = ["Ana & Marco", "The Reyes–Villanueva Family Homecoming Weekend and Grand Reunion"];

/** The band frame as four rectangles, for intersection tests. */
function bandRects(box: Rect, band: number): Rect[] {
  return [
    { x: box.x, y: box.y, width: box.width, height: band },
    { x: box.x, y: box.y + box.height - band, width: box.width, height: band },
    { x: box.x, y: box.y, width: band, height: box.height },
    { x: box.x + box.width - band, y: box.y, width: band, height: box.height },
  ];
}

const CASES = LOOK_DEFINITIONS.flatMap((look) => SIGNAGE_FORMATS.map((format) => ({ look: look.id, format })));

describe("every look × every signage format", () => {
  it.each(CASES)("$look · $format", async ({ look: id, format }) => {
    const look = LOOK_DEFINITIONS.find((l) => l.id === id)!;
    for (const [i, name] of NAMES.entries()) {
      const { svg, layout } = await renderEventSignage(format, {
        eventName: name,
        eventDate: "2026-12-12",
        hashtag: i ? "ReyesVillanuevaReunion2026" : "AnaAndMarco",
        accent: deriveAccentRoles(look.suggestedAccent ?? "violet"),
        themeImage: i ? null : IMAGE,
        qr: LIVE,
        joinAddress: "fiveframes.app/join",
        tableNumber: 100,
        look,
      });

      // The plate stays white, on white, untouched by anything.
      expect(svg).toContain(`fill="${WHITE}"/>`);
      if (layout.field) expect(intersects(layout.field, layout.plate)).toBe(false);
      const marks = [
        { what: "lockup", rect: layout.lockup },
        ...layout.texts.map((t) => ({ what: `text:${t.role}`, rect: t.box })),
      ];
      for (const { what, rect } of marks) {
        expect(intersects(rect, layout.plate), `${what} touches the plate`).toBe(false);
        expect(contains(layout.safe, rect), `${what} leaves the safe area`).toBe(true);
      }
      const texts = layout.texts.filter((t) => t.role !== "previewLabel" && t.role !== "previewNote");
      for (const [j, a] of texts.entries()) {
        for (const b of texts.slice(j + 1)) expect(intersects(a.box, b.box), `${a.text} / ${b.text}`).toBe(false);
      }
      if (layout.field) {
        for (const t of layout.texts.filter((t) => ["name", "date", "hashtag", "tableNumber"].includes(t.role))) {
          expect(contains(layout.field, t.box), `${t.role} off the field`).toBe(true);
        }
      }

      // The ornament lives only in the field's band, clear of every mark and of the plate.
      if (layout.ornament) {
        expect(layout.field).not.toBeNull();
        expect(contains(layout.field!, layout.ornament.box)).toBe(true);
        expect(svg).toContain(frameClipPath(layout.ornament.box.width, layout.ornament.box.height, layout.ornament.band));
        for (const band of bandRects(layout.ornament.box, layout.ornament.band)) {
          expect(intersects(band, layout.plate)).toBe(false);
          for (const { what, rect } of marks) expect(intersects(band, rect), `ornament band touches ${what}`).toBe(false);
        }
      } else {
        expect(svg).not.toContain("ff-orn-");
      }

      // A real decoder reads the live code.
      expect(await decodeSvgQr(svg)).toBe(`${ORIGIN}/e/${TOKEN}`);
    }

    // A preview in the look still encodes nothing.
    const preview = await renderEventSignage(format, {
      eventName: NAMES[0],
      eventDate: null,
      hashtag: null,
      accent: deriveAccentRoles("violet"),
      themeImage: null,
      qr: PREVIEW_QR,
      joinAddress: "fiveframes.app/join",
      tableNumber: 7,
      look,
    });
    expect(await decodedDestination(preview.svg)).toBeNull();
  }, 30_000);
});
