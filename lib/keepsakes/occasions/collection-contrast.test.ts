import { describe, expect, it } from "vitest";
import { contrastRatio, WCAG_AA_TEXT } from "@/lib/theme/contrast";
import { BALLOON_GROUNDS } from "./birthday-balloon";
import { MILESTONE_GROUNDS } from "./birthday-milestone";
import { PATISSERIE_GROUNDS } from "./birthday-patisserie";
import { EVERGREEN_GROUNDS } from "./christmas-evergreen";
import { NOCHEBUENA_GROUNDS } from "./christmas-nochebuena";
import { PAROL_GROUNDS } from "./christmas-parol";
import { CONFERENCE_GROUNDS } from "./corporate-conference";
import { GALA_GROUNDS } from "./corporate-gala";
import { REPORT_GROUNDS } from "./corporate-report";

/**
 * D34/D35's contrast safeguard for the collections: a collection owns its palette, so the accent
 * tests (occasion-contrast) can't reach it. Every text colour a collection sets on each of its
 * grounds is listed beside it in the collection's file and held here at WCAG AA.
 */
const COLLECTIONS = {
  patisserie: PATISSERIE_GROUNDS,
  balloon: BALLOON_GROUNDS,
  milestone: MILESTONE_GROUNDS,
  parol: PAROL_GROUNDS,
  evergreen: EVERGREEN_GROUNDS,
  nochebuena: NOCHEBUENA_GROUNDS,
  gala: GALA_GROUNDS,
  conference: CONFERENCE_GROUNDS,
  report: REPORT_GROUNDS,
} as const;

describe("collection palettes", () => {
  for (const [name, grounds] of Object.entries(COLLECTIONS)) {
    it(`${name}: every text colour reads on its ground at AA`, () => {
      for (const g of grounds) {
        for (const c of g.text) expect(contrastRatio(c, g.bg), `${name} ${c} on ${g.bg}`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
      }
    });
  }
});
