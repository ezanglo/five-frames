import { render } from "react-email";
import sharp from "sharp";
import { LOGO_TONES, lockupSvg, lockupWidth } from "../../lib/brand/logo";
import { LOGO_HEIGHT } from "./supabase";
import type { AuthEmailTemplate } from "./registry";

/** The HTML written to `supabase/templates/` for one template. */
export async function renderAuthEmail({ Component }: AuthEmailTemplate): Promise<string> {
  // Not pretty-printed: the formatter can break a `{{ .Placeholder }}` across lines.
  const html = await render(<Component />);
  return `${html.trimEnd()}\n`;
}

/** The email logo: the light-surface lockup as a 2× PNG (Gmail and Outlook don't show SVG). */
export async function renderLogoPng(): Promise<Buffer> {
  const height = LOGO_HEIGHT * 2;
  const width = Math.round(lockupWidth(height));
  // Rasterise at the target size (not a small default render scaled up), so edges stay crisp.
  const svg = lockupSvg(LOGO_TONES.onLight).replace("<svg ", `<svg width="${width}" height="${height}" `);
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}
