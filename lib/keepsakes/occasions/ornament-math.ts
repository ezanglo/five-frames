/**
 * Pure helpers shared by the collections' keepsake ornaments and their sign designs (D34): a
 * seeded generator, rounding and the metallic gradients. No JSX, so `lib/media` can use them.
 */

export const r1 = (n: number) => Math.round(n * 10) / 10;

/** A seeded generator: every render of a style scatters the same confetti and needles. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Metallic gradient stops, for SVG (`metalDefs`) and CSS (`metalCss`). */
export const METAL: Record<"gold" | "rose" | "silver" | "blush" | "deep", readonly string[]> = {
  gold: ["#6E4A12", "#C8962F", "#FCEBB0", "#D9AC4A", "#8A6420", "#E7C46A"],
  rose: ["#7A3A31", "#C27A67", "#FBDCCD", "#D99A85", "#8F4C40", "#E9B4A2"],
  silver: ["#575E6A", "#B4BBC6", "#FFFFFF", "#C9D0D8", "#747C88", "#E4E8ED"],
  blush: ["#A2586A", "#E3A4B2", "#FFE6EC", "#EDB9C5", "#B56A7C", "#F6CED7"],
  deep: ["#5E3E0E", "#A87A22", "#D4AF55", "#9C7222", "#6E4C14", "#B08636"],
};
export type Metal = keyof typeof METAL;

const STOPS = [0, 0.24, 0.43, 0.56, 0.8, 1];

export function metalDefs(id: string, kind: Metal = "gold"): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${METAL[kind].map((c, i) => `<stop offset="${STOPS[i]}" stop-color="${c}"/>`).join("")}</linearGradient>`;
}

export function metalCss(kind: Metal = "gold", angle = 120): string {
  return `linear-gradient(${angle}deg, ${METAL[kind].map((c, i) => `${c} ${Math.round(STOPS[i] * 100)}%`).join(", ")})`;
}
