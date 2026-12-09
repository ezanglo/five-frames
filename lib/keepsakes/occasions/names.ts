/**
 * What the Birthday, Christmas and Corporate collections (D34) read out of an event name. A
 * template only ever gets a part when the name plainly has it, and falls back to the whole name
 * otherwise. Every function is total: no input throws, and an empty or odd name gives null (or the
 * whole name), never a fragment. Parts are cut from the host's own words, never invented.
 */

const MAX_PART = 40;

function clean(name: string): string {
  return typeof name === "string" ? name.normalize("NFC").replace(/\s+/g, " ").trim() : "";
}

/**
 * The age in a birthday name: "Bea turns 30" → "30", "Lola's 80th" → "80". The first stand-alone
 * 1–3 digit number, with an optional ordinal suffix; a year ("2026") is not an age. Null when
 * there is none.
 */
export function ageOf(name: string): string | null {
  const text = clean(name);
  for (const m of text.matchAll(/(?<![\p{L}\p{N}])(\d{1,4})(?:st|nd|rd|th)?(?![\p{L}\p{N}])/giu)) {
    const n = Number(m[1]);
    if (m[1].length <= 3 && n > 0 && n < 130) return String(n);
  }
  return null;
}

/**
 * Who a birthday is for: "Bea turns 30" → "Bea", "Bea's 30th" → "Bea", "Lola Ising’s 80th" →
 * "Lola Ising". Null when the name doesn't say ("Summer Party"), or the part would be too long
 * to set large.
 */
export function honoreeOf(name: string): string | null {
  const text = clean(name);
  const m = /^(.+?)(?:\s+turns\b|[’']s\b)/iu.exec(text);
  const who = m?.[1].trim() ?? "";
  if (!who || who.length > MAX_PART || /^\d+$/.test(who)) return null;
  return who;
}

/** "Santos Family Christmas" → "Santos", "The Reyes Family Noche Buena" → "Reyes"; else null. */
export function familyOf(name: string): string | null {
  const text = clean(name);
  const m = /^(?:the\s+)?(.+?)\s+family\b/iu.exec(text);
  const family = m?.[1].trim() ?? "";
  if (!family || family.length > MAX_PART) return null;
  return family;
}

/**
 * A company event name in parts: "Northwind Annual Gala 2026" → org "Northwind", rest "Annual
 * Gala", year "2026". A one-word name is all `org`; no year gives null. The parts always join
 * back to the host's words (minus the year), so a template can set them on separate lines.
 */
export function corpParts(name: string): { org: string; rest: string; year: string | null } {
  const text = clean(name);
  const year = /(?<!\d)(19|20)\d{2}(?!\d)/u.exec(text)?.[0] ?? null;
  const words = (year ? text.replace(year, " ") : text).replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) return { org: text, rest: "", year };
  return { org: words[0], rest: words.slice(1).join(" "), year };
}

/** The first letter of a name, upper-cased, for a monogram or hero mark ("★" for an empty one). */
export function initialOf(name: string): string {
  const first = Array.from(clean(name)).find((ch) => /[\p{L}\p{N}]/u.test(ch));
  return first ? first.toLocaleUpperCase("en") : "★";
}
