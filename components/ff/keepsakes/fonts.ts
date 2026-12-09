import localFont from "next/font/local";

/**
 * The keepsake previews' fonts: the exact TTFs the server export hands Satori
 * (lib/media/fonts/), so a DOM preview wraps and measures text the way the exported JPEG does.
 * Exposed as the CSS variables the templates' `preview` target reads (lib/keepsakes/templates/
 * target.ts). Loaded lazily with the picker/Look chunks that use them.
 */
const heading = localFont({
  src: "../../../lib/media/fonts/fraunces-600.ttf",
  weight: "600",
  variable: "--ff-keepsake-heading",
  display: "block",
  preload: false,
});

const body = localFont({
  src: [
    { path: "../../../lib/media/fonts/plus-jakarta-sans-500.ttf", weight: "500" },
    { path: "../../../lib/media/fonts/plus-jakarta-sans-600.ttf", weight: "600" },
    { path: "../../../lib/media/fonts/plus-jakarta-sans-700.ttf", weight: "700" },
    { path: "../../../lib/media/fonts/plus-jakarta-sans-800.ttf", weight: "800" },
  ],
  variable: "--ff-keepsake-body",
  display: "block",
  preload: false,
});

/*
 * The looks' display faces (lib/looks/fonts.ts, D31). `next/font/local` needs literal options, so
 * each is declared here; the variable names must match `LOOK_FONTS[key].cssVariable`, which
 * `fonts.test.ts` checks. With `preload: false` a face downloads only when a preview uses it.
 */
const cormorant = localFont({ src: "../../../lib/media/fonts/cormorant-garamond-600.ttf", weight: "600", variable: "--ff-look-cormorant", display: "block", preload: false });
const playfair = localFont({ src: "../../../lib/media/fonts/playfair-display-700.ttf", weight: "700", variable: "--ff-look-playfair", display: "block", preload: false });
const greatVibes = localFont({ src: "../../../lib/media/fonts/great-vibes-400.ttf", weight: "400", variable: "--ff-look-great-vibes", display: "block", preload: false });
const dmSerif = localFont({ src: "../../../lib/media/fonts/dm-serif-display-400.ttf", weight: "400", variable: "--ff-look-dm-serif", display: "block", preload: false });
const fredoka = localFont({ src: "../../../lib/media/fonts/fredoka-600.ttf", weight: "600", variable: "--ff-look-fredoka", display: "block", preload: false });
const spaceGrotesk = localFont({ src: "../../../lib/media/fonts/space-grotesk-700.ttf", weight: "700", variable: "--ff-look-space-grotesk", display: "block", preload: false });
const spaceMono = localFont({ src: "../../../lib/media/fonts/space-mono-700.ttf", weight: "700", variable: "--ff-look-space-mono", display: "block", preload: false });
const pinyon = localFont({ src: "../../../lib/media/fonts/pinyon-script-400.ttf", weight: "400", variable: "--ff-look-pinyon", display: "block", preload: false });
const playfairItalic = localFont({ src: "../../../lib/media/fonts/playfair-display-italic-400.ttf", weight: "400", variable: "--ff-look-playfair-italic", display: "block", preload: false });

const f_cinzel400 = localFont({ src: "../../../lib/media/fonts/cinzel-400.ttf", weight: "400", variable: "--ff-look-cinzel", display: "block", preload: false });
const f_cinzelDeco700 = localFont({ src: "../../../lib/media/fonts/cinzel-decorative-700.ttf", weight: "700", variable: "--ff-look-cinzel-deco", display: "block", preload: false });
const f_abril400 = localFont({ src: "../../../lib/media/fonts/abril-fatface-400.ttf", weight: "400", variable: "--ff-look-abril", display: "block", preload: false });
const f_instrument400 = localFont({ src: "../../../lib/media/fonts/instrument-serif-400.ttf", weight: "400", variable: "--ff-look-instrument", display: "block", preload: false });
const f_instrumentItalic400 = localFont({ src: "../../../lib/media/fonts/instrument-serif-italic-400.ttf", weight: "400", variable: "--ff-look-instrument-italic", display: "block", preload: false });
const f_sacramento400 = localFont({ src: "../../../lib/media/fonts/sacramento-400.ttf", weight: "400", variable: "--ff-look-sacramento", display: "block", preload: false });
const f_archivoBlack400 = localFont({ src: "../../../lib/media/fonts/archivo-black-400.ttf", weight: "400", variable: "--ff-look-archivo-black", display: "block", preload: false });

export const keepsakeFontVariables = [heading, body, cormorant, playfair, greatVibes, dmSerif, fredoka, spaceGrotesk, spaceMono, pinyon, playfairItalic, f_cinzel400, f_cinzelDeco700, f_abril400, f_instrument400, f_instrumentItalic400, f_sacramento400, f_archivoBlack400]
  .map((font) => font.variable)
  .join(" ");
