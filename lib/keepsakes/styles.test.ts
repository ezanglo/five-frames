import { describe, expect, it } from "vitest";
import {
  FULL_SET_STYLES,
  PRESELECTED_FULL_SET_STYLE,
  PRESELECTED_SINGLE_STYLE,
  SINGLE_STYLES,
  isFullSetStyleId,
  isSingleStyleId,
  preselectedStyle,
  stylesForFamily,
} from "./styles";

describe("keepsake style registry", () => {
  it("has exactly five styles in each family, in the accepted order", () => {
    expect(SINGLE_STYLES.map((s) => s.id)).toEqual(["print", "booth", "poster", "journal", "album"]);
    expect(FULL_SET_STYLES.map((s) => s.id)).toEqual(["signature", "strip", "grid", "spotlight", "prints"]);
    expect(stylesForFamily("single")).toHaveLength(5);
    expect(stylesForFamily("fullSet")).toHaveLength(5);
  });

  it("uses ids unique across both families, each tagged with its own family", () => {
    const ids = [...SINGLE_STYLES, ...FULL_SET_STYLES].map((s) => s.id);
    expect(new Set(ids).size).toBe(10);
    expect(SINGLE_STYLES.every((s) => s.family === "single")).toBe(true);
    expect(FULL_SET_STYLES.every((s) => s.family === "fullSet")).toBe(true);
  });

  it("preselects Print and Signature, one per family", () => {
    expect(PRESELECTED_SINGLE_STYLE).toBe("print");
    expect(PRESELECTED_FULL_SET_STYLE).toBe("signature");
    expect(preselectedStyle("single")).toBe("print");
    expect(preselectedStyle("fullSet")).toBe("signature");
  });

  it("refuses a style id from the other family, or an unknown one (route validation)", () => {
    for (const s of SINGLE_STYLES) {
      expect(isSingleStyleId(s.id)).toBe(true);
      expect(isFullSetStyleId(s.id)).toBe(false);
    }
    for (const s of FULL_SET_STYLES) {
      expect(isFullSetStyleId(s.id)).toBe(true);
      expect(isSingleStyleId(s.id)).toBe(false);
    }
    for (const bad of ["", "Print", "share", "../print", "print ", null, 3]) {
      expect(isSingleStyleId(bad)).toBe(false);
      expect(isFullSetStyleId(bad)).toBe(false);
    }
  });

  it("never names a style a frame", () => {
    for (const style of [...SINGLE_STYLES, ...FULL_SET_STYLES]) {
      expect(`${style.label} ${style.line}`).not.toMatch(/\bframes?\b/i);
    }
  });
});

// ------------------------------------------------------------------------- D33: occasion designs

import { readFileSync } from "node:fs";
import path from "node:path";
import { OCCASION_KEYS } from "@/lib/looks/occasions";
import { LOOK_DEFINITIONS, PLANNED_LOOKS } from "@/lib/looks/registry";
import { ALL_FULL_SET_STYLES, ALL_SINGLE_STYLES, OCCASION_STYLES, isStyleAllowed, stylesForPlan, type KeepsakeStyleId, type KeepsakeStyleMeta } from "./styles";

const LOOK_NAMES = new Set(
  [...LOOK_DEFINITIONS.map((l) => l.label), ...Object.values(PLANNED_LOOKS).flat()].map((n) => n.toLowerCase()),
);

/** The occasions whose styles are three collections plus Print and Signature (D34). */
const COLLECTION_OCCASIONS: readonly string[] = ["wedding", "birthday", "christmas", "corporate"];

