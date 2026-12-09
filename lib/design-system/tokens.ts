/**
 * Reads the design tokens out of `app/globals.css` for the design system page, so the page shows
 * the stylesheet itself rather than a retyped copy. Pure: the caller supplies the CSS text.
 *
 * Only the two token blocks are read: `:root` (palette, semantic tokens, elevation, layout) and
 * `@theme inline` (the Tailwind utilities, radius and type scale). A comment line starts a new
 * group, labelled by the comment's first sentence.
 */

export type TokenKind = "color" | "radius" | "text" | "shadow" | "font" | "size" | "other";

export type Token = {
  name: string;
  value: string;
  kind: TokenKind;
  /** The Tailwind utility stem, for `@theme inline` tokens (`--color-ink` → `ink`). */
  utility: string | null;
};

export type TokenGroup = { block: ":root" | "@theme inline"; label: string; tokens: Token[] };

const BLOCKS = [":root", "@theme inline"] as const;

/** The body of a top-level `selector { … }` block, matching nested braces. */
function blockBody(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start === -1) return "";
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(css.indexOf("{", start) + 1, i);
  }
  return "";
}

export function tokenKind(name: string, value: string): TokenKind {
  if (name.startsWith("--radius")) return "radius";
  if (name.startsWith("--text-")) return "text";
  if (name.startsWith("--shadow") || name === "--focus-ring") return "shadow";
  if (name.startsWith("--font")) return "font";
  if (name.startsWith("--space") || name.startsWith("--layout")) return "size";
  if (/^#[0-9a-f]{3,8}$/i.test(value) || /^--(palette|color|brand)-/.test(name)) return "color";
  if (/^var\(--(palette|color|brand)-/.test(value)) return "color";
  if (/^--(background|foreground|card|popover|primary|secondary|muted|accent|destructive|border|input|ring)/.test(name)) {
    return "color";
  }
  return "other";
}

function utilityFor(block: (typeof BLOCKS)[number], name: string): string | null {
  if (block !== "@theme inline") return null;
  const match = /^--(color|radius|text|shadow|font)-(.+)$/.exec(name);
  if (!match || name.includes("--line-height") || name.includes("--letter-spacing")) return null;
  return match[2];
}

export function parseTokens(css: string): TokenGroup[] {
  const groups: TokenGroup[] = [];
  for (const block of BLOCKS) {
    const body = blockBody(css, block);
    // Collapse multi-line values (the layered shadows) onto one line per declaration.
    const statements = body.replace(/\/\*[\s\S]*?\*\//g, (c) => `\n${c.replace(/\s+/g, " ")}\n`).split(/\n|;/);
    let current: TokenGroup = { block, label: block === ":root" ? "Root" : "Theme", tokens: [] };
    let pending = "";
    const flush = () => {
      const text = pending.trim();
      pending = "";
      const match = /^(--[\w-]+)\s*:\s*([\s\S]+)$/.exec(text);
      if (!match) return;
      const [, name, raw] = match;
      const value = raw.replace(/\s+/g, " ").trim();
      current.tokens.push({ name, value, kind: tokenKind(name, value), utility: utilityFor(block, name) });
    };
    for (const statement of statements) {
      const line = statement.trim();
      if (line.startsWith("/*")) {
        flush();
        if (current.tokens.length) groups.push(current);
        const text = line.replace(/^\/\*\s*|\s*\*\/$/g, "");
        const label = text.split(/(?<=[.:])\s|\s—\s|\s\(/)[0].replace(/[.:]$/, "");
        current = { block, label, tokens: [] };
        continue;
      }
      if (line.startsWith("--")) {
        flush();
        pending = line;
      } else if (pending && line) {
        pending += ` ${line}`;
      }
    }
    flush();
    if (current.tokens.length) groups.push(current);
  }
  return groups;
}

/** Every custom property declared in the two token blocks, for the completeness test. */
export function declaredTokenNames(css: string): string[] {
  return BLOCKS.flatMap((block) => [...blockBody(css, block).matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:/g)].map((m) => m[1]));
}
