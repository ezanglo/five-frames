import { describe, expect, it } from "vitest";
import { LOOK_DEFINITIONS } from "@/lib/looks/registry";
import { ACCENTS } from "@/lib/theme/accents";
import { contrastRatio, WCAG_AA_TEXT } from "@/lib/theme/contrast";
import { grounds, IMAGE_SCRIM, type Ground } from "./kit";

/**
 * D33's contrast safeguard: the occasion templates take every text colour from a `Ground` (kit.tsx),
 * never their own. This holds every ground's text, secondary and accent colours against its
 * background in every look with every accent — including a dark ground laid over a white theme
 * image under the scrim (the worst case) — at WCAG AA.
 */

function hex(rgb: readonly number[]): string {
  return `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function parse(color: string): { rgb: number[]; alpha: number } {
  if (color.startsWith("rgba")) {
    const [r, g, b, a] = color.slice(5, -1).split(",").map(Number);
    return { rgb: [r, g, b], alpha: a };
  }
  const h = color.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const alpha = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  return { rgb, alpha };
}

/** `color` composited over the opaque `under`. */
function over(color: string, under: string): string {
  const top = parse(color);
  const bottom = parse(under).rgb;
  return hex(top.rgb.map((v, i) => v * top.alpha + bottom[i] * (1 - top.alpha)));
}

function check(ground: Ground, bg: string, label: string) {
  for (const [role, color] of [["text", ground.text], ["soft", ground.soft], ["accent", ground.accent]] as const) {
    const ratio = contrastRatio(over(color, bg), bg);
    expect(ratio, `${label} ${role} ${color} on ${bg}`).toBeGreaterThanOrEqual(WCAG_AA_TEXT);
  }
}

describe("occasion template grounds pass AA in every look with every accent", () => {
  for (const look of LOOK_DEFINITIONS) {
    it(look.id, () => {
      for (const accent of ACCENTS) {
        const g = grounds(look, accent.roles);
        for (const [key, ground] of Object.entries(g)) check(ground, ground.bg, `${look.id}/${accent.key}/${key}`);
        // Night and deep over a white theme image, under the scrim.
        for (const key of ["night", "deep"] as const) {
          const scrimmed = over(`${g[key].bg}${Math.round(IMAGE_SCRIM * 255).toString(16).toUpperCase()}`, "#FFFFFF");
          check(g[key], scrimmed, `${look.id}/${accent.key}/${key}+image`);
        }
      }
    });
  }
});
