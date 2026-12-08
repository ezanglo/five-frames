import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import opentype from "opentype.js";
import { describe, expect, it } from "vitest";
import { FULL_SET_CANVAS, FULL_SET_SLOTS } from "@/lib/keepsakes/geometry";
import { PLANS } from "@/lib/plans/registry";
import { ACCENTS, deriveAccentRoles } from "@/lib/theme/accents";
import { contrastRatio, WCAG_AA_TEXT } from "@/lib/theme/contrast";
import { LOOK_FONTS } from "./fonts";
import { OCCASION_KEYS } from "./occasions";
import { KEEPSAKE_BAND, keepsakeOrnament, keepsakeTexture, ornamentElements, PLACEHOLDER_ORNAMENTS } from "./ornaments";
import {
  DEFAULT_LOOK_IDS,
  defaultLookFor,
  effectiveLook,
  isLookAllowed,
  LOOK_DEFINITIONS,
  looksForPlan,
  OCCASION_LOOKS,
  ORIGINAL_LOOK_ID,
} from "./registry";
import { ORNAMENT_IDS, parseLookDefinition } from "./schema";

/**
 * The look registry's validation suite (decision D31): every definition file parses from the
 * closed vocabulary, the occasion lists agree with the files, the plan gate holds, every palette
 * clears contrast with every accent, every font covers the names hosts type, and ornaments stay
 * deterministic and inside their band. Rendering every look × style × format is in
 * `looks-render.test.ts` and `looks-signage.test.ts`.
 */

const DIR = path.resolve(import.meta.dirname, "definitions");
const WHITE = "#FFFFFF";

describe("definition files", () => {
  it("every file parses and is named for its id; ids are unique", () => {
    const files = readdirSync(DIR).filter((f) => f.endsWith(".json"));
    expect(files).toHaveLength(LOOK_DEFINITIONS.length);
    for (const file of files) {
      const look = parseLookDefinition(JSON.parse(readFileSync(path.join(DIR, file), "utf8")));
      expect(`${look.id}.json`).toBe(file);
    }
    expect(new Set(LOOK_DEFINITIONS.map((l) => l.id)).size).toBe(LOOK_DEFINITIONS.length);
  });

  it("refuses anything outside the closed vocabulary", () => {
    const base = JSON.parse(readFileSync(path.join(DIR, "classic.json"), "utf8"));
    const bad = [
      { ...base, css: "color: red" },
      { ...base, typography: { ...base.typography, display: "Comic Sans" } },
      { ...base, palette: { ...base.palette, ink: "red" } },
      { ...base, palette: { ...base.palette, ink: "#fff;}" } },
      { ...base, ornaments: { keepsake: "url(x)", signage: "none" } },
      { ...base, surface: { texture: "marble" } },
      { ...base, themeImage: "fullscreen" },
      { ...base, suggestedAccent: "#FF0000" },
      { ...base, occasions: ["prom"] },
      { ...base, defaultFor: ["debut"] },
      { ...base, typography: { ...base.typography, scale: 3 } },
    ];
    for (const raw of bad) expect(() => parseLookDefinition(raw)).toThrow(TypeError);
  });
});

describe("occasions and their looks (product.md §10.1)", () => {
  it("each occasion recommends existing looks, default first, no repeats; phased launch counts", () => {
    for (const occasion of OCCASION_KEYS) {
      const ids = OCCASION_LOOKS[occasion];
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBeLessThanOrEqual(5);
      expect(ids.length).toBeGreaterThanOrEqual(["wedding", "debut", "birthday"].includes(occasion) ? 5 : 3);
      for (const id of ids) expect(LOOK_DEFINITIONS.some((l) => l.id === id)).toBe(true);
    }
  });

  it("each file's occasions and defaultFor match the occasion lists exactly", () => {
    for (const look of LOOK_DEFINITIONS) {
      const recommendedBy = OCCASION_KEYS.filter((o) => OCCASION_LOOKS[o].includes(look.id));
      const defaultOf = OCCASION_KEYS.filter((o) => OCCASION_LOOKS[o][0] === look.id);
      expect([...look.occasions].sort()).toEqual([...recommendedBy].sort());
      expect([...look.defaultFor].sort()).toEqual([...defaultOf].sort());
    }
  });

  it("every look is recommended somewhere, and Other's default is FiveFrames Original", () => {
    for (const look of LOOK_DEFINITIONS) expect(look.occasions.length).toBeGreaterThan(0);
    expect(defaultLookFor("other").id).toBe(ORIGINAL_LOOK_ID);
    expect(defaultLookFor(undefined).id).toBe(ORIGINAL_LOOK_ID);
    expect(defaultLookFor("prom").id).toBe(ORIGINAL_LOOK_ID);
  });
});

