# Design Direction

**Status: implemented 2026-09-29 — awaiting human visual approval** (including the desktop/browser
pass, "Desktop and browser" below). **Event Theme & Keepsakes and its Full Set amendment:
approved by the user 2026-09-30** as the implementation target for Slices 15–17 (see that
section). Slices 15 (theme foundation), 16 (keepsakes, both families) and 17 (themed signage) are built and
verified. **Amendments from pilot feedback, approved by the user 2026-12-08 (not built yet):**
occasions and looks (D31), the join code (D32) and keepsake label fixes, marked *(amended)* or
*(approved 2026-12-08)* where they apply. The contracted FiveFrames
UI/UX designer handoff is the authoritative visual direction for the whole product. It
**supersedes every previous visual exploration** recorded here before (the warm
terracotta/cream guest, host, public-gallery and demo directions, and their Dribbble/Shopify/A24
anchors). Those are retired; do not blend them back in.

Authority for visual work: product behavior comes from `docs/product.md`, accepted decisions and
architecture first; the handoff governs structure, visual system, interaction presentation,
responsive layout and journey composition. Where a handoff screen implies behavior the product
doesn't have, the product wins and the screen is rendered as its closest visual equivalent (see
"Known discrepancies").

## Source artifacts (the anchor)

Contracted designer handoff, in `docs/design-handoff/`:

- `FiveFrames_Design_System_DS01-06.pdf` — DS01 colors · DS02 type/spacing/radius · DS03
  buttons/badges/controls · DS04 inputs/navigation · DS05 photo components/cards · DS06 layout,
  states, accessibility, screen inventory, desktop templates, CSS tokens.
- `Host Flow · Full Journey · Part 1 of 2.png` — sign up, sign in, forgot password, check inbox,
  new password (desktop 1440 + mobile 390).
- `Host Flow · Full Journey · Part 2 of 2.png` — events (first time / populated), Create ·
  Details / Look / Share, Dashboard, Settings, Photos.
- `Guest Flow · Full Journey + 2 States for Event Landing Page.png` — Join (open / not open /
  closed), Your Five, Preview + Message, Completion, Gallery (locked / revealed), Photo view.
- `FiveFrames_Identity_v1.0/` — the logo system (2026-09-30): identity board (PNG + HTML) and
  SVG exports of the symbol, wordmark, lockups, favicons and app icons. See "Brand identity".
- `FiveFrames_Theme_Keepsakes_v1.0/` — the Event Theme & Keepsakes design (2026-09-30): one board
  (HTML + a PNG per section) covering the Look studio, Settings → Look, control states, the five
  keepsake styles, the guest picker, and themed signage with Draft previews. Sections 11–17 are
  the Full Set amendment (five Full Set styles, the Signature construction, crop pressure tests,
  the family switch, completion, and host Look). See "Event Theme & Keepsakes".

Don't duplicate the handoff here — open it. This file records only what an implementer needs.

## Where the system lives in code

