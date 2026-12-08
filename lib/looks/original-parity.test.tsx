import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildFullSetKeepsakeInput, buildKeepsakeContext, buildSingleKeepsakeInput } from "@/lib/keepsakes/context";
import { FULL_SET_SAMPLES, SINGLE_SAMPLES } from "@/lib/keepsakes/samples";
import { FULL_SET_STYLES, SINGLE_STYLES } from "@/lib/keepsakes/styles";
import { FullSetKeepsake } from "@/lib/keepsakes/templates/full-set";
import { SingleKeepsake } from "@/lib/keepsakes/templates/single";
import { liveSignageQr, PREVIEW_QR, renderEventSignageSvg } from "@/lib/media/signage";
import { SIGNAGE_FORMATS } from "@/lib/media/signage-formats";
import { deriveAccentRoles } from "@/lib/theme/accents";

/**
 * Criterion 101: an event with no occasion or look, including every event created before looks
 * existed, renders every keepsake style and signage format exactly as it did before looks existed.
 *
 * The golden file holds a hash of every template's markup (both render targets) and every signage
 * SVG, captured from the code before looks were built (commit 49d8ba5). The look pipeline must
 * reproduce them byte for byte for a look-less event. Regenerate only for a deliberate change to
 * the original design: `GOLDEN_WRITE=1 pnpm vitest run lib/looks/original-parity.test.tsx`.
 */

const GOLDEN = path.resolve(import.meta.dirname, "../../test/fixtures/original-look-golden.json");
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

const EVENTS = [
  { name: "Dani’s 40th", event_date: "2026-10-18", hashtag: "DaniTurns40", accent_color: "marigold" },
  { name: "The Reyes–Villanueva Family Homecoming Weekend and Grand Reunion", event_date: null, hashtag: null, accent_color: "violet" },
];
const THEME = { src: "data:image/svg+xml,theme" };

function outputs(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [e, event] of EVENTS.entries()) {
    for (const image of [THEME, null]) {
      const context = buildKeepsakeContext(event, image);
      for (const target of ["export", "preview"] as const) {
        for (const { id } of SINGLE_STYLES) {
          for (const [orientation, photo] of Object.entries(SINGLE_SAMPLES)) {
            for (const message of ["Best. Cake. Ever.", null]) {
              const input = buildSingleKeepsakeInput(context, id, photo, message);
              out[`single/${e}/${image ? "img" : "noimg"}/${target}/${id}/${orientation}/${message ? "msg" : "nomsg"}`] = hash(
                renderToStaticMarkup(<SingleKeepsake input={input} target={target} />),
              );
            }
          }
        }
        for (const { id } of FULL_SET_STYLES) {
          const input = buildFullSetKeepsakeInput(context, id, FULL_SET_SAMPLES);
          out[`fullset/${e}/${image ? "img" : "noimg"}/${target}/${id}`] = hash(
            renderToStaticMarkup(<FullSetKeepsake input={input} target={target} shadows={{ stripPaper: "s", print: "p" }} />),
          );
        }
      }
    }
  }
  return out;
}

async function signage(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const live = liveSignageQr({ activated_at: "2026-10-01T00:00:00Z", event_token: "M762o_Rv0ng2yesJu1VpAA", join_code: "K7QM4X" }, "https://www.fiveframes.app")!;
  for (const [e, event] of EVENTS.entries()) {
    for (const format of SIGNAGE_FORMATS) {
      for (const [mode, qr] of [["live", live], ["preview", PREVIEW_QR]] as const) {
        const svg = await renderEventSignageSvg(format, {
          eventName: event.name,
          eventDate: event.event_date,
          hashtag: event.hashtag,
          accent: deriveAccentRoles(event.accent_color),
          themeImage: null,
          qr,
          joinAddress: "fiveframes.app/join",
          tableNumber: 12,
        });
        out[`signage/${e}/${format}/${mode}`] = hash(svg);
      }
    }
  }
  return out;
}

describe("the original look reproduces the design before looks (criterion 101)", () => {
  it("every keepsake template and signage format is byte-identical for a look-less event", { timeout: 120_000 }, async () => {
    const actual = { ...outputs(), ...(await signage()) };
    if (process.env.GOLDEN_WRITE === "1" || !existsSync(GOLDEN)) {
      writeFileSync(GOLDEN, `${JSON.stringify(actual, null, 1)}\n`);
    }
    const golden = JSON.parse(readFileSync(GOLDEN, "utf-8")) as Record<string, string>;
    expect(Object.keys(actual).sort()).toEqual(Object.keys(golden).sort());
    for (const [key, value] of Object.entries(golden)) expect(actual[key], key).toBe(value);
  });
});
