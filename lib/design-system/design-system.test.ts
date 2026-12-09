import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_FULL_SET_STYLES, ALL_SINGLE_STYLES, OCCASION_STYLES } from "@/lib/keepsakes/styles";
import { OCCASIONS } from "@/lib/looks/occasions";
import { LOOK_FONT_KEYS } from "@/lib/looks/fonts";
import { LOOK_DEFINITIONS } from "@/lib/looks/registry";
import { SIGNAGE_FORMATS } from "@/lib/media/signage-formats";
import { ACCENTS } from "@/lib/theme/accents";
import { DESIGN_SAMPLE_PHOTOS, DESIGN_THEME_IMAGE, DESIGN_THEME_IMAGE_FILE, designCatalog, licenceFile, occasionStyleGroups,
  readDesignView, viewHref } from "./catalog";
import { designSystemEnabled } from "./enabled";
import { declaredTokenNames, parseTokens } from "./tokens";

// The design system page (design-direction.md → "Design system page") must never drift from the
// code it shows, and must never be served in production.

describe("designSystemEnabled", () => {
  it("is off in production, whatever NODE_ENV says", () => {
    expect(designSystemEnabled({ VERCEL_ENV: "production", NODE_ENV: "production" })).toBe(false);
    expect(designSystemEnabled({ VERCEL_ENV: "production", NODE_ENV: "development" })).toBe(false);
  });
  it("is on for preview deployments and local dev", () => {
    expect(designSystemEnabled({ VERCEL_ENV: "preview", NODE_ENV: "production" })).toBe(true);
    expect(designSystemEnabled({ NODE_ENV: "development" })).toBe(true);
  });
  it("is off for any other build, including a local production start", () => {
    expect(designSystemEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(designSystemEnabled({ NODE_ENV: "test" })).toBe(false);
    expect(designSystemEnabled({})).toBe(false);
  });
});

describe("tokens", () => {
  const css = readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
  const groups = parseTokens(css);
  const shown = groups.flatMap((g) => g.tokens.map((t) => t.name));

  it("shows every token declared in :root and @theme inline, once per block", () => {
    const declared = declaredTokenNames(css);
    expect(declared.length).toBeGreaterThan(150);
    expect(shown.sort()).toEqual([...declared].sort());
  });

  it("keeps multi-line values whole and labels groups from their comments", () => {
    const all = groups.flatMap((g) => g.tokens);
    const print = all.find((t) => t.name === "--shadow-print")!;
    expect(print.value.split("color-mix").length).toBe(4);
    expect(print.kind).toBe("shadow");
    expect(all.find((t) => t.name === "--palette-violet-600")).toMatchObject({ value: "#6b2bd9", kind: "color" });
    expect(all.find((t) => t.name === "--color-ink-muted")).toMatchObject({ kind: "color", utility: "ink-muted" });
    expect(groups.map((g) => g.label)).toContain("Raw palette");
    expect(groups.map((g) => g.label)).toContain("Radius");
  });
});

describe("catalog", () => {
  const catalog = designCatalog();

  it("enumerates every look, keepsake style, signage format, accent and look font", () => {
    expect(catalog.looks.map((l) => l.id)).toEqual(LOOK_DEFINITIONS.map((l) => l.id));
    expect(catalog.keepsakeStyles.map((s) => s.id)).toEqual([...ALL_SINGLE_STYLES, ...ALL_FULL_SET_STYLES].map((s) => s.id));
    expect(catalog.signageFormats.map((f) => f.id)).toEqual([...SIGNAGE_FORMATS]);
    expect(catalog.accents.map((a) => a.key)).toEqual(ACCENTS.map((a) => a.key));
    expect(catalog.fonts.map((f) => f.key)).toEqual(LOOK_FONT_KEYS);
  });

  it("names a bundled OFL licence file for every font it shows", async () => {
    const { existsSync } = await import("node:fs");
    for (const font of [...catalog.fonts, { licence: licenceFile("Plus Jakarta Sans") }]) {
      expect(existsSync(path.join(process.cwd(), "lib/media/fonts", font.licence)), font.licence).toBe(true);
    }
  });

  it("reads the view from the URL, falling back on anything unknown", () => {
    const view = readDesignView({ look: "garden", accent: "teal", mode: "all", style: "fullSet:strip", format: "poster", image: "0", guides: "1" });
    expect(view).toMatchObject({ accent: "teal", mode: "all", format: "poster", image: false, guides: true });
    expect(view.look.id).toBe("garden");
    expect(view.style).toMatchObject({ family: "fullSet", id: "strip" });

    const fallback = readDesignView({ look: "nope", accent: "#fff", style: "x", format: "../x" });
    expect(fallback.look.id).toBe("original");
    expect(fallback).toMatchObject({ accent: null, mode: "one", format: "table-card", image: true, guides: false });
    expect(readDesignView(Object.fromEntries(new URLSearchParams(viewHref(view, {}, "x").slice(1, -2))))).toMatchObject({
      accent: "teal",
      mode: "all",
      format: "poster",
    });
  });

  it("reaches every occasion's styles and five formats from the URL (D33, D34)", () => {
    expect(catalog.occasions.map((o) => o.key)).toEqual(OCCASIONS.map((o) => o.key));
    for (const { key } of OCCASIONS) {
      const { single, fullSet } = OCCASION_STYLES[key];
      for (const style of [...single, ...fullSet]) {
        const view = readDesignView({ occasion: key, style: `${style.family}:${style.id}` });
        expect(view.occasion).toBe(key);
        expect(view.style).toMatchObject({ family: style.family, id: style.id });
      }
      for (const format of SIGNAGE_FORMATS) expect(readDesignView({ occasion: key, format }).format).toBe(format);
    }
    // A style from another occasion falls back to the occasion's first; an unknown occasion to Other.
    expect(readDesignView({ occasion: "wedding", style: "single:debut.cover" }).style.id).toBe("print");
    expect(readDesignView({ occasion: "nope" }).occasion).toBe("other");
    const wedding = readDesignView({ occasion: "wedding", style: "single:wedding.card" });
    expect(wedding.style.id).toBe("wedding.card");
    expect(viewHref(wedding, { occasion: "debut" }, "x")).toContain("style=single%3Aprint");
  });

  it("groups Wedding by collection and reads its sign design from the URL (D34)", () => {
    expect(occasionStyleGroups("wedding").map((g) => g.label)).toEqual([null, "Invitation suite", "Romantic botanical", "Wedding editorial"]);
    expect(occasionStyleGroups("birthday").map((g) => g.label)).toEqual([null, "Pâtisserie", "Foil balloon party", "Milestone editorial"]);
    expect(occasionStyleGroups("debut")).toHaveLength(1);
    const botanical = readDesignView({ occasion: "wedding", design: "botanical" });
    expect(botanical.signDesign).toBe("botanical");
    expect(viewHref(botanical, {}, "x")).toContain("design=botanical");
    // Another occasion drops it; an unknown or foreign design is the default.
    expect(viewHref(botanical, { occasion: "debut" }, "x")).not.toContain("design=");
    expect(readDesignView({ occasion: "wedding", design: "gothic" }).signDesign).toBeNull();
    expect(readDesignView({ occasion: "birthday", design: "botanical" }).signDesign).toBeNull();
    expect(readDesignView({ occasion: "christmas", design: "parol" }).signDesign).toBe("parol");
  });

  it("uses sample assets that exist and match their stated size", async () => {
    const sharp = (await import("sharp")).default;
    for (const photo of DESIGN_SAMPLE_PHOTOS) {
      const meta = await sharp(path.join(process.cwd(), "public", photo.src)).metadata();
      expect([meta.width, meta.height]).toEqual([photo.width, photo.height]);
    }
    expect(path.join("public", DESIGN_THEME_IMAGE)).toBe(DESIGN_THEME_IMAGE_FILE);
  });
});