| Concern | Home |
|---|---|
| Semantic tokens (DS01/DS06 names 1:1), type scale, radius, elevation, focus, photo-header gradients | `app/globals.css` |
| Fonts: Fraunces 600 (`font-heading`), Plus Jakarta Sans 400–800 (`font-sans`) | `app/layout.tsx` |
| Class merging aware of the custom tokens | `lib/utils.ts` (+ `lib/utils.test.ts`) |
| Primitives: buttons, fields, password, toggle, pills/chips/badges, avatar, wordmark, cards, stat tiles, shot slots, teaser, viewer, preview sheet, countdown, confirm dialog, copy link, guest preview | `components/ff/*` |
| Shells: guest mobile shell, auth split, host nav/mobile header/sheet, event tabs, wizard | `components/ff/guest-shell.tsx`, `components/ff/auth-shell.tsx`, `components/ff/host/*` |
| Lifecycle → status badge (Draft → Upcoming → Open → Closed → Revealed) | `components/ff/event-status.tsx` |
| Event-local date/time formatting (always the event's timezone) | `lib/events/format.ts` |
| Labels for stored enums (reveal timing, visibility, payment method) — never show raw values | `lib/events/labels.ts` |
| 404 and error screens (guest shell, any audience) | `app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`, `components/ff/error-screen.tsx` |
| Brand fonts shared by the root layout and `global-error` | `app/fonts.ts` |
| Logo geometry: symbol, pixel-snapped favicon drawing, outlined wordmark, lockup, tones — one source for UI, images and signage | `lib/brand/logo.ts` |
| Logo components: `BrandMark` (symbol), `BrandLockup`; `Wordmark` = lockup + Host/Operator tag | `components/ff/brand-mark.tsx`, `components/ff/wordmark.tsx` |
| App icons (the symbol: adaptive SVG tab icon, violet-tile `.ico`, full-bleed violet Apple icon) | `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png` |
| Bundled brand TTFs for server-rendered images (keepsakes, Open Graph); the DOM keepsake previews load the same files | `lib/media/fonts/`, `components/ff/keepsakes/fonts.ts` |
| Curated accent registry + roles (`deriveAccentRoles`, `accentCssVars`), hashtag rules, theme-image limits (Slice 15) | `lib/theme/` |
| Look studio: controls, swatches, hashtag field, theme-image control, preview stage; the Signage tab shows the signage renderer's own SVGs (`signage-preview.tsx`) | `components/ff/look/` |
| Keepsakes: registry (`styles.ts`), geometry and slot rects (`geometry.ts`), `coverCrop`, closed inputs (`context.ts`), the ten templates for both render targets (`templates/`), the export pipeline (`render.tsx`); guest picker and DOM preview in `components/ff/keepsakes/` | `lib/keepsakes/`, `components/ff/keepsakes/` |
| Signage: format registry, geometry (every rule below), outlined text, the renderer | `lib/media/signage-formats.ts`, `signage-layout.ts`, `signage-fonts.ts`, `signage.ts` |
| Marketing motion: print primitive, hero prints, reveal, parallax hook, motion prefs, print/ease tokens | `components/ff/marketing/{photo-print,hero-prints,reveal}.tsx`, `hooks/use-print-parallax.ts`, `lib/motion.ts`, `app/globals.css` |
| Design system page (dev and preview only): every token, component, accent, look, keepsake style and signage format, read from the code | `app/(design)/design-system/`, `lib/design-system/` |
| Marketing rail (auth + demo desktop left column) and the homepage keepsake showcase | `components/ff/marketing/{marketing-rail,keepsake-showcase}.tsx` |

Components consume semantic utilities (`bg-brand`, `text-ink-muted`, `bg-surface-subtle`,
`border-line`, `ff-dashed`, `rounded-sheet`, `shadow-glow`, `text-label`…), never raw palette
values. There is no `components/ui` layer any more — every surface, including the Operator
Console, uses `components/ff`.

## Design system page (built 2026-12-09, `awaiting human review`)

A page inside the app that shows every design decision as the code actually renders it. It
reads from the real registries and components and never copies a value, so it can't drift from
what ships. It is a reviewing tool for the user and the designer, not a product surface.

**Where and who.** The route is `/design-system` in its own route group, `app/(design)/`.
- It is served in local dev (`next dev`) and on Vercel preview deployments.
- On production (`VERCEL_ENV=production`) it returns `notFound()`.
- It is `noindex`, left out of `sitemap.ts` and disallowed in `robots.ts`.
- It needs no sign-in: it shows nothing private.

The on/off decision is one function, `designSystemEnabled(env)`, covered by a unit test.

**Data rule (same as the demo, D14).** It never touches the DAL, Postgres, Storage or R2.
- No server action, signed URL, token or persisted row.
- Photos are the generated sample scenes (`lib/keepsakes/samples.ts`).
- Signage uses the URL-less `preview` QR type, as Draft previews do. No real or temporary token
  is ever minted for it.

**Sections**, each linking to its section of this file:

| # | Section | Drawn from |
|---|---|---|
| 1 | Color tokens: every semantic token with its light/dark value and role | `app/globals.css` (read at build time, not retyped) |
| 2 | Type scale, spacing, radius, elevation, focus ring | `app/globals.css`, `app/fonts.ts` |
| 3 | Components: buttons, fields, chips/badges, cards, shot slots, status badges, confirm dialog, copy link, all states including disabled, loading and error | `components/ff/*` |
| 4 | Brand: symbol, wordmark, lockups and tones | `lib/brand/logo.ts`, `components/ff/brand-mark.tsx` |
| 5 | Accent colors: the six roles of each accent, with the contrast ratios the unit test enforces | `lib/theme/accents.ts` |
| 6 | Looks: one card per look (fonts, palette, texture, ornament, suggested accent, occasions, Free default, draft or approved) | `lib/looks/` |
| 7 | Keepsakes: every look × all ten styles (Single and Full Set), as DOM previews from the export components | `lib/keepsakes/templates/`, `KeepsakePreview` |
| 8 | Signage: every look × every format, with the plate, quiet-zone and safe-area overlays switchable | `lib/media/signage.ts`, `signage-layout.ts` |
| 9 | Fonts, with licences | `lib/looks/fonts.ts`, `asset-credits.md` |

**Controls.** Sections 7 and 8 are heavy (17 looks × 10 styles; 17 looks × every format). A look
selector and an accent selector, both held in the URL (`?look=garden&accent=sage`), show one look
at a time. An "All looks" view shows one style or format across every look side by side, which is
the view for approving the looks draft. Signage SVGs load lazily.

**Guards against drift (unit tests).**
- Every look in `LOOK_DEFINITIONS`, every keepsake style, every signage format and every accent
  appears on the page (the sections iterate the registries, and a test checks the counts).
- Every CSS token in `globals.css` appears in section 1.
- `designSystemEnabled` is false for production and true for development and preview.

**As built.**
- Code lives in `app/(design)/design-system/` (the page, one file per section in `_sections/`,
  and the signage route `signage/[look]/[format]`) and `lib/design-system/` (the gate, the token
  parser, the catalogue and their tests).
- The view controls are links, so the page is server-rendered. Only the keepsake grid is a client
  component, because `KeepsakePreview` measures its box.
- `@theme inline` tokens are painted with their declared value rather than `var(--name)`,
  because Tailwind may inline them and not emit the variable.
- The fonts section checks that every face has its bundled `OFL-<Family>.txt`.
- Opening it on a preview deploy needs no sign-in.

**Not in scope.** No editing, no export, no new design decisions. Changing a design still means
changing the registry or component, and the page follows. The designer's PDF and boards stay the
historical anchor. This page shows what is built today.

## Occasion keepsakes and signage (approved 2026-12-09, D33, not built)

**The occasion decides the designs, and the look comes after and dresses them.** Each occasion
has its own five Single-photo styles, five Full Set styles and a design of each signage format.
Print and Signature are in every occasion. Other keeps today's designs. The rules are in
[D33](./decisions.md) and product.md §10.2 and §11.3. This section holds the design brief.

**One job each.**
- The occasion's designs own layout: photo shape and position, crop, the framing object, and
  where the text sits.
- The look owns finish: face, palette, texture, ornament and theme-image treatment.
- A layout that needs a colour uses the look's palette roles or the accent, never its own hex.
- Style names are objects (Invitation, Ticket, Sticker). They never reuse a look's name
  (Postcard, Film and Retro are taken).

**What has to differ.** The four new styles of each family differ in layout from each other and
from Print and Signature, clearly enough to tell apart at the picker's thumbnail size. A recolour
doesn't count.

**Working ideas** (a starting point for the design pass, not decisions; the design pass below decides):

| Occasion | Single-photo: Print + 4 | Full Set: Signature + 4 |
|---|---|---|
| Wedding | Arch window · Monogram card · Invitation · Vellum band | Album spread · Gallery wall · Ribbon column · Arch row |
| Debut | Magazine cover · Grand-entrance ticket · Rose frame · Portrait card (tall, name led) | Cover story · Rose window · Cotillion strip · Spotlight stage |
| Birthday | Instant print · Banner · Die-cut sticker · Candle card | Photobooth strip · Sticker sheet · Party grid · Balloon cluster |

**Later:**
- Christening & dedication: soft arch, keepsake card, cloud, lace.
- Party: flyer, ticket stub, neon tag, mosaic.
- Corporate: event badge, press photo, slide, team wall.
- Reunion & trips: scrapbook, travel stamp, snapshot, contact sheet.

These avoid look names: "Instant print", not "Polaroid".

**Signage per occasion.** One design per format: QR, table card, poster, digital and table
number. Each takes the occasion's form, for example:
- Wedding: a tented place card under an arch, and an invitation-style poster.
- Debut: a marquee or entrance-ticket poster, and a table card like a programme.
- Birthday: a party-flyer poster, and a table card topped with a banner.

What never changes:
- the QR plate (never themed);
- the quiet zone;
- the join line;
- the brand lockup;
- every mark goes through `signage-layout.ts`.

**Constraints the designs must respect:**
- Satori limits (CLAUDE.md gotchas): pixel sizes for absolutely placed boxes, `clamp`/`ellipsis`
  helpers, pre-blurred shadows. The DOM preview and the export must match.
- Every style takes every name length (the long-name fixture), with and without a theme image,
  hashtag and message.
- No style adds data: no guest name, links, counts or location (a "travel stamp" carries the date
  and hashtag, never a place).
- Full Set slots use `coverCrop` and commit order. A style may change slot shapes, never order.
- Copy never ties the five styles to the five-photo allowance, and never merges the families.

**Process when building.** Follow `/design-app`, one occasion at a time:
1. Research the occasion's real printed objects.
2. Make three directions.
3. The user picks one on `/design-system`. It gains an occasion selector: occasion × look ×
   style, and occasion × look × format.
4. Build.

Review each occasion in its five recommended looks plus FiveFrames Original. Tests cover every
other combination.

## Implementation principles

- **One shell per audience.** Guest screens: 271px photo header (night gradient) → white sheet
  (−24px overlap, 28 radius) → one primary action pinned low. Designed at 390, works 360–480.
  Wider viewports recompose the same shell — see "Desktop and browser" below. Photo viewer and
  Preview go full-bleed dark.
- **Host is responsive by template, not by stretching.** < 1024: dark header + white sheet +
  segmented tabs. ≥ 1024: 72h top nav, grey page, white cards, 1200 content, and the four DS06
  templates — auth split (640 panel + 420 form), event list (4-col grid, 3 at 1024–1279), event
  pages (260 cover header, 64h underline tabs, main + 380 side column; Photos full-width 4-col),
  create wizard (wizard bar replaces nav, 700 form + 340 side column).
- **One violet primary per screen** (on themed guest screens, one *event-accent* primary; see
  "Event Theme & Keepsakes"). Everything else steps down to secondary (grey), dark (host
  utility: Save changes, Download QR, Download all, Copy link), on-tint (inside tint cards), or
  compact (32px with an invisible 44×44 hit area).
- **Fraunces only for titles, event names and big moments.** Never on buttons, forms or numbers
  — big counters are Jakarta ExtraBold with tabular numerals.
- **Labels above fields, 16px inputs**, subtle surface, 1px border, radius 14; focus = brand
  border + 4px violet ring; errors = danger border + danger helper text (never color alone).
- **Only the next shot slot is violet.** Filled / next / empty; the five-shot teaser is
  decorative. Remaining shots are stated factually; no nudges (product.md §4).
- **Every number is real.** Stat tiles, badges, "N of 5", countdowns derive from the actual
  event/lifecycle; nothing decorative.
- **Photo headers use the handoff's no-cover treatment** (night + glow) when an event has no
  theme image. The glow takes the event accent. With a theme image, the image fills the header
  (see "Event Theme & Keepsakes" → guest screens). The auth brand panel is the shared marketing
  rail (below), with the homepage's five prints instead of stock photography.

## Desktop and browser (accepted 2026-09-29)

Laptop and desktop are first-class FiveFrames surfaces. This supersedes the handoff's "guest is
mobile only — a centered 430px column above 480" note (guest flow sheet, DS06 "Responsive").
Product behavior is unchanged; only composition differs.

- **Desktop is compositionally distinct, not enlarged mobile.** Same components, tokens, state
  and actions; different arrangement at the breakpoint. No duplicated desktop page trees.
- **Avoid whole-page phone-width caps.** Constrain width per section/component (readable text,
  480px forms, 1200px content) instead of forcing a page into a phone column. A narrow page
  needs a stated reason.
- **Breakpoints:** < 768 mobile (unchanged); 768–1023 tablet; ≥ 1024 desktop composition;
  ≥ 1280 wide refinements (e.g. five shot slots in one row).
- **Guest stays mobile-first but gets a deliberate browser layout** (`GuestShell`):
  - `split` (every join/status/capture screen): 768–1023 a 600px sheet; ≥ 1024 a sticky
    full-height event story panel (5/12: top bar, frame motif, Fraunces 48 title, optional
    desktop-only `panel`) beside a white action region with content vertically centered —
    480px column for forms/status, 760px (`width="wide"`) for Your Five and Completion. Desktop
    has no thumb zone, so `SheetActions` stays with the content and keeps a button-sized width.
  - `wide` (revealed gallery): from 768 a full-width header band and a 1200px content column;
    grid 3 → 4 (tablet) → 5 (desktop) columns so tiles stay inspectable (~230px).
  - The story panel's five-frame motif (`components/ff/frame-motif.tsx`) fills with the guest's
    own kept shots, decoratively. Real guest screens only; marketing-facing panels use the rail.
  - Your Five: five slots in one row ≥ 1280, 4:5 slots on tablet. Completion: kept shots become
    photo cards (grid) instead of 56px list rows.
  - Preview + Message ≥ 1024: full-height photo region with the sheet docked right ("Keep this
    one?"). Photo viewer ≥ 1024: photo stage + 380px side panel (counter, attribution where
    allowed, message, keyboard hint, actions).
- **`/demo`** uses the split shell with `rail`: at ≥ 1024 the marketing rail replaces the story
  panel (carrying the h1, how the demo maps to a real event, How it works/Pricing — frosted, never
  a second violet primary); below 1024 the ordinary guest header and sheet are unchanged, so the
  shots are the first thing under the title. Still entirely client-side (D14).
- **Marketing, auth, host and Operator** already use full desktop templates (1200 content, auth
  split, host D-series, operator host-desktop template); keep them that way.

## Marketing motion (2026-09-30)

The public marketing site may treat photographs as tactile, physical objects: printed photos with a
white paper border, layered shadow and a faint light falloff (`PhotoPrint`), resting at slight,
independent tilts. Photos still look like photos: no glossy 3D materials, and crops use
`object-position`, never distortion. The prints show real photographs ("Marketing photography"
below).

- **Signature moment: the hero's five prints** (`components/ff/marketing/hero-prints.tsx`, layout
  data in `lib/marketing/hero-prints.ts`). One guest's five kept frames, numbered 1–5, mixed
  orientation, laid on a shallow surface. The same five photos reappear in the "Why five" card,
  the guest-journey mockups, the marketing rail and the homepage Full Set. Always exactly five.
- **Motion is restrained and meaning-driven.** Slow, weighted ease-out (`--ease-settle`), no
  overshoot, no perpetual loops, no autoplay spectacle; the page is still once the visitor stops.
  Allowed: a one-time entrance (prints settling onto the surface), shallow depth parallax on a
  real mouse at ≥1024 (a few px, the same amplitude at every desktop width), a slight gather as
  the hero scrolls away, a small hover lift, and one-time reveals on a few chosen blocks
  (`Reveal`). Most sections stay plain HTML/CSS.
- **CSS and lightweight motion first.** Transforms, perspective, shadows and a small rAF loop
  that runs only while values settle (`hooks/use-print-parallax.ts`). No motion library.
- **WebGL/Three.js is reserved for an isolated signature marketing moment** that CSS can't achieve,
  lazy-loaded, with a static fallback. It's not used today (the hero is CSS) and never belongs in
  guest, host, gallery, checkout, auth or Operator screens.
- **Every motion has a complete static alternative.** The server renders the finished
  composition (nothing shifts when motion starts; no-JS visitors see it complete).
  `prefers-reduced-motion: reduce` turns off entrances, parallax, tilt, hover lift and reveals
  entirely rather than speeding them up. Resting tilt is composition, not motion, so it stays.
  Tablet and mobile get a simple row of five prints with a CSS entrance and nothing continuous.
- **Decorative only.** Motion layers are `aria-hidden`, never focusable, never carry information
  that isn't in the copy, and never overlap CTAs.

## Marketing photography (2026-10-01, at the user's direction)

The public marketing site uses real photographs, which replace the illustrated scenes there.
FiveFrames is about real people keeping real moments.

- **Free stock for now.** Unsplash License only, with no Unsplash+ images and no brand or
  sponsor accounts. Each file is recorded in `docs/asset-credits.md`.
- **To be replaced by pilot-event photos** once there's permission to use them.
- **Pictured people never stand in for customers.** No quotes, names or "our hosts" framing
  next to a photo.
- **The guest's five** (`GUEST_FIVE` in `lib/marketing/photos.ts`) should look like five guests'
  phones at one evening, not a photographer's set:
  - friends laughing;
  - a candle-lighting detail;
  - a toast under string lights;
  - a dancing couple;
  - a decor/venue shot.
  Keep that mix (people and details, mixed orientation, warm evening light) when swapping
  photos.
- **Occasion cards** get one candid photo each, spread across event types, so the site never
  reads as weddings-only or birthdays-only. The keepsake examples use a decor photo as the
  sample theme image, never something that could pass for a guest capture.
- **Decoupled from layout.** Layout data holds shapes and positions only. Each photo carries its
  own `focus`.