describe("occasion keepsake styles (D33)", () => {
  it("every occasion has five per family (Wedding: its collections), Print and Signature first", () => {
    for (const occasion of OCCASION_KEYS) {
      const { single, fullSet } = OCCASION_STYLES[occasion];
      const collections = COLLECTION_OCCASIONS.includes(occasion);
      expect(single, occasion).toHaveLength(collections ? 13 : 5);
      expect(fullSet, occasion).toHaveLength(collections ? 7 : 5);
      expect(single[0].id).toBe("print");
      expect(fullSet[0].id).toBe("signature");
      expect(single.every((s) => s.family === "single")).toBe(true);
      expect(fullSet.every((s) => s.family === "fullSet")).toBe(true);
    }
  });

  it("Other keeps the original ten, and the original ids stay Other's", () => {
    expect(OCCASION_STYLES.other.single).toBe(SINGLE_STYLES);
    expect(OCCASION_STYLES.other.fullSet).toBe(FULL_SET_STYLES);
    for (const occasion of OCCASION_KEYS.filter((o) => o !== "other")) {
      for (const s of [...OCCASION_STYLES[occasion].single.slice(1), ...OCCASION_STYLES[occasion].fullSet.slice(1)]) {
        expect(s.id.startsWith(`${occasion}.`), s.id).toBe(true);
      }
    }
  });

  it("ids are unique across every occasion and family (Print and Signature listed once)", () => {
    const ids = [...ALL_SINGLE_STYLES, ...ALL_FULL_SET_STYLES].map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    // Other's ten, four per family for the D33 occasions, and 12 + 6 for each collection occasion.
    expect(ids).toHaveLength(10 + 8 * (OCCASION_KEYS.length - 1 - COLLECTION_OCCASIONS.length) + 18 * COLLECTION_OCCASIONS.length);
  });

  it("names are objects: never a look's name, never a frame, and distinct within an occasion", () => {
    for (const occasion of OCCASION_KEYS) {
      const { single, fullSet } = OCCASION_STYLES[occasion];
      const labels = [...single, ...fullSet].map((s) => s.label);
      expect(new Set(labels).size, occasion).toBe(labels.length);
      for (const s of [...single, ...fullSet]) {
        expect(LOOK_NAMES.has(s.label.toLowerCase()), `${s.label} is a look name`).toBe(false);
        expect(`${s.label} ${s.line}`).not.toMatch(/\bframes?\b/i);
      }
    }
  });

  it("copy never ties the styles to the five photos or merges the families", () => {
    for (const s of [...ALL_SINGLE_STYLES, ...ALL_FULL_SET_STYLES]) {
      expect(s.line).not.toMatch(/\b(ten|10)\b|styles?/i);
    }
  });

  it("a Free event gets only Print and Signature in every occasion; paid gets the occasion's five", () => {
    const free = { printSignage: false, allKeepsakeStyles: false, tableNumberCards: false, allLooks: false };
    const paid = { printSignage: true, allKeepsakeStyles: true, tableNumberCards: true, allLooks: true };
    for (const occasion of OCCASION_KEYS) {
      expect(stylesForPlan("single", free, occasion).map((s) => s.id)).toEqual(["print"]);
      expect(stylesForPlan("fullSet", free, occasion).map((s) => s.id)).toEqual(["signature"]);
      expect(stylesForPlan("single", paid, occasion)).toEqual(OCCASION_STYLES[occasion].single);
      expect(stylesForPlan("fullSet", paid, occasion)).toEqual(OCCASION_STYLES[occasion].fullSet);
    }
  });

  it("refuses a style from another occasion, even on a paid plan (route gate)", () => {
    const paid = { printSignage: true, allKeepsakeStyles: true, tableNumberCards: true, allLooks: true };
    for (const occasion of OCCASION_KEYS) {
      const own = new Set([...OCCASION_STYLES[occasion].single, ...OCCASION_STYLES[occasion].fullSet].map((s) => s.id));
      for (const s of [...ALL_SINGLE_STYLES, ...ALL_FULL_SET_STYLES]) {
        expect(isStyleAllowed(s.id, paid, occasion), `${s.id} for ${occasion}`).toBe(own.has(s.id));
      }
    }
    expect(isStyleAllowed("wedding.card", paid, "debut")).toBe(false);
    expect(isStyleAllowed("booth", paid, "wedding")).toBe(false);
  });

  it("the guest picker lists the event occasion's styles (via the context's occasion)", () => {
    const picker = readFileSync(path.resolve(import.meta.dirname, "../../components/ff/keepsakes/keepsake-picker.tsx"), "utf8");
    expect(picker).toContain("stylesForPlan(family, features, context.theme.occasion)");
  });
});

describe("Wedding collections (D34)", () => {
  const paid = { printSignage: true, allKeepsakeStyles: true, tableNumberCards: true, allLooks: true };
  it("groups every Wedding style but the anchors into one of three collections", () => {
    const single: readonly KeepsakeStyleMeta[] = OCCASION_STYLES.wedding.single;
    const fullSet: readonly KeepsakeStyleMeta[] = OCCASION_STYLES.wedding.fullSet;
    expect(single[0].collection).toBeUndefined();
    expect(fullSet[0].collection).toBeUndefined();
    const keys = new Set([...single.slice(1), ...fullSet.slice(1)].map((s) => s.collection?.key));
    expect([...keys].sort()).toEqual(["botanical", "editorial", "invitation"]);
    for (const key of keys) {
      expect(single.filter((s) => s.collection?.key === key), key).toHaveLength(4);
      expect(fullSet.filter((s) => s.collection?.key === key), key).toHaveLength(2);
    }
  });

  it("refuses the retired D33 Wedding ids", () => {
    for (const id of ["wedding.arch", "wedding.placecard", "wedding.invitation", "wedding.vellum", "wedding.album", "wedding.gallery", "wedding.ribbon", "wedding.archrow"]) {
      expect(isStyleAllowed(id as KeepsakeStyleId, paid, "wedding"), id).toBe(false);
    }
  });

  it("refuses the retired D33 Birthday and Corporate ids", () => {
    const retired = {
      birthday: ["birthday.instant", "birthday.banner", "birthday.sticker", "birthday.gifttag", "birthday.photostrip", "birthday.stickersheet", "birthday.balloons", "birthday.partyboard"],
      corporate: ["corporate.badge", "corporate.press", "corporate.slide", "corporate.report", "corporate.teamwall", "corporate.deck", "corporate.agenda", "corporate.reportspread"],
    } as const;
    for (const [occasion, ids] of Object.entries(retired) as [keyof typeof retired, readonly string[]][]) {
      for (const id of ids) expect(isStyleAllowed(id as KeepsakeStyleId, paid, occasion), id).toBe(false);
    }
  });
});
