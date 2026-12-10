import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { AUTH_EMAILS, TEMPLATES_DIR } from "./registry";
import { renderAuthEmail } from "./render";
import { LOGO_FILE, LOGO_HEIGHT } from "./supabase";

const root = path.resolve(import.meta.dirname, "../..");
const read = (file: string) => readFile(path.join(root, file), "utf8");

/** `[table]` → its `key = "value"` pairs, for the few tables this test reads. */
function tomlTable(toml: string, table: string): Record<string, string> {
  const start = toml.indexOf(`\n[${table}]\n`);
  if (start < 0) return {};
  const body = toml.slice(start + table.length + 4).split(/\n\[/)[0];
  return Object.fromEntries([...body.matchAll(/^(\w+) = "?([^"\n]*)"?$/gm)].map((m) => [m[1], m[2]]));
}

const hrefs = (html: string) => [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1].replaceAll("&amp;", "&"));

describe("auth email templates", () => {
  it.each(AUTH_EMAILS)("$file is up to date with its React Email source", async (template) => {
    const committed = await read(path.join(TEMPLATES_DIR, template.file));
    expect(committed, "run `pnpm email:export`").toBe(await renderAuthEmail(template));
  });

  it.each(AUTH_EMAILS)("$configTable uses $file and its subject", async (template) => {
    const config = tomlTable(await read("supabase/config.toml"), template.configTable);
    // The Supabase CLI resolves a template's content_path from the repo root, but a
    // notification's from supabase/ (`supabase start` fails on the wrong one).
    const base = template.configTable.startsWith("auth.email.notification.") ? "./templates" : `./${TEMPLATES_DIR}`;
    expect(config.content_path).toBe(`${base}/${template.file}`);
    expect(config.subject).toBe(template.subject);
  });

  it("keeps every Go template placeholder on one line", async () => {
    for (const { file } of AUTH_EMAILS) {
      const html = await read(path.join(TEMPLATES_DIR, file));
      expect(html).not.toMatch(/\{\{[^}]*\n/);
      for (const placeholder of html.match(/\{\{[^}]*\}\}/g) ?? []) {
        expect(["{{ .SiteURL }}", "{{ .TokenHash }}", "{{ .Email }}"]).toContain(placeholder);
      }
    }
  });

  it("links the confirmation to /auth/confirm with a token hash, never Supabase's own URL", async () => {
    const html = await read(path.join(TEMPLATES_DIR, "confirmation.html"));
    expect(html).not.toContain("ConfirmationURL");
    expect(hrefs(html)).toContain(
      "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard&flow=signup",
    );
  });

  it("links the reset to /auth/confirm as a recovery that lands on /reset-password", async () => {
    const html = await read(path.join(TEMPLATES_DIR, "recovery.html"));
    expect(html).not.toContain("ConfirmationURL");
    expect(hrefs(html)).toContain(
      "{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password",
    );
  });

  it("only links to FiveFrames itself", async () => {
    for (const { file } of AUTH_EMAILS) {
      for (const href of hrefs(await read(path.join(TEMPLATES_DIR, file)))) {
        expect(href.startsWith("{{ .SiteURL }}")).toBe(true);
      }
    }
  });

  it("ships the logo PNG at 2× the size the emails draw it", async () => {
    const meta = await sharp(path.join(root, LOGO_FILE)).metadata();
    expect(meta.format).toBe("png");
    expect(meta.height).toBe(LOGO_HEIGHT * 2);
  });
});