- **Served locally.** Files are made by `scripts/prepare-marketing-photos.ts`: WebP at 480 and
  960 wide, metadata stripped. They are served from `public/marketing/photos/` with
  `srcSet`/`sizes`, below-the-fold images lazy. Never hotlinked.
- **Product previews keep the illustrations** (`lib/marketing/sample-scenes.ts`): the demo's
  sample state, the host Look previews and their keepsake samples. Those must read as samples,
  not as somebody's event.

## Marketing rail (2026-10-01)

The left column beside a task on marketing-facing pages: auth (`AuthShell`) and `/demo`
(`GuestShell` `rail`). It is the homepage hero adapted to a side panel, so `/` → `/demo` →
`/signup` reads as one site. The landing page is the visual source of truth for it.

- **Same language as the hero:** `ff-photo-header-desktop` night + violet glow, the brand lockup
  and a frosted pill on top, a light uppercase `Eyebrow`, Fraunces `display-desktop` title, a
  17px lead at 85% white, then short context (checks or a three-item numbered list with the
  homepage's white-on-night chips) and frosted md buttons.
- **The five prints:** the hero's composition (`HERO_PRINTS`, filled with `GUEST_FIVE`) as a static `PrintStack`, scaled
  to the space left with container units. One-time settle-in only, no parallax; hidden below
  700px of height. On `/demo` the visitor's kept shots replace prints 1–5 in order.
- **Desktop only.** Below 1024 each page keeps its own compact header and the task comes first;
  never a tall marketing block before the form or the shots.
- **Not for real event screens.** Guest join/capture/gallery keep `FrameMotif` and the event
  theme; the rail never takes an event's theme.

## Brand identity (2026-09-30)

The logo replaces the handoff's text-only wordmark (DS04) and the old two-tilted-frames app icon.
The identity board, with its rationale and ownability tests, and SVG exports for design tools and
print are in `docs/design-handoff/FiveFrames_Identity_v1.0/`. In code, the geometry lives only in
`lib/brand/logo.ts`; the exports are copies of it, never read by the app.

- **Symbol:** four frames (two landscape, two portrait) turn around a fifth, square frame and
  tile one square. No four corners meet. It is always drawn from `SYMBOL_FRAMES`; at 16–32px use
  the hand-snapped `FAVICON_FRAMES` (`<BrandMark pixel />`), never a scaled-down symbol.
- **Wordmark:** Plus Jakarta Sans 800 as outlines, tracked tight, with a square dot on the i. It
  is never typed as live text, so it needs no font and renders the same in the app, `next/og`
  images and printed signage.
- **Colour lives in the centre** (the fifth frame and the i's dot): ink + violet on light
  surfaces (`onLight`), white + highlight violet on ink, night surfaces and photos (`onDark`),
  solid white on violet (`onViolet`). No other colourways, no gradients, no outlines.
- **Where it appears:** every header via `Wordmark`, the marketing mockups, the Open Graph image,
  the border of every keepsake (the Signature Full Set carries the wordmark alone, because its photos already draw the symbol), the top of all four signage
  formats, and the app icons. It is never themed: the event accent never replaces its violet
  centre.
- **Open items:** the wordmark is a modified public typeface; a type designer should redraw it
  before any trademark filing, and no trademark clearance search has been done.

## Event Theme & Keepsakes (approved 2026-09-30)

The design target for Slices 15–17. The board, `docs/design-handoff/FiveFrames_Theme_Keepsakes_v1.0/`,
shows every surface and state. This section records the rules. Behavior is product.md §10/§11.3,
D19 and architecture §7a–§7c. Nothing here changes it.

**Principle:** the host gives the event its identity once (occasion and look, image, color,
hashtag *(amended 2026-12-08)*), and FiveFrames carries it everywhere. Nobody edits a layout. The default event (violet, no image, no hashtag) is
a first-class state: no surface shows an empty slot, placeholder image or blank hashtag area.

### References (2026-09-30, inspiration only; no assets or identities reused)

- **Primary: Korean self-photo-studio prints** (Life4Cuts / Photoism style; e.g.
  https://creatrip.com/en/blog/13797 and https://dribbble.com/search/photobooth). Photo-first,
  thin even borders, a tiny brand and date foot. Used for the keepsake family's physical-print
  language and restraint.
- **Spotify Wrapped share cards** (https://newsroom.spotify.com/2025-12-03/2025-wrapped-user-experience/):
  one data set, several cards, a fixed brand-foot position, and a choose-then-share flow. Used for
  the picker and family consistency. The lesson we go past it on: our five differ in
  *composition*, not just colorway.
- **Modern QR welcome/seating signs** (e.g. https://www.etsy.com/market/qr_code_seating_chart_signage):
  a distance hierarchy of headline → calm white QR panel → one instruction. Used for the signage
  family.
- Rejected as anti-references: clip-art photobooth strips, and theme panels with free color
  pickers and per-element controls. *(Amended 2026-12-08: "ornamental" is no longer rejected
  outright. Looks may carry commissioned, restrained ornament, see "Occasions and looks". Clip-art,
  stock ornament packs used as-is, and ornament on a guest's photo stay rejected.)*

### Curated event colors (`lib/theme/` registry)

Seven keys, no custom picker in MVP (closes the product.md §19 design question). Each key has
fixed, pre-verified roles. The host sees only swatch + label.

| Key · label | base | fill / fill text | ink (text on white) | onDark | tint |
|---|---|---|---|---|---|
| `violet` · Violet (default) | #6B2BD9 | #6B2BD9 / white | #6B2BD9 | #B58CFF | #F3EDFE |
| `coral` · Coral | #E8604C | #C8432F / white | #B83D2A | #FF9A88 | #FDEEEB |
| `rose` · Rose | #D93A7E | #C02A6C / white | #B02664 | #FF8DBE | #FCEBF3 |
| `marigold` · Marigold | #E9A23B | #E9A23B / **ink** | #8F5A00 | #F5BE6A | #FDF3E3 |
| `teal` · Teal | #12937A | #0E7A66 / white | #0B6E5C | #5FD4B8 | #E6F5F1 |
| `ocean` · Ocean | #2D6FE0 | #2563D4 / white | #1F5AC4 | #8DB4FF | #EAF1FD |
| `midnight` · Midnight | #26304F | #26304F / white | #26304F | #AEB9DA | #EEF0F5 |

Every pairing clears WCAG AA (fill/text ≥ 4.88, ink/white ≥ 5.62, ink/tint ≥ 4.98, onDark/night
≥ 7.16). The unit test asserts these. `base` is used only for decoration (swatches, glows, accent
squares, signage brackets and bands), never for text.

**Token mapping on themed guest screens (Slice 15):** `--brand-primary` ← fill, a new
`--brand-foreground` ← fill text (buttons stop assuming white), a new `--brand-ink` ← ink (for
accent *text*: guest `text-brand` usages move to it, because marigold fill on white is 2.2:1),
`--brand-tint` ← tint, `--brand-highlight` ← onDark. Scope: the guest shell only. The
`live`/`success`/`danger` status colors, host chrome, auth, marketing, the Operator Console, the
FiveFrames logo and the QR plate are never themed.

### Occasions and looks *(approved 2026-12-08, D31; still current: retiring looks, D35, is deferred)*

Behavior is product.md §10.1 ("Occasion and look") and D31. This is the design brief. The looks
themselves need a design board, like the 2026-09-30 one, before they're built.

**Why:** the pilot outputs read as one template. Every keepsake and sign is set in Fraunces 600 +
Plus Jakarta Sans on flat fills, and the host previews use flat illustrations. A wedding, a debut
and a company night look the same. Hosts should look at a look and think "oh, this looks good".

**What a look changes, and what it doesn't**
- It changes typography (a display and a body pairing, case and tracking), surface (paper or
  texture, the look's own neutrals), ornament (commissioned, at look-defined edges, corners and
  rules), and how prominent the theme image is (from a quiet band to the hero of the sign).
- It doesn't change:
  - the five style compositions per family;
  - photo crops (`coverCrop`) or the slot geometry;
  - the brandmark's position;
  - the QR plate.
  It never touches a guest's photo: no filter, tint, overlay or ornament on or across it.
- The accent stays the host's. A look's neutrals are checked against all seven accents.
- Guest screens are unchanged by the look in MVP: accent and theme image only.

**The set.** 8 occasions, five recommended looks each, drawn from a shared pool of about 21
(working names, design owns them):

| Occasion | Its five looks (default first) |
|---|---|
| Wedding | Classic, Garden, Filipiniana, Romance, Modern |
| Debut | Gala, Garden, Filipiniana, Romance, Glam |
| Birthday | Confetti, Playful, Retro, Bold pop, Soft |
| Christening & dedication | Soft, Heavenly, Classic, Garden, Playful |
| Party | Bold pop, Confetti, Glam, Neon, FiveFrames Original |
| Corporate | Boardroom, Modern, Mono, Gala, Neon |
| Reunion & trips | Postcard, Fiesta, Tropical, Film, Retro |
| Other | FiveFrames Original (today's design), Mono, Fiesta, Tropical, Film |

Launch is phased: Wedding, Debut and Birthday get all five first, the others at least three.

**Sourcing** (D31):
- Each look starts from a reference board of what Filipino hosts already choose (local
  invitations, debut and wedding signage, stationery).
- Hand-drawn ornament (Filipiniana calado and piña, botanicals, clouds) comes from a commissioned
  Filipino illustrator. Geometric patterns (confetti, banderitas, stripes) can be drawn in-house.
- Fonts are OFL or licensed for generating customer images. No AI-generated art.
- Before the full set is built, 3–4 looks are rendered on real photos and shown to pilot hosts.

**Look definitions.** One versioned JSON file per look, from closed vocabularies only:
- named fonts, textures and ornaments from bundled registries;
- placements and theme-image treatments from fixed lists;
- no raw CSS and no host values.

A test suite renders every look × style × format and checks contrast, the signage layout model
and QR decoding. A later internal builder edits these same files (D31).

**Look studio** (amends "Host · Look studio" below):
- **Occasion** is asked in Create → Details as a chip row (skippable, defaults to Other), and
  appears at the top of Settings → Look.
- **Look** comes first in the Look controls, above Theme image:
  - The occasion's five looks are cards, each showing that look's Print keepsake and table card on
    real sample photography, with the default marked "Recommended".
  - **See all looks** expands the rest of the pool, grouped by occasion.
  - On Free, only each occasion's default look is listed, with no locked or teaser cards.
  - Selecting a look updates the Overview stage at once.
  - A look's suggested color shows as a small swatch with "Use this color". It never changes the
    host's color by itself.
- **Samples** *(amended)*: licensed real photography of Filipino events replaces the illustrated
  samples in host previews, in both families' sample orders.

#### Launch looks: design pass *(2026-12-09; approved on screen by the user, print check open)*

> **On-screen approval (2026-12-09).** The user reviewed the 17 looks on `/design-system` and
> approved them. Still open: the printed-sign check (release-validation.md LOOK-02), the
> placeholder Garden and Filipiniana ornaments, and Romance's dark signage field.
>
> **Status before that: DRAFT, awaiting visual approval.** Built autonomously on `feat/pilot-feedback`,
> following `/design-app` by hand. Nothing here is approved until a human has looked at the
> rendered looks (contact sheets: run `LOOK_SHEET_DIR=<dir> pnpm vitest run
> lib/looks/looks-render.test.ts`). The step "show 3–4 looks to pilot hosts" (D31) has not happened.

**Research** (inspiration only; nothing copied, hotlinked or downloaded). Generic searches on
Filipino wedding and debut signage, photobooth print templates, invitation type pairings and party
typography:

- Wedding signage boards: [pinterest.com/fetelledesigns/wedding-signage-ideas](https://www.pinterest.com/fetelledesigns/wedding-signage-ideas/);
  modern welcome sign: [etsy.com/listing/4376539068](https://www.etsy.com/listing/4376539068).
- Photobooth print templates: [B&W editorial](https://www.pinterest.com/pin/908953137758507113/),
  [geometric floral](https://www.pinterest.com/pin/308004062032085723/),
  [black and gold](https://www.pinterest.com/pin/722475965231865881/).
- Party type: [dribbble.com/search/party-typography](https://dribbble.com/search/party-typography).
- Debut palettes and themes (one metallic, gold, Filipiniana heritage motifs):
  [eventnest.ph](https://eventnest.ph) debut colour-palette and theme guides.
- Stationery trends 2026: [thewed.com](https://thewed.com); invitation font pairing (a script or
  display face with a serif, at most three faces): figma.com wedding font-pairing guide ([figma.com](https://www.figma.com));
  Filipiniana templates: [canva.com/templates/s/filipiniana](https://www.canva.com/templates/s/filipiniana/).

**Three finalists** for the system's anchor:

| | Direction | Strength | Risk |
|---|---|---|---|
| **A** *(chosen)* | **Editorial stationery suite.** A print shop's voice: wide-tracked serif capitals or one script line, a fine rule or keyline, paper neutrals, the accent as a single mark | Extends the approved Fraunces editorial identity; reads as "made for this wedding" without clip-art; every look is type + paper + one ornament, which the parametric model does well | Can feel quiet for birthdays and parties, so those looks push type and ornament harder |
| B | Ornament-led photobooth templates: florals, corner sprays, gold keylines | What hosts recognise from booth prints | Depends on illustration we don't have yet; drifts toward stock-pack sameness; rejected as the *anchor*, kept as the direction for Garden and Filipiniana once commissioned art lands |
| C | Bold poster type: the name is the image | Strong at party scale, great on signage | Fights the photos on keepsakes; kept as the voice of Bold pop and Retro only |

**Choice: A**, because design-direction.md already holds an approved editorial identity (Fraunces,
paper, one accent) and A extends it instead of replacing it. B and C survive as individual looks.

**How a look is built** (lib/looks/, D31): a display face (7 OFL faces, `docs/asset-credits.md`),
case, tracking and size scale; paper/ink/muted/night/deep neutrals plus one ornament "detail"
neutral; a paper texture (grain, linen, dots); one edge ornament in a 40 px band on keepsakes and
inside the identity field's band on signage; a theme-image treatment (`quiet`, `standard`, `hero`).
Body text stays Plus Jakarta Sans everywhere. The QR plate and scan side never change.

**The 17 launch looks, by occasion** (default first; ✦ = planned, not built):

| Occasion | Looks |
|---|---|
| Wedding | Classic, Garden, Filipiniana, Romance, Modern |
| Debut | Gala, Garden, Filipiniana, Romance, Glam |
| Birthday | Confetti, Playful, Retro, Bold pop, Soft |
| Christening & dedication | Soft, Classic, Garden, Playful, ✦ Heavenly |
| Party | Bold pop, Confetti, Glam, FiveFrames Original, ✦ Neon |
| Corporate | Boardroom, Modern, Mono, Gala, ✦ Neon |
| Reunion & trips | Postcard, Film, Retro, ✦ Fiesta, ✦ Tropical |
| Other | FiveFrames Original, Mono, Film, ✦ Fiesta, ✦ Tropical |

**Rationale per occasion:**

- **Wedding · Classic** (default): the invitation suite set in type: Cormorant capitals tracked
  wide on ivory, a fine double rule in antique gold. It's what Filipino couples already print, and
  works with no theme image. *Garden* (DM Serif on sage-white linen, leaf corners) and
  *Filipiniana* (piña ivory, spaced capitals, calado-style border) carry the two most-requested
  local themes; both use **placeholder ornament** until commissioned art arrives. *Romance* puts
  one script line over a prenup photo (`hero`). *Modern* is for minimalist couples.
- **Debut · Gala** (default): the debut ball, with Playfair capitals, art-deco corners in
  champagne gold, and a deep evening field. Research shows debuts favour one metallic and a
  ball-gown mood. *Glam* adds sparkle stars in the host's accent.
- **Birthday · Confetti** (default): Fredoka's round letters and confetti in the accent and a warm
  gold, at the edges only. *Playful* (dotted paper), *Retro* (cream, stripes, grain), *Bold pop*
  (grotesk capitals, colour blocks) and *Soft* (cloud white, scallops) cover kids to milestone
  birthdays.
- **Christening & dedication · Soft** (default): a gentle serif and a scalloped edge in pale
  blue-grey. *Heavenly* (clouds) needs illustration and is planned.
- **Party · Bold pop** (default): type as image (finalist C), loud on purpose.
- **Corporate · Boardroom** (default): Space Grotesk on warm grey with one keyline and a `quiet`
  image wash, so a company logo image reads as artwork, not a party.
- **Reunion & trips · Postcard** (default): a travel postcard with an airmail edge, a perforated
  rule and grain. *Film* (sprockets, typewriter capitals) suits trips. *Fiesta* (banderitas)
  and *Tropical* are planned.
- **Other · FiveFrames Original** (default): exactly today's design, so live pilot events are
  unchanged (criterion 101). *Mono* and *Film* are neutral alternatives.

**Checks that hold for every look** (tests): every neutral clears contrast with all seven accents
(ink ≥ 7:1 on paper and white, muted and accent ink ≥ 4.5:1 on paper, onDark ≥ 4.5:1 on night,
ink and muted ≥ 4.5:1 on every tint); every look × style × format renders; signage keeps the plate,
quiet zone, safe area and decodes; the Original golden hashes are unchanged. Not checked
automatically: how each look *looks*, which needs the human review above.

**Known gaps for the designer:** placeholder ornaments (Garden's botanicals, Filipiniana's
calado); sample photography in host previews is still the illustrated scenes (the amended
"licensed real photography of Filipino events" needs licensed photos); four planned looks.

### Guest screens

- *(2026-12-08)* Guest screens don't take the look in MVP (product.md §10.1). Only the accent and
  theme image apply, as below.
- **Header / story panel with a theme image:** the image, cover-cropped at `50% 35%` (biased to
  the upper third, where faces are), under a legibility gradient (night at 25% → 15% → 86%,
  top → bottom). Same on the desktop story panel. **Without one:** night + a glow in the event
  base color (today's no-cover treatment, recolored).
- The hashtag, when set, sits after the date in the header meta line in `onDark`. When absent it
  takes no space.
- Accent: the primary action, the next shot slot (fill border + tint), "N of 5" numerals (ink).
  The capture/camera, preview-before-commit and photo viewer surfaces stay full-bleed dark and
  unthemed around the photo. Only their buttons take the accent.

### Host · Look studio (Create → Look and Settings → Look)

- **Composition ≥ 1024:** a controls column (440 at ≥ 1280, 380 below) and a sticky preview stage
  filling the rest. The stage is a white card holding a segmented control (**Overview · Guest
  screens · Keepsakes · Signage**) above a soft `#F0EFF4` "table" surface. **Overview** is the
  host's moment: the guest join screen (phone), a Print keepsake and a table card, laid out as
  objects. Every change updates all three. The Keepsakes tab shows one large style plus a list of
  all five and a Portrait/Landscape sample toggle, labelled "guests start here" on Print. The
  Signage tab has a format switcher and one large format with its print size and use note.
- **768–1023:** one column. A two-column control form, then the preview with the same tabs.
- **< 768:** dark wizard header → controls → a "See it everywhere" preview section (Guest ·
  Keepsakes · Signage) with one large swipeable preview. Continue stays pinned. An inline accent
  sample (a guest button + hashtag chip on the tint) sits under the swatches in every layout. It
  is the only immediate feedback on mobile.
- **Controls, in order:** *(amended 2026-12-08: Look first, see "Occasions and looks")* Theme image · Event color · Hashtag · Welcome message ("isn't printed on
  keepsakes or signage") · Guest keepsakes toggle (the existing `sharing_enabled`, moved here
  because this is where its effect shows. When off, the Keepsakes tab dims with "Guests won't see
  these until you turn them on").
- **Create → Look is only the look:** reveal timing and gallery visibility move to Create →
  Details as an "After the party" card. They are the same fields with the same defaults, and the
  wizard still has three steps. Continue with nothing set = the default event. The kicker reads
  "Step 2 of 3 · optional".
- **Settings** splits into **Event & gallery · Look · Links** sub-sections, each its own form with
  the existing unsaved-changes guard (the amber dot, Discard / Save changes, `beforeunload`, and
  asking before switching sub-section). In Look, the unsaved card sits under the stage with:
  "Applies to guest screens, keepsakes and signage from now on. Signage you've printed keeps
  working." The host event cover (260 header) uses the theme image when set.
- **Two save models, stated plainly:** the theme image saves the moment its upload commits
  (architecture §7a) and its tile says "Saved". Remove asks through the native `<dialog>`.
  Everything else waits for Save changes (Settings) or Continue (Create).

**Theme image control states:** *empty* (a dashed tile, "Add a theme image", format hint, and
the public-facing notice "Anyone with your event link or signage can see it — it isn't part of
your private gallery"), *uploading* (local preview + % bar), *processing* ("Getting it ready…"),
*ready* ("Saved" chip, Replace / Remove), *ready but small* (< 1600px long edge: amber "may print
a little soft on the poster"), *unsupported* and *failed* (danger text that always says "Your
current image is unchanged", plus Try again for failed). There is no crop or position control:
FiveFrames crops per surface.

**Hashtag:** a fixed "#" prefix inside the field (a typed one is stripped), a counter to 30,
helper "Printed on keepsakes and signage. Leave it empty and nothing takes its place." When
invalid: danger border + "Hashtags can't have spaces. Letters, numbers and _ only."

**Color:** a radiogroup of 44px swatches. Selected = a check (ink on marigold) plus an inset ring,
and the label beside it names the color, so selection is never shown by color alone.

### The five keepsake styles (`lib/keepsakes/`)

These are the **Single-photo** family (product.md §10.2.1). The Full Set family is separate (see
"Full Set keepsakes" below). In the guest picker it is the second segment of one family switch,
never more thumbnails in this row.

Canvas **1080 × 1350 (4:5)** for all five. Order and ids: `print` (preselected), `booth`,
`poster`, `journal`, `album`.

**Photo corners (2026-12-09, at the user's direction):** every keepsake photo, in both families and every occasion, has softly rounded corners by default: 2% of its shorter side, clamped to 6–18 px (`photoRadius` in `lib/keepsakes/templates/parts.tsx`). A style's own larger radius or shape wins; a hard edge is opt-in (`square`) only where it is the point (Reunion's Postage stamp, Snapshot, Contact sheet and Stamp sheet). Signage is unchanged.

| Style | Composition | Theme image use | Message |
|---|---|---|---|
| **Print** (default) | The FiveFrames printed photo: white paper, the photo contained with 64px margins, and a caption lip: message → Fraunces event name → accent square + date + hashtag, with the lockup at the right of that row | none | yes (2 lines) |
| **Booth** | The whole canvas in the accent fill. A letter-spaced date stamp (`18.10.2026`) and hashtag across the top, the photo in a 16px white keyline, the Fraunces name at the foot | none (the color is the theme) | never |
| **Poster** | A 560px field across the top (theme image, or night + accent glow) with the Fraunces name at 84 and meta over it. The photo is a white-bordered print overlapping the field edge, on white below | background field | yes, centered under the photo |
| **Journal** | Editorial: a masthead (112px theme motif plate + name + meta), a 3px ink rule, the photo. Portrait photos get a side column with the message as a Fraunces pull-quote, or with none, the day as a large accent numeral. Landscape anchors that block at the foot | cropped motif plate (omitted when absent) | yes (pull-quote, 3–8 lines) |
| **Album** | A white-bordered print at −2.5° on the accent tint, and a label card at +1.6° holding message / name / date | derived texture: cover at 12% under the tint | yes (on the label) |

Rules for all five:

- **The photo is contained, never cropped by a style.** Each window sizes itself to the photo's
  own ratio (portrait, square, landscape, 16:9, 3:4 all shown). The theme image never overlaps
  the photo.
- Text steps down by length, then clamps: name 2 lines, message 2 (8 in Journal's side column).
  Minimum type on canvas is 24px. A missing hashtag or message collapses its space.
- **Brandmark:** the horizontal lockup at 30px tall, on the border or field only. It sits in the
  caption row (Print) or bottom-right (the other four). Tones: `onLight` on white/tint, one-colour
  white on accent/night fields, one-colour ink on marigold. No slogan, URL or call to action.
- **Satori subset only:** flex/absolute boxes, radius, box-shadow, linear/radial gradients,
  object-fit/position, opacity, 2D rotate. Fonts: the bundled Fraunces 600 and Jakarta
  500/600/700/800 (no italics needed). DOM previews use the same component (D19).

### Guest keepsake flow

> **Amendment approved 2026-12-08 (pilot feedback); built 2026-12-09 on `feat/pilot-feedback`,
> not deployed.** Labels live in `lib/keepsakes/labels.ts`, held by `labels.test.ts`. The row
> button carries a sparkle icon plus "Keepsake", and the family choice is two option cards with
> thumbnails (`FamilyChoice` in `keepsake-picker.tsx`). In the pilot, guests read
> keepsakes as "it just downloads" and needed help to find the five-photo keepsake. The entry
> buttons were labelled Share and Save but only opened the picker, and with no share sheet the
> picker's only action was a download. The bullets marked *(amended)* here and in "Full Set
> keepsakes → Guest experience" replace the approved ones. **Rule: a guest-facing label says what
> the control does.** Entry points open the picker and are named for that; Share exists only where
> it opens the share sheet; the download is always "Save image". A unit test holds the labels to
> their actions.

- **Entry points** *(amended)* (own view only): a labelled **Keepsake** button on each
  completion / "Your photos" row (not a bare share icon), and one **Make a keepsake** button in
  the own-photo viewer's **Keepsake** group, beside **Original photo** "Exactly as you took it" →
  Download. No entry point is labelled Share or Save, because none of them shares or saves.
  Keepsakes never appear in capture, preview-before-commit, Your Five slots, or anyone's gallery
  view.
- **Picker (mobile):** one screen titled "Make a keepsake", with the subtitle "A new image made
  from your photo. Your original stays exactly as you took it." It has a large stage, all five
  styles in one row of real thumbnails with names (fits at 360px), and Share + **Save image** at
  the bottom *(amended: was "Save")*.
  Print is preselected. Swiping the stage is a shortcut.
- **Bytes before the tap (D19):** on open and on every selection, fetch that style's JPEG. Share
  shows "Getting it ready…" (tint + progress) until the bytes are held, then enables. Save is
  always available (`?download=1` navigation).
- **States:** *share cancelled* → back to ready with **no message**. *Couldn't prepare* → a calm
  note on the subtle surface ("We couldn't get this keepsake ready. Your photo is safe…") and Try
  again replaces Share. *No share sheet* (in-app browsers) *(amended)* → Share hidden, **Save
  image** is the primary, and a visible line says "This browser can’t send straight to other apps.
  Save the image, then share it from your Photos." Never suggest opening the page in another
  browser: the guest session lives in the browser that joined, so the guest would arrive as a new
  guest without their photos. *Saved* → "Saved. Look in your downloads or Photos."
- **Desktop ≥ 1024:** the photo viewer's pattern. A subtle stage with the keepsake as large as
  fits, and a 400px panel with the five styles as a labelled list (thumb + name + one-line
  description), Share / Save, and the Original photo row. Not host software.
- **Sharing off:** no keepsake group, hint, row buttons or disabled style controls. The viewer
  shows only "Download original".
- **Motion:** on open the photo settles into the preselected style (240ms `--ease-settle`), and
  style changes cross-fade in 160ms. Under reduced motion both are instant.

### Full Set keepsakes (approved 2026-09-30)

These are the second keepsake family: five styles, each made from all five of a guest's committed
photos. The board is sections 11–17 of `FiveFrames_Theme_Keepsakes_v1.0/`.

- Behavior: product.md §10.2.2 and criteria 54–66.
- Architecture: D20 and architecture §7b. This section changes neither.
- The Single-photo styles above are unchanged.

#### The five styles (`lib/keepsakes/`, `family: "fullSet"`)

Canvas **`FULL_SET_CANVAS` = 1200 × 1800 (2:3, 2.16 MP)** for all five. Why 2:3:

- It is exactly a 4 × 6 in print at 300 ppi, the standard photo and photobooth sheet.
- Five photos each get real area on a phone screen.
- It shows whole in messaging apps, Stories and the camera roll.
- Tradeoff: Instagram's feed crops anything taller than 4:5.

Order and ids: `signature` (**preselected**), `strip`, `grid`, `spotlight`, `prints`.

| Style · picker line | Composition (why it exists) | Theme image | Maker's mark |
|---|---|---|---|
| **Signature** · "The FiveFrames shape, made of your five" | The brandmark's construction made of photographs (below). The one composition only FiveFrames can own | A 128 px circular **seal** beside the name. Absent without an image | **Wordmark only**, 28 px, onLight, right of the caption row |
| **Strip** · "A photobooth strip on your event" | The booth ritual: a white paper strip of five 384 × 278 frames, top to bottom, laid on the event, with the name set large beside it | **Full-bleed ground** under night (0.62 → 0.42 → 0.9). Without an image, the ground is the accent fill | Lockup on the strip's own foot, onLight |
| **Grid** · "All five, side by side" | Equal weight: a 2 × 3 sheet of near-square cells, the sixth being an accent **end card** (name, date, hashtag). The most forgiving crop | **Not used**. The end card is the color | Lockup on the end card: white, or ink on marigold |
| **Spotlight** · "Your first photo leads, four follow" | Hierarchy: photo 1 as a 1072 px square, photos 2–5 as a 4:5 filmstrip, and an identity band at the foot | **Soft crop behind the name** in the 264 px foot band, under a night wash. Without an image: night + accent glow | Lockup in the band, one-colour white |
| **Prints** · "Five prints on your event's colour" | Objecthood: five instant-style prints with square 404 px windows, at −3° … +2.4°, on the accent tint | **Faint texture** in the surface (12%, then a 55% tint wash) | Lockup bottom-right on the tint, onLight |

**Names:** short, warm words a guest understands in a five-thumbnail row.

- **Signature** marks the house style without design jargon. "Five" repeats the family label,
  "Mark" and "Form" are designer words, and "Studio" says nothing.
- "Grid", not "Gallery": the gallery is a different product surface.
- "Spotlight", not "Hero" or "Feature".

**Default: Signature.** It is the most ownable composition, and in every pressure-test set it stays
credible: faces survive, and the failures are side crops, not lost heads. **Grid** is the
robustness benchmark (no photo loses more than 27%). If pilot feedback on crops is poor, Grid is
the fallback default, and that is a one-constant change.

#### Signature geometry (derived from `SYMBOL_FRAMES`)

Slot *n* is `SYMBOL_FRAMES[n]`: landscape top, portrait right, landscape bottom, portrait left,
then the closing square. They turn clockwise, and no four corners meet.

| # | Slot | x, y | w × h | ratio |
|---|---|---|---|---|
| 1 | Landscape · top | 72, 72 | 672 × 448 | 3 : 2 |
| 2 | Portrait · right | 768, 72 | 360 × 760 | 36 : 76 |
| 3 | Landscape · bottom | 456, 856 | 672 × 448 | 3 : 2 |
| 4 | Portrait · left | 72, 544 | 360 × 760 | 36 : 76 |
| 5 | Square · closing | 456, 544 | 288 × 288 | 1 : 1 |

The form is 1056 × 1232 at (72, 72), with a gutter of 24.

- **Refinements of the literal mark:**
  - The portrait arms keep the mark's exact 36:76.
  - The landscape arms open from 2.11:1 to 3:2. Phone photos are mostly portrait, and those arms
    receive them, so a 3:4 photo keeps 50% of its height instead of 35%.
  - The gutter narrows from 8/120 to 24 px, and the radius drops to 4 px.
  - The form becomes 6:7, which leaves the 2:3 canvas a caption row instead of an empty third.
  - A square translation with thin gutters (arms 1.84:1, 41% kept) was also rejected (board §12).
- **Color lives in the centre:** slot 5 sits on a 10 px mat in the accent *base*, inside its
  gutter, with 14 px of paper left to its neighbours. Otherwise the style's only accents are the
  date square and the hashtag ink.
- **Caption row** (vertically centred in the 496 px below the form): optional seal, then the
  Fraunces name (80 → 66 → 56 → 48 by length, 2 lines), then the accent square + date + hashtag
  (Jakarta 30), with the wordmark on the same centre line.
- **Test:** the same kind of geometry test as `logo.test.ts`:
  - the slots tile the form with 24 px gutters;
  - slots 1 and 3 are 3:2, and slots 2 and 4 are 36:76;
  - slot 5 is square and sits between slots 1–4;
  - no point is a corner of four slots.

#### Slot rectangles for the other four (canvas px, commit order)

- **Strip:** x 126; y 126 + i·296; 384 × 278. The strip paper is 444 × 1608 at (96, 96), and the
  lockup sits in its 118 px foot.
- **Grid:** 526 × 544 cells at (64, 64), (610, 64), (64, 628), (610, 628), (64, 1192). The end
  card is at (610, 1192).
- **Spotlight:** slot 1 is (64, 64, 1072 × 1072). Slots 2–5 are 253 × 316 at y 1156, with x at
  64 / 337 / 610 / 883. The band runs from y 1536 to the bottom.
- **Prints:** 404 × 404 windows at (116, 110), (674, 174), (142, 690), (652, 754), (128, 1260).
  Each print (452 × 514, a 24 px border and an 86 px lip) is rotated −3°, 2.4°, 1.8°, −2.2°, −1.4°
  about its own centre.
  - The declared slot is the unrotated window, so D20's in-bounds, non-overlapping test applies
    as written.
  - Rotation is template composition, as with the accepted Album style.
  - No print overlaps another's window.

#### Mixed orientation and crops

- **One focus constant for the family: `object-position: 50% 30%`.** It is centred across, and
  30% from the top when height is trimmed. That is architecture's rule ("centred, top-biased
  when a taller photo fills a wider slot") written as one value, and it is identical in the
  server pre-crop (`coverCrop`) and the DOM preview. No per-photo or content-aware focus.
- **Slot range:** 1 : 2.11 (only Signature's portrait arms) to 3 : 2. There are no other extreme
  slots.
- **Worst case kept** (trimmed dimension) for portrait 3:4 / landscape 4:3 / 9:16 / 16:9:

  | Style | 3:4 | 4:3 | 9:16 | 16:9 |
  |---|---|---|---|---|
  | Signature | 50 | 36 | 38 | 27 |
  | Strip | 54 | 97 | 41 | 78 |
  | Grid | 78 | 73 | 58 | 54 |
  | Spotlight | 75 | 60 | 56 | 45 |
  | Prints | 75 | 75 | 56 | 56 |

  (Percentages.) Board §14 renders all five styles against six sets: 5 portrait, 5 landscape,
  3P + 2L, 2P + 3L, square-ish, and awkward subjects.
- **Accepted limitation:** a subject in the bottom quarter of a portrait photo is cut off in a
  wide slot (Signature 1, Strip 1). Only content analysis could fix that, and D20 excludes it.
  There is no crop control either (product.md §10.5).

#### Rules for all five

- **Nothing is drawn inside a slot.** Slot radius is 2–4 px. The theme image is never a
  capture-sized rectangle: it is a seal, a ground, a band behind type, a texture, or absent.
- **Text:**
  - The name is the only Fraunces. It steps down by length, then clamps (2–4 lines by style).
  - The date and hashtag are Jakarta. A missing date or hashtag collapses its space, and a long
    hashtag ellipsizes.
  - Minimum type on the canvas is 27 px.
  - There is no message, display name, welcome message, per-photo data, count, QR or URL.
- **Every theme state looks finished:** fully themed, accent only, and default violet with
  nothing set (board §13, including a 46-character name and a 27-character hashtag).
- **Satori subset**, as for the Single-photo styles. Check parity for `lineClamp` and for the
  Spotlight band's radial glow in Slice 16. If the glow drifts, a linear gradient is an
  acceptable fallback.

#### Guest experience

- **Availability** comes from the server flag (`getFullSetSources` + sharing on). While it is
  false, the Full Set is **absent**: no card, no family switch, no disabled segment, no teaser,
  no progress. That applies with fewer than five photos, with a photo hidden, and permanently
  after a deletion.
- **Completion and "Your photos" (own view):** one tint card between the photo list and
  *Download my photos*. The card has a small tilted Signature thumbnail, the title **Your five,
  together**, the line "All five photos in one keepsake." and an on-tint button, **See them
  together**. *Download my photos* stays the one accent primary. The same card appears in the
  desktop split shell's action region.
- **Picker IA:**
  - *(amended)* The picker ("Make a keepsake") gains a clear two-option choice above the stage,
    **This photo · Your five**, each with a small thumbnail (the photo tapped; the five, fanned),
    only while the Full Set is available or previewable (D29). It replaces the small segmented
    switch, which pilot guests missed. No count, progress or "take more" copy on it.
  - Each family shows only its own five thumbnails and preselects its own default (Print ·
    Signature). Ten styles never appear together.
  - It opens on **This photo** from a photo. *(amended)* From the card it opens on **Your five**
    with no "This photo" option, since no photo was chosen (it used to show photo 1).
  - Switching family keeps the picker open and prepares the new family's preselected style.
  - At 390, the 2:3 stage is about 262 × 393 and the thumbnails are 58 × 87.
- **Your five subtitle:** "One new image made from your five photos. Your originals stay exactly
  as you took them."
- **States:** exactly the Single-photo model.
  - Preparing ("Getting it ready…" for the selected style only).
  - Ready (Share inside the gesture), and Save (always, `?download=1`).
  - Style switch: aborts the previous fetch, 160 ms cross-fade.
  - Share cancelled: silent.
  - Couldn't prepare: calm note, and Try again replaces Share.
  - No share sheet: Save image becomes the primary, with the same line as the Single-photo
    picker *(amended)*.
  - Saved: one line.
  - The filename is `fiveframes-{event}-{style}.jpg`.
- **Became unavailable while open:** if a prepare returns not-found, the switch disappears.
  - From a photo, the picker falls back to One photo, with one neutral line: "Your five together
    isn't available right now."
  - From the card, it returns to the completion screen, where the card is now gone.
  - Moderation is never explained.
- **Desktop ≥ 1024:** the accepted photo-viewer pattern.
  - A subtle stage with the keepsake at viewport height − 120 (about 504 × 756 at 1440, and
    about 420 × 630 at 1024).
  - A 400 / 380 panel containing: the family switch, the subtitle, the five styles as a
    labelled list (thumb, name, line, "· default", tint + ring + check when selected), Share /
    Save, and the originals row "Original photos · Exactly as you took them · Download".
- **Copy never says** unlock, complete(d), 5/5, reward, challenge, "Full Set" (an internal and
  host term), or "frames" for styles.

#### Host Look studio

- **Overview (≥ 1280):** the Keepsakes object becomes a pair: a Signature Full Set with the Print
  keepsake laid over its corner. Below 1280 it stays the single Print, as accepted.
- **Keepsakes tab:**
  - A family switch, **One photo · All five** (hosts' words; guests see "Your five"). It
    defaults to One photo.
  - "All five" shows one large style and the list of five, with "guests start here" on Signature.
  - Each row carries Image / Color / Hashtag chips, struck through where the style doesn't use
    that part (Grid: no image).
  - The note under the list reads: "Guests who keep all five photos can also make one keepsake
    of all five. You preview the styles here; only guests make their own."
  - There is no Portrait/Landscape toggle for All five, because the samples already mix
    orientations.
- **Mobile Look:** two chips under the Keepsakes tab pick the family. It shows one large
  swipeable preview.
- **Samples:** five bundled illustrated photos in the order portrait, portrait, landscape,
  portrait, square. Slot 1 of Signature and of Strip therefore always shows real portrait-in-
  landscape cropping.
- **Sharing off** dims both families with the existing line. **Draft** previews are allowed.
  There is no download or "make" action on the host side.
- **Demo:** unchanged. The accepted board has no `/demo` keepsake surface. If one is added,
  D14 and D20 already allow DOM previews of either family on sample photos, with no route calls.

#### References (inspiration only)

The FiveFrames brandmark construction is the primary reference. Besides it:

- **Photobooth strips and 4 × 6 booth sheets** (the Korean self-photo-studio prints already
  cited above): the canvas ratio, and Strip's paper-on-event object.
- **Photographers' contact sheets:** Grid's equal weight and end card.
- **Instant-print layouts, and the marketing hero's five prints**
  (`components/ff/marketing/hero-prints.tsx`): Prints.

No branded template is copied. The references are not wedding-specific. *(2026-12-08: the
compositions stay occasion-neutral. Occasion character comes from the look, not the layout.)*

### Signage (`lib/media/signage.ts`)

One system in five compositions: an **identity field** (theme image, or night + accent glow,
carrying the lockup, the Fraunces name, date and hashtag), a **white scan side** (the QR plate,
"Scan. You have five frames.", "No app. No account."), and a thin **accent band**.

*(Approved 2026-12-08.)* The geometry below stays. In a look, the identity field takes the look's
type, surface and ornament instead of Fraunces on night. A theme-image-led look may enlarge the
field's image within each format's field box. The scan side also carries the **join code** (see
"Join code" below). The QR plate rules don't change in any look.

| Format | Canvas | Layout | QR |
|---|---|---|---|
| QR | 600 × 720 | All white. Lockup + hashtag top, name, plate, copy, 16-unit band. No theme image | 336 |
| Table card | 700 × 500 (7 × 5 in) | 280-unit field left, scan side right | 212 (≈ 5.4 cm) |
| Poster | 1200 × 1800 (2:3, 24 × 36 in) | 780-unit field on top, then plate + Jakarta 800 instruction at 56 | 540 (≈ 27 cm) |
| Digital | 1920 × 1080 (16:9) | 1040-unit field left with the name at up to 120, scan side right. For TVs, projectors and tablets, not a scaled poster | 520 |
| Table numbers (Standard, Premium) | 500 × 700 (5 × 7 in) | 372-unit field on top: lockup, "TABLE" kicker in the accent, the number in Fraunces at one size per set (≈ 1.5 in of ink), one-line name, hashtag. No theme image or date. Scan side below | 160 (≈ 4 cm) |

- **The QR plate is never themed:** ink modules on white. Padding = 4 modules at every size.
  Nothing inside the plate. Accent brackets sit **outside** it (a gap of at least 9 units). The
  plate always rests on white, never on the theme image. (Slice 17 fixed the Slice 8 renderer,
  which drew brackets inside the plate padding and padded with fewer than 4 modules.)
- As built, two positions differ slightly from the board so that its own rules hold: the digital
  scan column is centred at x = 1464 (inside the 5% title-safe inset), and the table card's
  brackets are 11 units out (a true ≥ 9-unit gap with a 4-unit stroke).
- The theme image only ever fills the field under the night gradient (0.15–0.25 → 0.92), cropped
  `xMidYMid slice` biased to the upper third. A low-quality image degrades to a soft background;
  it is never behind the QR or instruction.
- Long names step down (e.g. poster 108 → 92 → 76 → 64) and wrap to 2 lines (QR, poster) or 3
  (table card, digital), with an ellipsis last. A hashtag that doesn't fit beside the date drops
  to its own line.
- Physical output: poster content inside a 6% inset (survives A-series trimming), table card
  0.125 in bleed on the field edge, digital within a 5% title-safe inset.
- **Draft preview QR:** the same footprint, filled with a pale dot field (no finder patterns, so
  it isn't decodable and doesn't look like a code) and a centered label, **PREVIEW / Not a working
  code**. The stage shows a "Draft preview" badge where Download will be, plus "The code here is a
  placeholder. Your real QR and downloads arrive when you activate." **Activated:** the real QR
  and a dark Download button per format (the existing route).
- Create · Share ("You're all set") keeps its QR + link hand-off and points to the Look → Signage
  tab. It drops the "poster and phone-screen version are on your dashboard" line.

### Join code *(approved 2026-12-08, D32)*

Behavior is product.md §8.1 ("Join code") and criteria 105–109.

- **The code:** six characters with no look-alikes, always shown grouped as `K7Q-M4X`. It is set
  in Plus Jakarta Sans 700 with tabular figures and wide tracking, never in a look's display face.
- **On signage:** one line on the scan side, below "No app. No account.": "Can't scan? Go to
  **fiveframes.app/join** · **K7Q-M4X**". It is part of the layout model, outside the QR quiet
  zone, and sized to each format's reading distance. On table numbers it sits under the plate.
  - **Draft preview:** `•••-•••` with "Your code arrives when you activate". It's never a
    plausible code.
  - *As built (2026-12-09):* the placeholder is set lighter and muted (Plus Jakarta 500,
    ink-muted) rather than in the code's weight. In heavy weight, a row of dots occasionally made
    a QR decoder report a phantom symbol on the preview. Signage outlines text, so tabular
    figures don't apply there. The host pages use `tabular-nums`. The "Your code arrives when you
    activate" line lives in Settings → Links' draft card ("…the join code and the gallery link
    are issued the moment payment is confirmed").
- **Host:**
  - Create · Share ("You're all set") and the event page show the code large under the link, with
    Copy and the line "Read it out or put it on screen for guests who can't scan."
  - Settings → Links shows it with the capture link. Rotate says the code changes too.
  - Turned-off link: no code shown.
- **Guest `/join` page:** one plain screen, light, FiveFrames-branded only (no event theme, since
  the event isn't known yet).
  - Title "Join an event", one large input (`autocapitalize="characters"`, no autocorrect, 48px
    tall) that formats as the guest types, and the button **Join**.
  - It works as a plain HTML form without JavaScript, for older phones.
  - A wrong, old or expired code: "That code didn't work. Check it with your host and try again."
    The input is kept, and the message is the same whatever went wrong.
  - Paused after many wrong codes: "Too many tries from this network. Wait a few minutes and try
    again." No countdown.
  - Success goes straight to the event's join screen, the same one the QR leads to.

### Occasion keepsakes and signage *(2026-12-09, D33; awaiting human visual verification)*

**Status: awaiting human visual verification.** Each occasion's designs are built and pass the
render, parity, contrast and signage-layout tests, but nobody has judged them on screen or in print
yet. Review them on `/design-system?occasion=<key>` (occasion × look × style, occasion × look ×
format, and "all looks" side by side).

**Rule.** The occasion owns layout: where the photo sits, the object it is printed on, how the
sign's field is cut. The look owns finish: type, palette, texture and ornament. No template has
its own colour or font. Every text colour comes from a *ground* in
`lib/keepsakes/occasions/kit.tsx` (paper, white, tint, night, deep, fill), and
`occasion-contrast.test.ts` holds every ground at AA in every look with every accent, including a
dark ground over a white theme image under the 0.92 scrim. Other keeps the original ten styles
and signs, byte for byte.

**Names.** Each style is named after a physical object: never a look name, never "frame". The
five in a family differ in silhouette, not only in detail, so they stay apart at thumbnail size:
window shape, photo count per row, rotation, and where the type block sits. Print and Signature
stay as each occasion's first (and Free's only) style. Ids are scoped to the occasion
(`wedding.arch`).

**Research.** Generic web searches only (stationery suites, debut programmes, party flyers, travel
ephemera, conference badges and the like). They were used for inspiration only. No reference
image was downloaded, copied or traced, and no brand, identity or artwork was reused. All shapes
are geometric placeholders drawn from code; the art still needed is listed in `progress.md`.
Fonts are the bundled OFL faces only.

For each occasion, three directions were considered and one was chosen (**bold**):

| Occasion | Finalists | Chosen: what it means |
|---|---|---|
| Wedding *(superseded by D34, see "Wedding collections" below)* | **Stationery suite** · Chapel windows · Garden party | **Stationery suite:** the photo as a piece of the wedding's paper goods: arch window, place card, invitation, vellum wrap. Full Sets as album spread, gallery wall, ribbon column, arch windows. Signs: arched field, centred, arched QR border. |
| Debut | **Grand entrance** · Rose ball · Eighteen roses | **Grand entrance:** the debutante's night as an event programme: magazine cover, entrance ticket, programme, sash. Full Sets: cover story, cotillion line, rose window, grand stage. Signs: ticket field with notched corners, centred, ticket border. |
| Birthday | **Party table** · Arcade · Bakery box | **Party table:** things on a party table: instant print, bunting, die-cut sticker, gift tag. Full Sets: booth pair, sticker sheet, balloon bunch, party board. Signs: pennant-cut field, left-aligned, bunting over the QR card. |
| Christening & dedication | **Keepsake box** · Chapel · Nursery | **Keepsake box:** soft, scalloped paper things kept in a box: soft arch, scalloped card, cloud, lace doily. Full Sets: keepsake box, garland, scallop sheet, chapel window. Signs: scalloped field, centred, scalloped border. |
| Party | **Gig night** · Neon diner · Club pass | **Gig night:** gig ephemera: flyer, ticket stub, wristband, record sleeve. Full Sets: mosaic, paste-up wall, ticket roll, light box. Signs: slanted field edge, left-aligned, slash marks by the QR card. |
| Corporate | **Conference kit** · Annual report · Trade show | **Conference kit:** conference materials: lanyard badge, press photo, slide, report cover. Full Sets: team wall, slide deck, agenda, report spread. Signs: inset rounded panel, left-aligned, a plain rule by the QR card. |
| Reunion & trips | **Travel scrapbook** · Road atlas · Yearbook | **Travel scrapbook:** travel paper: postage stamp, luggage tag, scrapbook page, snapshot. Full Sets: contact sheet, scrapbook spread, stamp sheet, itinerary. Signs: perforated field edge, left-aligned, perforated border. |

Why the others lost:
- **Chapel windows** (Wedding) and **Chapel** (Christening) repeated each other.
- **Rose ball** and **Eighteen roses** leaned on one motif that four styles couldn't vary.
- **Arcade**, **Neon diner** and **Club pass** needed glow effects that Satori can't render without
  blurred shadows.
- **Annual report** and **Road atlas** were too close to their chosen siblings to stand alone.
- **Garden party**, **Bakery box**, **Nursery**, **Trade show** and **Yearbook** were narrower than
  the occasion. A birthday isn't always a bake sale, and a reunion isn't always a school.

**Signs.** The design changes only the identity field's outline (`fieldShape`), the alignment of
name, meta and lockup, and a border in the QR card's outer margin (`qrFrame`). All of it is placed
by `signage-layout.ts`. These never change:
- the QR plate: white, untouched quiet zone, nothing inside;
- the brackets, the scan copy and the join line;
- the brand lockup and the accent band.

`signage-occasions.test.ts` checks every occasion × look × format against the plate, quiet zone
and safe area, and decodes every QR with the real decoder. The URL-less preview decodes to
nothing.

### Wedding collections *(2026-12-09, D34; prototyped, not built)*

The user rejected the D33 Wedding set as generic and kept all three premium prototype directions
as **collections** ([D34](./decisions.md), product.md §10.2, §11.3). Wedding's picker shows Print
/ Signature first, then each collection under its name. Each collection also gives Wedding one
sign design, which the host picks (Invitation is the default).

| Collection | Single-photo styles | Full Set styles | Sign |
|---|---|---|---|
| **Invitation suite**: the keepsake as the couple's own stationery | **Invitation**: deckle card, gold double rule, "A & M" monogram roundel, date in words. **Envelope**: the photo tucked into an open envelope with a patterned liner, monogram stamp and postmark. **Sealed**: deep green ground, silk ribbon, wax seal with a gold monogram. **Letterpress**: torn cotton sheet, debossed plate mark, pencil inscription, roman-numeral date. | **Flat-lay**: the suite laid out (invitation, RSVP, arched card, envelope, seal) with the five photos as its cards. **Gatefold**: gate panels with a liner, seal at the top. | **Invitation**: clean card with softly rounded corners, gold double rule, and a wax seal pressed with two linked gold rings (no torn edge, no generic star). |
| **Romantic botanical**: florals and greenery around the photos | **Wreath**: a round photo inside a dense foliage-and-rose wreath. **Arch garland**: a vine climbing an arched photo. **Pressed flowers**: a herbarium page with a taped print and specimen label. **Watercolour corners**: climbing stems in the side bands. | **Wreath of five**: the five photos as the wreath's blooms. **Garland grid**: a grid under a garland. | **Botanical**: a garland around the QR card. |
| **Wedding editorial**: bridal magazine and album | **Cover**: a full-bleed photo with a masthead over a scrim. **Feature**: a text column beside a full-height photo. **Black tie**: a dark ground and a gold-ruled photo. **Album page**: a gilt page edge and generous white space. | **Album spread**: two pages with a gutter. **Magazine**: a magazine layout. | **Editorial**: a cover-style sign. |

**Names.** Script couple names with a hero ampersand ("Ana & Marco") and a two-initial monogram
("A & M") apply only when the event name reads as two names joined by "&" or "and". Any other
name falls back to the whole name in the script face, with no monogram.

**Type.** The collections need two fonts the app doesn't bundle yet: **Pinyon Script** and
**Playfair Display Italic**, both SIL OFL 1.1 from google/fonts. Bundle a static instance of the
italic: Satori can't parse variable fonts. Satori also doesn't render text inside nested SVG, so
seal monograms are text laid over the drawn seal. Gold text uses `backgroundClip: text`.

**Photo corners** follow the default radius rule ("The five keepsake styles" → Photo corners).
Full-bleed photos may stay square.

**Art still needed.** Everything in the prototypes is drawn in code. B's florals are prototype
quality, and an illustrator's floral set (as SVG assets) would lift that collection the most.
The wax seal and envelope liner need a designer's refinement. Real wedding sample photos would
make review much easier: the current sample set is mostly party shots.

**Prototypes** (scratchpad, not in the repo, may be cleared):
`/private/tmp/claude-501/s/757669071890/scratchpad/wedding-proto/out/` (`overview.png`, and
`A/`, `B/`, `C/` each with seven images and a contact sheet).

### Christmas, Birthday, Corporate *(built, approved and locked 2026-12-10)*

Each has three collections at the Wedding collections' standard, ported from the prototypes, plus
three host-picked sign designs:

- **Birthday:** Pâtisserie, Foil balloon party, Milestone editorial (replacing D33's set).
- **Christmas:** Parol & capiz, Classic evergreen, Noche Buena (a new occasion, D34).
- **Corporate:** Gala night, Conference grid, Annual report (replacing D33's set).

These collections own their palette, type and ornament; the look and accent don't change them.
The user locked these designs as shipped on 2026-12-10.

### Collection signs: restraint *(2026-12-10, after review)*

Review feedback: the Corporate signs "look like a casino" and the Birthday grounds were muddy. The
rules the collection signs now follow:

- **A design's own ground is flat.** A design with its own `night` colour paints it flat, with no
  accent glow. Over a theme image it uses the neutral scrim (the look's night) instead, so the
  photo keeps its true colours.
- **The hashtag takes the design's ink** (gold, blush, copper or white), never the host's accent,
  on every design with its own ground.
- **Corporate is mostly typography.**
  - **Gala:** a straight card, one fine gold hairline and a single-rule QR border. The Art Deco
    fans, stepped corners and chevrons are gone.
  - **Conference:** the lanyard slot, plus sparse, faint ruler ticks. The red block is gone.
  - **Annual report:** a barely rounded field on deep teal, one thin copper rule and a single
    straight rule in the column. The bar-chart edge and icon are gone.
- **Birthday Pâtisserie** is a cocoa ground with blush and gold, and slim blush bows outlined in
  gold. The maroon ground is gone.
- **Balloon** stays cobalt, now flat.

### Looks retired (D35) *(deferred 2026-12-10: looks stay a host choice for now)*

Collections carry their own palette, type and ornament, so looks go (decisions.md D35). The host's
design choices become occasion, sign design, and the optional theme image, accent and hashtag.
Templates use the accent only where they opt in, through accent registry keys. The Look studio
becomes theme settings without a look picker, and `/design-system` loses its Look filter.
Retirement waits until every occasion below has its collections; until Other's land, Other stays
pinned to its golden file.

### Remaining occasions (D35) *(deferred 2026-12-10: Debut, Christening, Party, Reunion and Other keep their D33 designs for now)*

Each gets Print and Signature plus three collections (4 Single-photo, 2 Full Set and 1 sign design
each), at the premium bar of Wedding, Birthday, Christmas and Corporate. These replace each
occasion's D33 designs ("Occasion keepsakes and signage" above). Order: Debut, Christening &
dedication, Party, Reunion & trips, Other. Candidate directions (design may refine them):

- **Debut**
  - *Eighteen roses*: blush and deep rose, a long-stemmed rose motif, 18 counted as a quiet
    ornament ring, script name; the cotillion's formality in a gilt frame.
  - *Cotillion ball*: ballroom programme and dance card, ivory and champagne gold, tassel, a
    numbered "dance" list for the Full Set.
  - *Grand debut editorial*: society-page cover with a monumental "18" numeral, black and gold,
    18 candles as a lit row along the base.
- **Christening & dedication**
  - *Heirloom lace*: ivory, lace edging, an embossed dove or small cross as optional ornament,
    baptismal-certificate typography.
  - *Nursery watercolour*: soft clouds, stars and a hand-drawn moon in pale wash, round photo
    windows, gentle script.
  - *Chapel keepsake*: stained-glass arch windows in muted jewel tones, a ribbon-tied keepsake box
    for the Full Set.
- **Party**
  - *Neon night*: deep ink ground, neon-tube lettering, glow halos kept off the photos.
  - *Disco & glitter*: mirror-ball tessellation, holographic foil gradients, a party-flyer layout.
  - *Rooftop cocktail*: cocktail-menu card, coupe-glass line art, a sunset gradient band.
- **Reunion & trips**
  - *Passport & stamps*: passport page, visa and entry stamps, a boarding pass for the Full Set.
  - *Vintage postcard*: "Greetings from" postcard, airmail border, postmark and a pictorial stamp.
  - *Class yearbook*: yearbook spread, varsity type, pennant and a class-of numeral.
- **Other** (any event, so no occasion-specific objects)
  - *Gallery print*: museum mat and caption plate, quiet serif, generous white space.
  - *Photobooth classic*: a premium strip and booth card in FiveFrames' own palette, the brandmark
    construction to the fore.
  - *Modern editorial*: magazine grid, bold sans with a serif accent, full-bleed hero.

## Accessibility baseline

≥4.5:1 meaningful text (muted text only on white/subtle; `ink-on-dark` #A9A6B5 on night);
≥44×44 targets; visible focus everywhere (`.ff-focus`); real buttons/inputs/labels; `aria-label`
on icon-only controls; photo alt text "Photo by {name}, {time}" + message where the viewer may
know them; `prefers-reduced-motion` honored globally; countdowns tick visually but announce
politely at most once a minute; confirmations use native `<dialog>`.

## Known discrepancies (product/architecture wins)

Each is rendered as the closest visual equivalent; none adds product capability.

1. **Share step before payment.** The handoff hands over the QR at Create · Share. Invariant 7:
   no link/QR before payment. Share is "Ready to activate?" (price breakdown, Pay online,
   manual-payment note) until activation, then "You're all set" with QR/link/signage.
2. **Capture window times / countdowns.** FiveFrames has no scheduled open/close (product.md
   §7.3). Create · Details has no Opens/Closes fields; Join "not open yet" has no countdown;
   Your Five's info card and the dashboard's third stat tile show the real capture state and the
   automatic safety-net close instead of "2h 14m left".
3. ~~Cover image and theme color~~ — **resolved by product change (2026-09-30).** They are now
   product capabilities (product.md §10.1: theme image, curated accent, hashtag), designed in
   "Event Theme & Keepsakes" (the handoff's six swatches + "+" become seven curated keys with no
   custom color). Built in Slice 15.
4. ~~Guest preview before payment~~ — **resolved by product change (2026-09-30).** Host-only
   theme previews (guest screens, keepsake styles, signage with a placeholder QR) are now allowed
   in Draft (product.md §7.2). There is still no reachable guest experience before payment. In
   the design, the Look studio's preview stage replaces the wizard's "What happens next" column
   on the Look step and the Settings-only 380 phone preview. Built that way in Slice 15.
5. **Closed Join → "View the gallery".** product.md §13: the gallery is reached only through its
   own link, so the capture link never links to it. Closed Join shows the guest's own photos (if
   their session exists) and explains the gallery has its own link.
6. **Locked gallery teaser.** The handoff shows blurred thumbnails and "184 photos from 38
   guests"; invariant 8 forbids exposing an unrevealed gallery, so the teaser is abstract with no
   counts. A countdown shows only for a host-set custom reveal time.
7. **Public viewer attribution.** The handoff's viewer shows photographer name and time. Public
   gallery viewers see photo + message only (unchanged data exposure); the guest's own viewer
   and the host views show name and time.
8. **Join social proof** ("38 guests are already snapping" + avatar stack) omitted — exposes
   other guests and is an engagement nudge (product.md §4). Replaced by the required trust cues.
9. **"Download ZIP"** is labeled "Download all" — D11 sequential signed originals, no server ZIP.
10. **Danger zone / Delete event** omitted — no host event-deletion capability exists yet.
11. **"Keep me signed in", "Help" nav link, Terms/Privacy links, "Open email app"** omitted — no
    backing behavior or pages.
12. **In-browser camera only (DS06 Assets).** The accepted native picker/camera input is kept
    (product.md §9.2: reliability over capture polish).
13. **Guest message limit** shows 100 (DS04) in the UI; the server keeps accepting up to 280.
14. **Dashboard "Reveal gallery"** sets the existing "Immediately" reveal timing (a shortcut to a
    Settings option, with a confirm), not a new mechanism.

## Surfaces outside the handoff

Not in the handoff's screen inventory, so each reuses an existing template rather than inventing
one:

- **Operator Console** (`app/(operator)/`): the host desktop template at every width — white top
  nav with the wordmark and an ink `OPERATOR` tag (never violet, so it can't read as the host
  product), grey page, white cards, 1200 column. Event list = one card of dense rows with the
  shared status badge; event detail = stat tiles for the aggregate counts, lifecycle/gallery
  cards (times in the event's timezone), and a 380 side column with payment history and the one
  privileged action card. The privileged submit is the screen's single primary (refund uses
  danger) and asks through the native `<dialog>` confirm, not `window.confirm`.
- **404 / error** (`app/not-found.tsx`, `app/error.tsx`, `app/global-error.tsx`): the guest shell,
  because either can reach any audience. A host opening an event they don't own sees the same
  404 as a missing one (invariant 9).
- **Branded share card**: retired in Slice 16. The keepsake styles replaced it ("Event Theme &
  Keepsakes"), and Print takes its role as the calm default.
- The landing page (`app/page.tsx`) uses the tokens and fonts. (Signage now follows the themed
  signage design above.)
- **Auth emails** (`emails/`, D36): React Email on a light grey page with a white card: the
  lockup (a 2× PNG, `public/email/`), a Georgia heading (email-safe stand-in for Fraunces), the
  system sans for body text, one violet pill button, the link as text, a quiet note and footer.
  Palette values are written out because email clients ignore CSS variables. Calm and factual,
  like the auth screens. Exported HTML is pasted into Supabase (runbooks/auth-emails.md).

## Avoid

- Reintroducing the retired warm palette, Bricolage Grotesque, or per-scope token families.
- Raw hex/palette values in components; generic shadcn/SaaS composition on product screens.
- A second violet primary on a screen; Fraunces on buttons, forms or numbers.
- Stretching a mobile layout to desktop, or centering a phone column in a desktop browser.
- A desktop guest experience that reads as host software (dashboards, toolbars of host actions).
- Decorative/fake numbers, countdowns not backed by the lifecycle, or engagement copy.
- Building a handoff control whose behavior the product doesn't have — log it above instead.
- For themes: a free color picker, per-element or per-surface theme controls, crop/position
  editors, stickers or clip-art, ornament or texture on a guest's photo, a host-entered value
  inside a look, locked or teaser looks on Free, calling keepsake styles "frames", tying the five styles to the
  five-photo allowance, anything themed inside or under a QR plate, and a keepsake that crops the
  guest's photo or puts the brandmark on it.
- For keepsake actions *(2026-12-08)*: a control labelled Share or Save that only opens the picker,
  a download labelled Share, and advice to open the page in another browser (the guest would
  become a new guest without their photos).
- For the join code: a plausible-looking placeholder code, a code inside the QR quiet zone, a
  message that tells a wrong code from an expired one, and event theming on `/join`.
- For Full Sets:
  - any locked, greyed, teaser or progress state before five;
  - a Full Set built from four photos or with a gap filled;
  - a theme image the size or shape of a capture;
  - a per-photo or content-aware crop focus;
  - "unlock", "complete" or "5/5" copy;
  - showing all ten styles in one list.
