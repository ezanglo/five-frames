/**
 * Join code text rules (decision D32, product.md §8.1). The database mints and resolves codes
 * (`generate_join_code`, `resolve_join_code`); this module only formats and tidies what people
 * type and see. Keep the alphabet in step with the migration's `join_code_alphabet()`.
 */

/** 2–9 and A–Z without the look-alikes 0/O, 1/I/L. */
export const JOIN_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const JOIN_CODE_LENGTH = 6;

/** What a Draft preview shows in the code's place: visibly not a code, and works nowhere. */
export const JOIN_CODE_PLACEHOLDER = "•••-•••";

/** The join page's path. */
export const JOIN_PAGE_PATH = "/join";

/** The join page as printed and shown: `fiveframes.app/join` for `https://www.fiveframes.app`. */
export function joinPageAddress(origin: string): string {
  const host = origin.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
  return `${host}${JOIN_PAGE_PATH}`;
}

const STORED_PATTERN = new RegExp(`^[${JOIN_CODE_ALPHABET}]{${JOIN_CODE_LENGTH}}$`);

/** Case, spaces and dashes don't matter when typing it. */
export function normalizeJoinCode(input: string): string {
  return input.toUpperCase().replace(/[\s\-–—_.]/g, "");
}

export function isWellFormedJoinCode(code: string): boolean {
  return STORED_PATTERN.test(code);
}

/** Always shown grouped, `K7Q-M4X`. */
export function formatJoinCode(code: string): string {
  const clean = normalizeJoinCode(code);
  return clean.length > 3 ? `${clean.slice(0, 3)}-${clean.slice(3)}` : clean;
}

/**
 * As-you-type formatting for the join input: drop anything that can't be part of a code, cap
 * the length, and group. Characters outside the alphabet (0, O, 1, I, L) are kept as typed so the
 * guest sees what they entered; the server answers the same calm message for any wrong code.
 */
export function formatJoinCodeInput(input: string): string {
  const clean = input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, JOIN_CODE_LENGTH);
  return formatJoinCode(clean);
}
