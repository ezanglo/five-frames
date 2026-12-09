import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { accentForLook, DESIGN_SAMPLE_EVENT, DESIGN_THEME_IMAGE_FILE } from "@/lib/design-system/catalog";
import { designSystemEnabled } from "@/lib/design-system/enabled";
import { isLookId, lookById } from "@/lib/looks/registry";
import { occasionOf } from "@/lib/looks/occasions";
import { resolveSignDesign } from "@/lib/media/signage-occasions";
import { joinPageAddress, PREVIEW_QR, renderEventSignage } from "@/lib/media/signage";
import { isSignageFormat, TABLE_NUMBER_PREVIEW } from "@/lib/media/signage-formats";
import type { SignageLayout } from "@/lib/media/signage-layout";
import { deriveAccentRoles, isAccentKey } from "@/lib/theme/accents";

/**
 * The design system page's signage (design-direction.md → "Design system page"): the production
 * renderer with sample content and the URL-less `preview` QR. No event, no DAL, no token. Served
 * only where the page is (`designSystemEnabled`); a 404 everywhere else.
 *
 * `guides=1` draws the geometry the signage tests check: the plate and code box (the gap between
 * them is the quiet zone), the safe area and the ornament band.
 */

// The same pattern as the font loaders: a fixed directory, so the file tracer doesn't pull in the
// whole project. next.config.ts ships this one image with the route.
const SAMPLE_DIR = path.join(process.cwd(), "public/marketing/photos");
const SAMPLE_FILE = path.basename(DESIGN_THEME_IMAGE_FILE);

function guidesSvg(layout: SignageLayout): string {
  const rect = (r: { x: number; y: number; width: number; height: number }, color: string, dash = "") =>
    `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" fill="none" stroke="${color}" stroke-width="3"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
  const parts = [
    rect(layout.safe, "#1E9E5A", "12 8"),
    rect(layout.plate, "#C62D48"),
    rect(layout.code.rect, "#2563D4", "6 6"),
  ];
  if (layout.ornament) {
    const { box, band } = layout.ornament;
    parts.push(rect(box, "#B7700A", "4 6"));
    parts.push(rect({ x: box.x + band, y: box.y + band, width: box.width - band * 2, height: box.height - band * 2 }, "#B7700A", "4 6"));
  }
  return `<g data-guides="true">${parts.join("")}</g>`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ look: string; format: string }> },
) {
  const { look: lookId, format } = await params;
  if (!designSystemEnabled() || !isLookId(lookId) || !isSignageFormat(format)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const search = request.nextUrl.searchParams;
  const look = lookById(lookId);
  const accent = search.get("accent");
  const themeImage =
    search.get("image") === "0" ? null : await readFile(path.join(SAMPLE_DIR, SAMPLE_FILE));

  const { svg, layout } = await renderEventSignage(
    format,
    {
      eventName: DESIGN_SAMPLE_EVENT.name,
      eventDate: DESIGN_SAMPLE_EVENT.eventDate,
      hashtag: DESIGN_SAMPLE_EVENT.hashtag,
      accent: deriveAccentRoles(accentForLook(look, isAccentKey(accent) ? accent : null)),
      themeImage,
      qr: PREVIEW_QR,
      joinAddress: joinPageAddress(request.nextUrl.origin),
      tableNumber: TABLE_NUMBER_PREVIEW,
      look,
      occasion: occasionOf(search.get("occasion")),
      // The host's pick among the occasion's designs (D34); anything else draws its default.
      signDesign: resolveSignDesign(occasionOf(search.get("occasion")), search.get("design"), { allLooks: true }),
    },
    { imageMaxEdge: 1200 },
  );
  const body = search.get("guides") === "1" ? svg.replace(/<\/svg>\s*$/, `${guidesSvg(layout)}</svg>`) : svg;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Disposition": "inline",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
