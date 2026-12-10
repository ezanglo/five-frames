/**
 * Renders the React Email auth templates (`emails/`) to the HTML Supabase sends
 * (`supabase/templates/`), and the email logo to `public/email/`. Run after changing a template:
 *
 *   pnpm email:export
 *
 * `emails/_shared/emails.test.tsx` fails if the committed HTML is out of date. Production gets the
 * exported HTML pasted into the Supabase dashboard (docs/runbooks/auth-emails.md).
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { AUTH_EMAILS, TEMPLATES_DIR } from "../emails/_shared/registry";
import { renderAuthEmail, renderLogoPng } from "../emails/_shared/render";
import { LOGO_FILE } from "../emails/_shared/supabase";

async function main() {
  await mkdir(TEMPLATES_DIR, { recursive: true });
  for (const template of AUTH_EMAILS) {
    const out = path.join(TEMPLATES_DIR, template.file);
    await writeFile(out, await renderAuthEmail(template));
    console.log(`${template.dashboardName} → ${out}  (subject: ${template.subject})`);
  }
  await mkdir(path.dirname(LOGO_FILE), { recursive: true });
  await writeFile(LOGO_FILE, await renderLogoPng());
  console.log(`Logo → ${LOGO_FILE}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