describe("effectiveLook: the look an event renders in", () => {
  it("no occasion and no look (every pre-looks event) is Original (criterion 101)", () => {
    expect(effectiveLook({}).id).toBe("original");
    expect(effectiveLook({ occasion: null, look: null, plan: "free" }).id).toBe("original");
  });

  it("follows the occasion's default until a look is picked; a picked look stays (criterion 100)", () => {
    expect(effectiveLook({ occasion: "wedding", look: null, plan: "intimate" }).id).toBe("classic");
    expect(effectiveLook({ occasion: "debut", look: null, plan: "intimate" }).id).toBe("gala");
    expect(effectiveLook({ occasion: "wedding", look: "film", plan: "intimate" }).id).toBe("film");
    expect(effectiveLook({ occasion: "corporate", look: "film", plan: "intimate" }).id).toBe("film");
  });

  it("an unknown stored look falls back to the occasion's default", () => {
    expect(effectiveLook({ occasion: "birthday", look: "neon", plan: "celebration" }).id).toBe("confetti");
  });

  it("Free renders only default looks: another look falls back to the occasion's default (criterion 104)", () => {
    expect(effectiveLook({ occasion: "wedding", look: "romance", plan: "free" }).id).toBe("classic");
    // Any occasion's default is a Free look (product.md §15.3.1).
    expect(effectiveLook({ occasion: "wedding", look: "confetti", plan: "free" }).id).toBe("confetti");
    // A draft with no plan yet previews the paid set.
    expect(effectiveLook({ occasion: "wedding", look: "romance", plan: null }).id).toBe("romance");
  });

  it("Free offers exactly the occasion defaults; paid plans offer every look", () => {
    expect(looksForPlan(PLANS.free.features).map((l) => l.id).sort()).toEqual([...DEFAULT_LOOK_IDS].sort());
    expect(looksForPlan(PLANS.intimate.features)).toHaveLength(LOOK_DEFINITIONS.length);
    expect(looksForPlan(PLANS.celebration.features)).toHaveLength(LOOK_DEFINITIONS.length);
    expect(isLookAllowed("romance", PLANS.free.features)).toBe(false);
    expect(isLookAllowed("original", PLANS.free.features)).toBe(true);
  });
});

describe("contrast: every look's neutrals with every accent (D31)", () => {
  it.each(LOOK_DEFINITIONS.map((l) => [l.id, l] as const))("%s", (_, look) => {
    const p = look.palette;
    expect(contrastRatio(p.ink, p.paper)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(p.ink, WHITE)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(p.muted, p.paper)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    expect(contrastRatio(p.muted, WHITE)).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    expect(contrastRatio(WHITE, p.night)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(WHITE, p.deep)).toBeGreaterThanOrEqual(7);
    for (const { key, roles } of ACCENTS) {
      expect(contrastRatio(roles.ink, p.paper), `${key} ink on paper`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
      expect(contrastRatio(roles.onDark, p.night), `${key} onDark on night`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
      expect(contrastRatio(roles.onDark, p.deep), `${key} onDark on deep`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
      expect(contrastRatio(p.ink, roles.tint), `ink on ${key} tint`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
      expect(contrastRatio(p.muted, roles.tint), `muted on ${key} tint`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
    }
  });
});

describe("fonts", () => {
  const SAMPLE = "Ana & Marco’s Debut — Niño, Señora, José, Peña! #2026 @Café 0123456789";
  it.each(Object.entries(LOOK_FONTS))("%s is bundled and covers the names hosts type", (_, font) => {
    const bytes = readFileSync(path.resolve(import.meta.dirname, "../media/fonts", font.file));
    const parsed = opentype.parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
    const missing = Array.from(SAMPLE).filter((ch) => !/\s/.test(ch) && parsed.charToGlyph(ch).index === 0);
    expect(missing).toEqual([]);
    // Every bundled face carries its OFL licence beside it (docs/asset-credits.md).
    const licences = readdirSync(path.resolve(import.meta.dirname, "../media/fonts")).filter((f) => f.startsWith("OFL"));
    expect(licences.length).toBeGreaterThanOrEqual(7);
  });
});

describe("ornaments and textures", () => {
  const accent = deriveAccentRoles("violet");

  it("are deterministic: the same look renders the same bytes", () => {
    for (const look of LOOK_DEFINITIONS) {
      expect(keepsakeOrnament(look, accent, FULL_SET_CANVAS, "paper", "grid")).toBe(
        keepsakeOrnament(look, accent, FULL_SET_CANVAS, "paper", "grid"),
      );
      expect(keepsakeTexture(look, FULL_SET_CANVAS)).toBe(keepsakeTexture(look, FULL_SET_CANVAS));
    }
  });

  it("every ornament is clipped to its edge band, and uses only registry colors", () => {
    const look = LOOK_DEFINITIONS.find((l) => l.id === "confetti")!;
    for (const id of ORNAMENT_IDS) {
      const markup = ornamentElements(id, { x: 0, y: 0, width: 1200, height: 780 }, 40, look, accent, "night", "poster");
      if (id === "none") {
        expect(markup).toBe("");
        continue;
      }
      expect(markup).toContain(`clip-path="url(#ff-orn-${id})"`);
      expect(markup).toContain('M0 0H1200V780H0Z M40 40V740H1160V40Z');
      const colors = new Set(markup.match(/#[0-9A-F]{6}/g));
      const allowed = new Set([...Object.values(look.palette), ...Object.values(accent), WHITE]);
      for (const color of colors) expect(allowed.has(color), `${id} uses ${color}`).toBe(true);
    }
  });

  it("the keepsake band never reaches a Full Set photo slot", () => {
    for (const slots of Object.values(FULL_SET_SLOTS)) {
      for (const slot of slots) {
        expect(slot.x).toBeGreaterThan(KEEPSAKE_BAND);
        expect(slot.y).toBeGreaterThan(KEEPSAKE_BAND);
        expect(FULL_SET_CANVAS.width - (slot.x + slot.width)).toBeGreaterThan(KEEPSAKE_BAND);
        expect(FULL_SET_CANVAS.height - (slot.y + slot.height)).toBeGreaterThan(KEEPSAKE_BAND);
      }
    }
  });

  it("placeholder ornaments are the two awaiting commissioned art", () => {
    expect([...PLACEHOLDER_ORNAMENTS].sort()).toEqual(["botanical-corners", "calado-border"]);
  });
});
