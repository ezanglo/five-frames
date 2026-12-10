# FiveFrames — Architecture

Companion to [docs/product.md](./product.md), which remains the authoritative product specification.
This document covers **how** the product is built. It does not restate product requirements.

Status: **approved baseline** — five-photo, no-video MVP. Ready for implementation.
Last updated: 2026-10-11 (Slice 24 as built: table-number cards at 5 × 7 in, ZIP-only download,
signage text as relative path data — §7c. Earlier the same day: operator support access, decision D27, planned as Slice 27: one
event-access check with per-function roles, operators running any event through the host's own
pages, an append-only `support_actions` log shown to the host, display derivatives only — §4,
§5b, §7a, §7f, §8b, §10, §11, §13. Earlier the same day: plans, decision D24: a plan registry (`lib/plans/`), `events.plan` set
by activation from what was bought, Free as a third `activateEvent` source behind a
once-per-account claim, per-plan cap and hosted access stamped at activation, an append-only
operator capacity-override log, time sections in the revealed gallery, table-number cards, and
Send to Google Drive designed but deferred to the first update — §4, §5a, §6a, §7c, §7d, §7e, §8c,
§8b, §11, §13). Earlier: 2026-10-01 (Slice 18, decision D21: live host-dashboard updates over the app's own
server-mediated SSE route, with polling kept as the fallback, and no browser Supabase client — §9,
§10; the public demo shows both keepsake families with the shared templates — §6b. Earlier:
2026-09-30, Full Set keepsakes, decision D20: a second keepsake family of five
styles in the same registry and renderer; the server derives a session's five eligible captures
in `(committed_at, slot_index)` order; deterministic geometric cover crops; one family canvas
chosen by design; still on demand and never persisted — §7b, §10, §11, §13. Earlier the same day:
Event Theme & Keepsakes, decision D19: theme config on `events`, a
private theme image store (now R2's `theme/` prefix, §7h), keepsakes rendered on demand from a closed five-style registry and
never persisted (replacing share cards and `share_path`), themed signage with a placeholder-QR
Draft preview — §4, §7a–§7c, §10. Slices 15–17 (§7a–§7c) are implemented. Earlier: Slice 12 lifecycle automation and retention, D18.)

---

## 1. Overview

A single Next.js application on Vercel, backed by Supabase (Postgres, host auth, object storage).
PayMongo handles payment. **There is no video pipeline and no video service**: the MVP is photos
only, and per [product.md §18](./product.md) the architecture reserves nothing for a future video
feature.

```
                    ┌──────────────────────────────┐
  Guest (mobile web)│                              │ Host (web dashboard)
        │           │   Next.js 16 on Vercel       │        │
        │           │   ├─ Server Components       │        │
        └──────────▶│   ├─ Server Actions          │◀───────┘
                    │   ├─ Route Handlers (webhooks)│
                    │   └─ Data Access Layer (DAL) │
                    └───────────────┬──────────────┘
                                    │
                                    ▼
                    ┌───────────────────────────────┐
                    │ Supabase (ap-southeast-1)     │
                    │ ├─ Postgres (source of truth) │
                    │ └─ Auth     (hosts only)      │
                    └───────────────────────────────┘

                    ┌───────────────────────────────┐
                    │ Cloudflare R2 (APAC, private) │
                    │ └─ captures/, theme/ (media)  │
                    └───────────────────────────────┘
                                    ▲
                                    │  direct browser upload
                                    │  (presigned PUT, one key —
   Guest browser ───────────────────┘   never proxied through Vercel)

   PayMongo ── Checkout Session ──▶ host browser
   PayMongo ── signed webhook ────▶ /api/webhooks/paymongo ──▶ activate event
```

**One application, not microservices.** The product is a single coherent workload with modest
traffic concentrated into event-day bursts. Splitting it would add operational surface without
solving any requirement in the spec.

---

## 2. Stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js 16.3.4 (App Router), React 19 | Already scaffolded |
| Language | TypeScript, strict | Already configured |
| UI | Tailwind v4, shadcn/ui (`base-nova`), Base UI, lucide | Already scaffolded |
| Hosting | Vercel | Spec preference; Cron and webhook endpoints included |
| Database | Supabase Postgres, region `ap-southeast-1` | Provisioned (Slice 1): `five-frames-dev` |
| Host auth | Supabase Auth (email + password, magic link) | Email + password live (Slice 1); magic link not yet wired up |
| Auth emails | Supabase Auth through Resend SMTP; React Email templates in `emails/` (D36) | Confirmation, reset and password-changed templates in the repo, pasted into the dashboard ([runbook](runbooks/auth-emails.md)) |
| Guest identity | Own signed httpOnly cookie + `guest_sessions` row | Built — Slice 2 |
| Photo storage | Cloudflare R2, one private bucket per environment (`captures/`, `theme/` prefixes) | Built — Slice 25 (D26, §7h). Replaced Supabase Storage (Slice 2) |
| Payment | PayMongo Checkout Sessions + signed webhooks | Built — Slice 8 (provider path only; manual is Slice 9) |
| Image derivatives | `sharp` in server routes | Built — Slice 2 (display + thumbnail on commit); also normalizes the theme image (D19, planned) |
| Composed images (keepsakes) | `next/og` `ImageResponse` (Satori + resvg), then `sharp` → JPEG | Built — Slice 16: both keepsake families (D19, D20); the Slice 10 share card is retired |
| Signage | Self-contained SVG strings + `qrcode` | Built — Slice 8; theming and Draft preview planned (D19) |
| Scheduled work | Vercel Cron | Built — Slice 12 (`GET /api/cron/lifecycle`, daily, `vercel.json`) |
| Tests | Vitest (unit + integration against real Postgres) | Installed and in use since Slice 1 |

Remaining rows not yet built are provisioned/installed in the slice that first needs them.

---

## 3. Application structure

```
app/
  (host)/                 Host dashboard — Supabase Auth session required
                          (events/[eventId]/live: the dashboard's SSE signal, §9)
  (operator)/             Operator Console — Supabase Auth session + operator grant required (§5a)
  (guest)/e/[token]/      Guest capture — event token in path, guest cookie for session;
                          keepsake route lives under it (§7b)
  (gallery)/g/[token]/    Gallery viewer — gallery token in path. Both token pages also answer
                          at /<e|g>/<slug>/<token> and serve preview-image (§5, D28)
  (demo)/demo/            Public pre-purchase demo — client-only, no DAL calls (§6b, D14)
  api/
    webhooks/paymongo/    Signed webhook → activation
    cron/lifecycle/       Vercel Cron target — reservation sweep + permanent deletion (D18)
lib/
  db/                     Schema types, query helpers
  dal/                    Data Access Layer — the ONLY place that touches the database
                          (lifecycle.ts: system-authoritative, no ownership predicate, D18)
  auth/                   Host session, guest session, operator authorization, token verification
  storage/                The one R2 client: presign GET/PUT, get/put, list, delete by prefix (D26)
  media/                  Capture/theme storage paths on top of storage/, derivatives, signage, QR
  theme/                  Curated accent registry + deriveAccentRoles (contrast safeguard) (D19)
  keepsakes/              The keepsake registry (two families of five styles) and its JSX
                          templates, shared by the server renderer and browser previews;
                          replaces media/share-card (D19, D20)
proxy.ts                  (if needed) — Next 16 renamed middleware to Proxy
supabase/migrations/      SQL migrations, source of truth for schema
```

### Server/client boundary

- **Everything authoritative runs on the server.** Client components handle camera pickers,
  upload progress, and optimistic UI only.
- **The browser never holds a Supabase client.** No Supabase key of any kind is shipped to the
  browser, and no browser ever queries Postgres or uses Supabase Auth. All data access goes
  through the DAL on the server. See §5 for why, and §10 for exactly which credential does what.
- **The one exception is the storage upload itself**, and it is narrow: the browser uploads bytes
  directly to R2 using a short-lived presigned PUT the server issued for one specific object key
  (§7h). That is a capability handed out per upload, not a client library and not
  database access.
- Mutations use Server Actions; webhooks and cron use Route Handlers.
- Next 16 async APIs: `cookies()`, `headers()`, and route `params` are awaited.

### Caching

Cache Components (`cacheComponents: true`) is **not** enabled for MVP. Nearly every surface in
this product is request-authoritative — frame counts, event state, moderation status — and a
stale render is a correctness bug, not a performance win. Marketing pages can be cached later
if they justify it.

---

## 4. Data model

Schema lives in `supabase/migrations/`. The shape that matters architecturally:

- **`hosts`** — mirrors Supabase Auth users. `free_event_claimed_at`, `free_event_id`: the
  account's one Free event, claimed atomically (§8c, D24). `free_event_id` has no foreign key on
  purpose, so deleting that event can never hand the Free event back.
- **`operators`** — internal grant table, not a role platform (§5a, D15). `user_id` references
  the same `auth.users` a host session is issued against; a row's mere existence is the
  authorization.
- **`events`** — owner, name, date, timezone, host message, lifecycle timestamps, config
  (reveal mode, visibility, sharing enabled, `gallery_layout` — §7d, D22), theme (`theme_image_path`, `accent_color`,
  `hashtag` — §7a, D19), `event_token`, `gallery_token`,
  `activated_at`, `capture_opened_at`, `capture_closed_at`, `safety_net_closes_at`,
  `hosted_until`, `grace_until`, `media_deleted_at` (Slice 12, D18 — the durable "permanent
  deletion actually completed" marker, distinct from `grace_until` merely having elapsed),
  `guest_session_cap`, `guest_session_count` (§6a, D13), `plan` (§8c, D24; null until chosen
  in Draft, fixed by activation), `gallery_time_sections` (§7d, default true).
- **`capacity_overrides`** — append-only log of operator capacity overrides (§6a, D24): event,
  previous and new cap, reason, operator, time. Never updated or deleted by the application.
- **`support_actions`** — append-only log of operator support access (§5b, D27): event,
  operator, action key, old and new value, time. Planned, Slice 27.
- **`guest_sessions`** — `event_id`, display name, created/last-seen. One row per browser
  session per event.
- **`captures`** — `guest_session_id`, `event_id`, `slot_index` (0–4), `reserve_key`, `status`,
  `message`, storage keys, `display_width`/`display_height` (the display derivative's size, §7d),
  moderation flags (`hidden_at`, `deleted_at`, `favorited_at`), `committed_at`. There is no `kind` column: every capture is a photo. `committed_at` is written
  once, when the row becomes `committed`, and never rewritten; with `slot_index` it gives a
  session's committed captures a total, stable order (Full Set photo order, §7b). `share_path` (Slice 10's
  share-card cache) is **retired** by D19: keepsakes are not persisted, so nothing replaces it
  (§7b). No code reads or writes it; its drop migration waits on a deployment order (§7b
  "Migration from share cards").
- **`payments`** — one row per event, source-agnostic (§8, D16). Not yet built (Slice 7/8 land
  it), so it is designed to carry provider and manual payment together from the start rather than
  retrofitted:
  - `source` — `'provider' | 'manual'`.
  - `plan` — `'intimate' | 'celebration'`: what this payment bought (§8c, D24). Set when the
    row is created and never changed. Activation copies it to `events.plan`. There is never a
    `'free'` payment row. Nullable only for rows older code may still create; a null reads as
    Premium (`planForPayment`). NOT NULL is a deployment-order follow-up (§8c "As built").
  - Provider fields (nullable, `source = 'provider'` only): PayMongo checkout session id,
    amounts, fee breakdown, provider status, webhook delivery id (idempotency).
  - Manual fields (nullable, `source = 'manual'` only): `manual_method`
    (`'cash' | 'bank_transfer' | 'other'`), `amount`, `currency`, `paid_at`, `confirmed_at`,
    `confirmed_by` (references `operators.user_id`), `reference_note` (product.md §7.2.1).
  - Refund fields (either source): `refunded_at`, `refunded_by` (references `operators.user_id`
    for a manual refund; null for a provider refund executed through PayMongo's own dashboard),
    `refund_note`.
  - The row itself **is** the audit record product.md §7.2.1 and invariant 13 require — no
    separate audit-log table. Console page views aren't logged; only the mutations (confirm,
    refund) need a durable trace, and `confirmed_by`/`refunded_by` plus their timestamps
    already provide it. Support access (§5b) is the exception: it logs photo views too.

### Lifecycle state is derived, not stored as a mutable enum

Event state is computed from timestamps (`activated_at`, `capture_opened_at`,
`capture_closed_at`, `safety_net_closes_at`, `hosted_until`, `grace_until`) rather than kept
in a status column that a cron job must remember to update. The safety-net close is therefore
correct **the instant it elapses**, even if no job has run. Cron (Slice 12, D18) is never
load-bearing for lifecycle-state derivation or authorization — it exists only for the one
genuinely irreversible side effect nothing else triggers (permanent deletion of an event's media
once its grace period has elapsed) plus a cosmetic global reservation-TTL sweep. There is no
outbound email/SMS in this codebase; the required advance-expiry warning is in-product only (see
D18's recorded launch prerequisite).

---

## 5. Identity and authorization

### Hosts

Supabase Auth. Every DAL function that touches an event takes the authenticated host id and
scopes the query by ownership. There is no code path that loads an event for a host without
an ownership predicate (product invariant 9). Support access (§5b, planned) moves selected
functions to a role check that also admits operators; owner-only functions keep this predicate.

### Guests

A guest session is an **httpOnly, Secure, SameSite=Lax signed cookie** scoped to one event,
carrying the `guest_session_id`, backed by a `guest_sessions` row. Supabase anonymous auth was
rejected: it would fill the auth schema with one throwaway user per guest per event, and it
provides nothing we need. Guests never query Postgres and never use Supabase Auth — every read
and write of their data is mediated by the DAL. Their only direct contact with storage is
uploading bytes to R2, and only under a server-issued presigned PUT scoped to a single object key
(§7).

**Consequence:** guests are not Postgres roles, so **RLS cannot express guest permissions.**
Authorization lives in the DAL. See §10 for what RLS does and does not protect here — the
honest answer matters, and it is narrower than "RLS is our backstop".

### Link tokens

`event_token` and `gallery_token` are 128 bits of CSPRNG randomness, base62-encoded, unique-indexed.
Rotation replaces the token, which immediately invalidates the old URL. Possession of the gallery
token is the credential for "anyone with the link" visibility; it grants nothing when visibility
is "only me" or the gallery is unrevealed.

**Link shape (D28).** A shared link reads `/e/<slug>/<token>` or `/g/<slug>/<token>`, where the
slug is the event name as lowercase ASCII words (`lib/events/links.ts`). The slug is decoration:
a `next.config.ts` rewrite drops it, and only the token is looked up, so a renamed event's old
links keep working and a wrong slug opens nothing it shouldn't. The bare `/e/<token>` and
`/g/<token>` forms stay valid forever. QR codes (on-screen and signage) keep encoding the bare
path, which is shorter and so a less dense code. The rewrite matches a 22-character base64url
token only, so no fixed child route of a token page may be 22 characters long.

**Link previews (D28).** Both token pages set noindex metadata with the event name and point
`og:image` at `/<e|g>/<token>/preview-image`, a 1200 × 630 JPEG rendered on request
(`lib/media/link-preview.tsx`) and never stored. It shows the event name, date and FiveFrames
mark, over the theme image only where that link's own page may show it: the guest rule for the
capture link, and a gallery granted to link holders for the gallery link (criterion 43). Before
reveal or under "only me" it is the plain night card. It never shows a capture. The image URL
carries a key that changes when the image or that permission changes, so a chat app re-fetching
the page picks up the new image. The response is `no-store`. Chat apps keep their own copies of
a preview, which a later rotation or revoke can't recall.

**Join code (D32) — built 2026-12-09.** A six-character shortcut to the capture link for phones
that can't scan (product.md §8.1, criteria 105–109).
- `events.join_code` holds the code ungrouped (`K7QM4X`) from a 31-symbol alphabet with no 0/O,
  1/I/L. Pages and signage show it grouped (`K7Q-M4X`, `lib/join-code/code.ts`).
- The column belongs to the trigger `events_sync_join_code`. A new `event_token` mints a new
  code, a cleared token clears it, and any other write to the column is undone. Activation,
  rotation, revocation, refunds and support access write the token by different paths. Tying
  the code to the column means none of them can leave a stale code. `generate_join_code()` draws
  each symbol from a CSPRNG byte with rejection sampling, and a unique index backs the existence
  check.
- `/join` is a plain HTML form posting to a server action (`app/(guest)/join/`), so it works
  without client JavaScript. The action calls `resolve_join_code(code, client_key,
  cookie_hashes)`, which does the limit check, the lookup and the failure count in one call:
  - The limit is 40 wrong codes per network per 10 minutes. Only failures count. The network key
    is an HMAC of the client IP under `GUEST_SESSION_SECRET` with its own label
    (`lib/join-code/client-key.ts`), and no raw IP is stored. The lifecycle cron prunes counters
    older than a day.
  - Success redirects to the bare `/e/<token>`, the QR's destination, where the capture page
    runs every check the link does. A wrong, old, expired or closed-for-good code is one outcome
    with one message.
  - Closed for good means the automatic close (`safety_net_closes_at`) or `hosted_until` has
    passed. After that a code resolves only if the browser sent a guest cookie for that event. The
    SQL recomputes the cookie name, `ff_gs_` plus the first 16 hex characters of sha256(token),
    so `lib/auth/guest-session-token.ts` and the function must change together. A host's own
    close isn't final, and the code still leads to the calm closed page.
- Signage draws the line "Can't scan? Go to **fiveframes.app/join** · **K7Q-M4X**" through the
  layout model (`joinLine` in `lib/media/signage-layout.ts`), under the scan copy on every
  format. The live code comes with the live QR from the same event (`liveSignageQr`). Previews
  get the muted placeholder `•••-•••`. To make room, the QR plate is smaller on the QR format
  (336 → 300 units), the poster (540 → 500) and the table-number card (160 → 144). Every quiet
  zone, safe-area and real-decoder test still passes.
- Host pages show it with Copy (`components/ff/join-code.tsx`): the event page's Share card,
  Create · Share and Settings → Links. Support access sees it like the link. Free shows it too.

### 5a. Operators

product.md §5/§5.1 adds a third identity: an internal FiveFrames operator, authorized to inspect
operational state across all events and confirm manual payments/refunds through the Operator
Console. See decision D15 for the full reasoning; this section states the resulting shape.

**Operators authenticate through the same Supabase Auth used for hosts** — there is no separate
credential system. What makes an account an operator is a row in a small `operators` table
(`user_id` referencing `auth.users`), checked server-side; nothing about signing in as a host
implies operator status, and nothing about being an operator implies a `hosts` row exists for
that account. A single person can hold both roles (e.g. the founder), but the two are checked
independently — `lib/dal/operators.ts` exposes a `requireOperator()` used by every Console route
and mutation, structurally parallel to how `lib/dal/events.ts` already scopes every host query by
ownership. There is no session claim, JWT custom claim, or client-supplied flag that asserts
operator status — it is always a fresh DAL read of the `operators` table for the authenticated
user id, the same discipline §5/§10 already apply to host ownership.

**Becoming an operator is an explicit, out-of-band grant, not a workflow inside the product.**
FiveFrames expects one or a very small number of operators at launch (product.md §19). Rather than
building operator management UI — which would be exactly the "general RBAC/organization-management
product" product.md explicitly excludes — granting operator status is a small authenticated script
(`pnpm ops:grant-operator <email>`), parallel to the existing `scripts/activate-event-dev.ts`
pattern: checked into the repo, reviewable, and runnable only by whoever already holds the
service-role credential (the same trust boundary as running a migration). This satisfies "don't
normalize direct database editing as the ordinary privilege-management workflow" without building
an admin UI that MVP does not need. If operator headcount grows materially post-launch, a real
management UI is a future, separately-decided addition — not something this architecture reserves
space for now.

**Ownership-conflict check.** product.md is explicit that an operator cannot confirm a manual
payment, record a refund, or override guest capacity (§6a) for an event they themselves own. Because operators and hosts share the same
underlying `auth.users` identity, this is a single equality check in the DAL mutation:
`event.host_id !== operatorUserId`, refused otherwise. No separate "conflict of interest" table or
flag is needed — the check is structural, not a policy that must be remembered.

**RLS treatment matches hosts and guests:** deny-all, bypassed entirely by the service-role key the
DAL uses (§10). The `operators` table carries no data an anon key should ever reach either way.

### 5b. Operator support access (D27) — built, Slice 27

product.md §5.1.3. Built in Slice 27 (2026-10-11), migration
`20261011040000_support_access.sql`. "As built" at the end of this section records the details.

**One event-access check.** `lib/dal/event-access.ts` (server-only):

```ts
type EventRole = 'owner' | 'support'            // 'cohost' joins with §7f
getEventAccess(userId, eventId): Promise<{ event, role: EventRole } | null>
//   owner   — events.host_id = userId (wins on an operator's own event)
//   support — a fresh operators row for userId (requireOperator's read), any event
//   null    — anything else; callers treat it as not found
```

- **Each DAL function admits roles explicitly.** A function on product.md §5.1.3's "can" list
  takes `userId`, calls `getEventAccess` and refuses any role it doesn't name. Functions on the
  "can't" list (plan, checkout, refund request, event deletion, capture delete and favorite,
  Drive export, co-hosts) keep their `host_id = hostId` predicate
  and are not migrated. They stay unreachable to support because nobody changed them.
- **No blanket predicate.** There is never an `or operator` added to an existing query. Moving a
  function to `getEventAccess` is a deliberate, reviewed change, one function at a time.
- **Pages are the host's own.** Support access reuses the host event routes and components,
  not a fork in `(operator)`. The host group's gate admits an operator on event routes only (not
  the host's event list, account or Share/checkout step). The Console's event page links in. Every
  page shows a support banner naming the host. The slice settles the exact gate after reading
  the host layout and the Next 16 docs.
- **Live dashboard (D21).** The SSE route's ownership re-read becomes `getEventAccess`, admitting
  `support`.

**The log.** Same shape and guarantees as `capacity_overrides` (§6a):

```sql
create table public.support_actions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  operator_id uuid not null references public.operators (user_id),
  action text not null,            -- closed set of keys, e.g. 'capture_opened', 'photos_viewed'
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);
revoke update, delete on public.support_actions from anon, authenticated, service_role;
```

- **A change and its entry commit together.** Each support-capable mutation runs as one SQL
  function (or one allowlisted patch function for event settings) that checks the operator,
  applies the change and inserts the entry in a single transaction, as
  `override_guest_capacity` does. Never "update, then log" as two DAL calls: a failed second
  call would leave an unlogged change.
- **Photo views.** The support moderation view's DAL function logs `photos_viewed` before it
  signs anything: at most one entry per operator, event and 30 minutes, so live dashboard
  refreshes don't flood the log. Its grid uses **display derivatives only**.
- **Original downloads and keepsakes (D30).** Support's original link is the same-origin route
  `GET /events/[eventId]/photos/[captureId]/original` (`getOriginalDownloadUrl`), which logs
  `original_downloaded` and then redirects to the signed URL, so nothing is pre-signed for
  support. `listOriginalDownloadUrlsForEventHost` logs `originals_zip_downloaded` once per part
  before signing it. `makeHostFullSetKeepsake` logs `keepsake_made` before rendering, one per
  operator, event and guest session per 30 minutes (the SQL dedupes, like photo views).
- **Host-facing list.** The host's event page reads the event's entries and renders each through
  a label map ("Opened capture", "Viewed photos"), never the raw key, and never the operator's
  identity. The Console's event page shows the same entries with the operator's email.
- **Datetimes.** A support change to the event date or reveal time goes through
  `lib/events/timezone.ts` exactly as the host's does. The log stores the UTC values.

**As built (Slice 27).**
- `lib/dal/event-access.ts` (`getEventAccess`, `getEventAccessFor`) and
  `lib/auth/event-session.ts` (`requireEventAccess(eventId, roles)`, the page gate). The host
  group layout still only requires a signed-in user. Each event page calls `requireEventAccess`,
  and a role it doesn't admit is not found, like another host's event.
- **Admit owner and support:** `changeEventSettings` (Settings saves and Reveal gallery),
  `openCapture`, `closeCapture`, the four link rotate/revoke functions, the theme image's begin,
  commit and remove, `getEventThemeForHost`, `getEventCaptureStats`,
  `listCapturesForEventHost`, `moderateCapture` (support: hide and unhide only), the three
  signage reads, `getDashboardVersion`, `listSupportActionsForEvent`, and from D30
  `getOriginalDownloadUrl`, `listOriginalDownloadUrlsForEventHost`, `listHostFullSets` and
  `makeHostFullSetKeepsake` (each logged for support).
- **Owner-only, unchanged:** `updateEventConfig` (the Create wizard), `setEventPlan`,
  `activateFreeEvent`, `startProviderCheckout`, `getLatestPaymentForEvent`, the setup (Share)
  and checkout pages.
- **SQL.** `support_update_event(operator, event, action, patch)` maps each action key to a
  closed column list and refuses any other column. One `update` writes back only those columns,
  and the entry records only the keys whose value changed (a no-op save writes no entry). Link
  tokens are logged only as whether a link existed (`true`/`false`), never the token.
  `support_set_capture_hidden` changes only `hidden_at`. `log_support_access` writes
  `photos_viewed` (deduplicated under the event row lock, so concurrent loads write one) and
  `signage_downloaded`. Signage downloads are logged because invariant 13 covers every action,
  not only changes. All three refuse a non-operator (`not_operator`) and the operator's own event
  (`owns_event`), with errcode `P0007`.
- **Display derivatives only.** Support's photo list signs `thumbnail_path` and nothing else. A
  capture without a thumbnail is left out rather than signed from its original, and
  `downloadUrl` is null.
- **Pages.** Every `(manage)` page shows `SupportBanner` with the host's email, and the
  breadcrumb leads back to the Console. The guest-screen preview is an iframe inside the Look
  page, so it carries no banner of its own. Support sees no payment state, plan choice,
  activation link, favorite, delete, original download or Download all.
- **Second factor.** Not built. Supabase Auth MFA for operator accounts is a recommended
  pre-launch follow-up (D27, progress.md), not part of this slice.

---

## 6. The frame-limit mechanism

This is the load-bearing piece of the product. Product invariants 1–5 all resolve here.
The allowance is **exactly five photos per guest session** — one kind of capture, five slots.

### Reserve → upload → commit

1. **Reserve.** The client generates a `reserve_key` *before* it issues the request (see below),
   then the server, in one transaction, takes a row lock on the `guest_sessions` row, re-checks
   that the event is paid/active/capture-open, and inserts a `captures` row with
   `status='pending'` and the lowest free `slot_index`. It returns the capture id and a signed
   upload target.
2. **Upload.** The browser uploads **directly** to R2 (presigned PUT, §7). Nothing streams through Vercel.
3. **Commit.** The server verifies the object actually exists and is a valid image, then sets
   `status='committed'`.

Statuses are `pending`, `committed`, and `expired`. There is no processing state, because there
is no transcoding: a photo is safely accepted the moment the upload is verified.

### Idempotency starts before the first reserve, not at commit

This is the subtle part, and the earlier draft of this document got it wrong. If the server
minted the idempotency key *during* reserve, two concurrent reserve requests from one
double-tapped confirm button would each mint a key, each take a lock in turn, and each claim a
**different** slot — consuming two of the guest's five frames for one intended photo. Invariant
1 would hold (never more than five) while invariant 3 quietly broke.

So the **client generates a `reserve_key` (a UUID) at the moment the guest taps confirm**, before
any network request. Reserve is then idempotent at the database:

```sql
CREATE UNIQUE INDEX captures_reserve_key_unique
  ON captures (guest_session_id, reserve_key);
```

Insert is `ON CONFLICT (guest_session_id, reserve_key) DO NOTHING`; on conflict the server
re-reads and returns the existing row.

#### What a `reserve_key` means, exactly

**One `reserve_key` identifies one capture attempt, and maps to at most one `captures` row for
its lifetime.** Precisely:

- It is created and persisted **before the first network request** for that attempt — persisted,
  not held in memory, so it survives a reload or a backgrounded browser mid-attempt.
- Every duplicate confirm action and every retry belonging to that same attempt **reuses the same
  key.** A double tap, an automatic retry after a timeout, and a manual "try again" on the same
  chosen photo are all the same attempt.
- A **different photo is a different attempt** and gets a fresh key.
- The client discards the key once the attempt reaches a terminal state (committed, or lapsed per
  below). It is never reused afterwards.

#### When the same `reserve_key` returns

The reservation may already have lapsed by the time a retry arrives, so the answer has to be
defined rather than left to chance. On reserve, the server keys off the existing row's status:

| Existing row | Response |
|---|---|
| `pending` | Return that same row — same slot, same upload target. A pure idempotent no-op. |
| `committed` | Return the committed capture as success. Covers the case where the server committed but the response never reached the client. |
| `expired` | **Terminal for this key.** The server does not revive the row, does not move it to a different slot, and never allocates a second slot under the same key. It tells the client the attempt lapsed; the client starts a fresh attempt with a **new** key. |

An expired row keeps its `slot_index` value but falls outside the partial unique index below, so
it no longer occupies the slot — a fresh attempt is free to take that same index. The row is
retained as a record of the lapsed attempt, not as a claim on a frame.

Commit follows the same rule: committing an `expired` capture is **refused**, because that row's
slot was already released and honouring it would either exceed the allowance or resurrect a freed
slot. Committing an already-`committed` capture is an idempotent success.

The guest loses nothing when an attempt lapses — the released slot is free, so the fresh attempt
takes one and the net consumption is still exactly one frame per photo. Making `expired` terminal
keeps the rule simple enough to hold under concurrency: a key maps to one row, a row owns one
slot, and neither ever moves.

A genuinely new photo carries a new key and correctly takes a new slot.

### The constraint that bounds the allowance

```sql
ALTER TABLE captures ADD CONSTRAINT captures_slot_range
  CHECK (slot_index BETWEEN 0 AND 4);

CREATE UNIQUE INDEX captures_slot_unique
  ON captures (guest_session_id, slot_index)
  WHERE status IN ('pending', 'committed');
```

A guest session cannot hold more than five live captures because there are only five legal slot
indices and each can be occupied once. **The limit is a database constraint, not application
logic** — it holds under concurrency and racing requests without depending on correct code paths
(invariants 1, 5). The row lock picks the lowest free slot; the unique index is the backstop that
makes a lost race fail loudly rather than over-allocate, and the transaction retries with the next
free slot.

Together: the unique slot index bounds the allowance, and the unique reserve key ensures one
guest intention consumes exactly one slot (invariant 3).

### Freeing a frame

A slot is released only when the system never safely accepted the media (invariants 2, 4):

- **Abandoned or failed upload** — `pending` rows past a TTL (~30 min) move to `expired`.
  Swept by cron, and also evaluated lazily on the next reserve for the same session so a guest
  is never blocked waiting on a job.

Host moderation (`hidden_at`, `deleted_at`) **never** changes `status` and therefore never
returns a frame. There is no guest-initiated path to any of these transitions.

---

## 6a. Event capacity enforcement

[product.md §9.5](./product.md#9-frames-commitment-and-limits) adds a second, independent limit:
the number of guest sessions that may join one event. Since D24 it comes from the event's plan:
**10 / 100 / 300** for Free / Standard / Premium (launch hypotheses, not product invariants
like the five-frame allowance). Activation stamps the plan's cap onto `guest_session_cap` (§8c),
and an operator override can raise it afterwards (below). It does not touch the per-session frame
mechanism in §6 at all.

**Decision (D13): an atomic counter on the `events` row, guarded in the same statement that
increments it — not a count-then-insert check, and not a hardcoded constant.**

```sql
ALTER TABLE events
  ADD COLUMN guest_session_cap integer NOT NULL DEFAULT 250,
  ADD COLUMN guest_session_count integer NOT NULL DEFAULT 0;
```

`guest_session_cap` is a plain column, not a `CHECK` constant — the launch value (250) lives in
one place the product can revise without a schema change, unlike the five-frame allowance, which
is deliberately hardcoded (§12.12) because it *is* a permanent invariant. Making the cap a column
rather than a code constant also means a future per-event override costs nothing structurally,
even though nothing in the product spec asks for that yet.

Joining reuses the exact concurrency pattern already accepted for frames (D5/D6): a single atomic
`UPDATE` acts as the row lock and the guard together, so two simultaneous joins racing the last
slot cannot both succeed — the same class of bug D6's decision log describes for a
count-then-insert frame reservation applies identically here.

```sql
UPDATE events
  SET guest_session_count = guest_session_count + 1
  WHERE id = $event_id AND guest_session_count < guest_session_cap
  RETURNING guest_session_count;
-- zero rows returned ⇒ at capacity; the guest_sessions insert is skipped entirely.
```

The `guest_sessions` insert happens in the same transaction, only after this `UPDATE` returns a
row. A guest who fails to join because the event is at capacity never gets a session row, so
nothing needs to be rolled back or reconciled.

**Reaching the cap only affects new joins.** It never touches `captures`, never revokes an
already-issued `guest_sessions` row, and is invisible to every guest already admitted — they keep
their full five-frame allowance exactly as before. A guest who fails the capacity check sees the
calm "this event is currently full" state (product.md §9.5, §13), not an error.

**Host visibility:** the dashboard (§11.2) reads `guest_session_count` /`guest_session_cap`
alongside the existing session/photo counts it already shows — no new query shape, just two more
columns on a row it already loads. `guest_session_cap` is part of the D21 dashboard version, so
an override reaches an open dashboard like any other change.

**The column default (250) is never what a live event uses.** Joining requires an activated
event, and activation always writes the plan's cap. The default only covers drafts.

### Operator capacity override (D24)

product.md §9.5: any plan, raise-only, with a required reason and a permanent log entry, never
on the operator's own event. One SQL function does the check, the raise and the log in one
transaction. The `FOR UPDATE` lock serializes concurrent overrides with each other and with joins
on the same row, so every log entry's `previous_cap` is the cap it actually replaced:

```sql
create table public.capacity_overrides (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  previous_cap int not null,
  new_cap int not null check (new_cap > previous_cap),
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  operator_id uuid not null references public.operators (user_id),
  created_at timestamptz not null default now()
);
revoke update, delete on public.capacity_overrides from anon, authenticated, service_role;

-- override_guest_capacity(p_event_id, p_operator_id, p_new_cap, p_reason):
--   select host_id, guest_session_cap, activated_at ... for update;
--   refuse: not found · not activated · host_id = p_operator_id · p_new_cap <= current
--           · p_new_cap > 5000 · blank reason
--   update events set guest_session_cap = p_new_cap; insert the log row; return it.
```

- **Append-only is enforced by grants, not convention.** The DAL's service role can insert but
  can't update or delete a log row. Foreign-key cascades run as the table owner, so deleting a
  host account still removes its events' entries. An integration test proves both.
- **The DAL also checks first.** `overrideGuestCapacity` runs `requireOperator()` and the
  `event.host_id !== operatorUserId` check before the RPC, the same way confirm and refund do
  (CLAUDE.md). The SQL refusal is the second layer, not the only one.
- **5,000 is a typo guard** ("3000" for "300"), not a product limit. Anything above it needs a
  code change.
- **Refund, then re-activation, resets the cap to the plan default.** The log keeps the earlier
  overrides, and the operator re-applies one if it's still wanted. This is rare and visible in
  the history, so it isn't worth reconciling automatically.

**As built (Slice 22).** Migration `20261011020000_capacity_overrides.sql`, DAL
`lib/dal/capacity-overrides.ts` (operator-only, no host page imports it), the "Capacity" card on
the Console event page. Beyond the sketch above:
- The function also refuses a caller with no `operators` row and an overlong reason. Every
  refusal is `P0006` with the reason key as the message, which the DAL maps to an outcome.
- `created_at` is `clock_timestamp()`, taken after the row lock, not `now()`. Under `now()`, an
  override whose transaction started first but waited on the lock would sort before the one it
  queued behind, and the history would show the wrong `previous_cap` order.
- `truncate` is revoked from the service role along with `update` and `delete`. The browser
  roles get no grants on the table.
- The history's starting row reads the oldest entry's `previous_cap` (or the current cap when
  there are none), not today's registry, which may have changed since activation.

---

## 6b. Public pre-purchase demo

[product.md §7.1](./product.md#71-pre-purchase-demo) requires a demo that previews the capture
mechanic without ever creating a real event, issuing a real link, or opening an unbounded storage
path.

**Decision (D14): the demo is entirely client-side.** It is a static route
(`app/(demo)/demo/page.tsx`) that runs the five-frame interaction against sample images bundled
in the repo, or a photo the visitor picks from their own device held only as an in-memory
`ObjectURL` in the browser. **No network request in the demo path writes to Postgres or Storage.**
There is no `demo_sessions` table, no server action, no signed upload URL, and no token of any
kind minted for it.

**Reasoning:** every other way to satisfy "no real event, no real link, no unbounded storage"
still requires *some* server-side bookkeeping to keep demo state separate from real state —
a nullable `is_demo` flag on `events`, a separate short-lived table, a rate limiter on anonymous
uploads. All of that is surface the spec doesn't need: a demo that never talks to the server
can't leak into the real event lifecycle table (§4), can't be mistaken for a draft event, and
can't be abused for unbounded storage, because there is no storage path to abuse. This is the
simplest architecture that satisfies §7.1 outright rather than needing a policy to enforce it.
**Consequence:** the demo cannot demonstrate the gallery-reveal or host-moderation surfaces
against real persisted data — only the guest capture interaction and a locally-rendered sample
gallery. That is exactly the scope §7.1 asks for ("the core mechanic: capturing into five frames
and seeing the resulting gallery experience"), not a limitation to work around.

**Keepsakes in the demo (built in Slice 18, product.md §7.1 MVP-optional).** The demo renders
both keepsake families from the shared registry and templates in the browser (§7b "Previews"),
as two separate choices ("One photo" / "All five"), with one fixed sample look
(`lib/demo/keepsakes.ts`: a sample name, date and hashtag, a curated accent key and a bundled
theme illustration). "One photo" uses the visitor's latest kept demo shot (its in-memory object
URL, revoked by the demo's existing lifecycle) or a bundled sample. "All five" always uses the
five bundled samples, so it never becomes something to work toward. It is preview only: no
share or save, no export, no server render. D14 is unchanged: no server call, no keepsake route,
no theme upload, no signage, no QR. `lib/demo/route-isolation.test.ts` and
`lib/demo/keepsakes.test.tsx` enforce this.

---

## 7. Media handling

### Upload

Photos upload **directly from the browser to Cloudflare R2**, never proxied through Vercel
(spec §14, D26, §7h). Reserve returns a **presigned PUT for exactly the reserved object key**,
minted server-side with `@aws-sdk/s3-request-presigner`; the browser never holds an R2 credential.

**As built (Slice 25):**
- **One PUT, safely restartable, not resumable** (D26's first decision). The browser declares
  the file's type and size on reserve. The server refuses an unusable file (`unsupported_file`:
  not JPEG/PNG/WebP/HEIC/HEIF, empty, or over 50 MB) **before** touching a slot, then signs the
  type, the **exact byte length** and `Cache-Control` into the URL. R2 itself refuses a body of
  any other size or type, a missing signed header, or a different key (403). These are the
  upload-time limits the Supabase bucket settings used to enforce. The browser sends exactly the
  headers reserve returned, plus the file's own length.
- **Retry restarts the whole upload.** Each reserve under the same `reserve_key` returns the same
  row and a fresh URL for the same object, so a failed or interrupted upload is re-sent from byte
  zero into the same key, and a duplicated PUT just overwrites it. The frame is consumed only at
  commit, so a restart costs bandwidth, never a frame. Phone photos are a few MB. A 50 MB
  single PUT on a poor connection is the worst case, and no multipart resume was built for it.
  The Keep sequence's retry rules (`lib/capture/keep.ts`, NET-02) are unchanged.
- The page-load probe of a persisted reserve key passes no file and gets no URL (`upload: null`).
- **Lifetimes.** The upload URL lives 1 hour, longer than the 30-minute reservation. That is
  safe only because **commit is refused for a lapsed reservation** (§6). Such an upload lands as
  an orphaned object that no row points at. Nothing sweeps orphans during the event. D18
  permanent deletion removes them by deleting the event's whole `captures/{event_id}/` prefix
  after the rows' own paths. Upload authorization proves only "you may write these bytes to this
  key". It never implies the slot is still yours.
- Commit verifies the object with a HEAD request (exists, accepted type, size within the limit)
  before the frame is consumed. `captures.upload.integration.test.ts` runs the browser's exact
  request against real R2: a large photo, every refusal, a forged key, restart under one key, and
  a lapsed upload.

### Derivatives

- The original is stored untouched in a private bucket.
- **Display** and **thumbnail** derivatives are generated server-side with `sharp` after commit
  and written as separate objects. **The original is never modified** (invariant 10). Commit also
  records the display derivative's pixel size for gallery layouts (§7d).
- **Keepsakes** (§7b) are further derived outputs, rendered on demand from display derivatives
  (one for a Single-photo keepsake, five for a Full Set) and never stored. They replace Slice
  10's share cards. Never a mutation of the original.
- **HEIC/HEIF (measured in Slice 15, 2026-09-30; supersedes the earlier "accepted on upload"
  assumption):** raw HEIC/HEIF is **not supported in MVP** (product.md §14). The standard,
  deployment-compatible prebuilt `sharp` 0.35 / libvips 8.18 reads a HEIF header and decodes
  AV1-coded HEIF, but has no HEVC decoder, so a genuine iPhone HEIC
  (`test/fixtures/theme-sample.heic`) fails to decode. The Slice 2 real-iPhone pass that was
  recorded as "HEIC works" was in fact a JPEG: iOS Safari converted the photo it handed to the
  `accept="image/*"` picker (every committed capture in dev is JPEG/PNG). So directly supported
  raw formats are JPEG, PNG and static WebP; an iPhone photo works when the browser or platform
  delivers it already converted to JPEG, which isn't guaranteed on every platform. No client-side
  conversion or custom image stack is added for MVP. The theme image refuses HEIC/HEIF up front
  (§7a). The capture path still accepts a raw HEIC upload and then fails at derivative
  processing (commit fails, no frame consumed); an early rejection there is a tracked maintenance
  follow-up (docs/progress.md).

### Bulk download (D25)

"Download all" (product.md §11.2.3) builds ZIP parts in the host's browser. As built in Slice
26 (2026-10-11):
- **Parts:** `listOriginalDownloadUrlsForEventHost(hostId, eventId, partIndex)` returns one part:
  the committed, non-deleted originals (hidden included) in gallery order (`created_at`, then
  `id`, so the split is stable), sliced by `lib/media/zip-parts.ts` (500 per part), plus the
  event name and total. Owner only (D27 keeps it off support access). An out-of-range part is
  empty.
- **Fresh URLs per part:** only that part's originals are signed (10 minutes, as before), right
  before it starts. A long part can outlast them, so on a 403 the browser asks for the same part
  again and carries on, matched by capture id. A capture deleted since the part began is then
  left out.
- **Building the ZIP:** `client-zip` 2.x (MIT, no dependencies, stored entries, ZIP64 when
  needed, CRC-32 on the fly) in `lib/media/zip-download.ts`. Each original is fetched only as the
  ZIP reaches it, one at a time. A dropped request is retried once. An original that still can't
  be fetched errors the stream, so the part fails whole rather than producing a ZIP that's
  silently missing a photo. fflate (the table-number ZIP) writes no ZIP64 and can't hold a
  500 × 50 MB part. Names are `NNNN-<guest>.<ext>`, the 1-based gallery position across the
  event (`originalFilename`). The ZIP is `<event>-photos.zip`, or `…-part-2-of-3.zip`.
- **Writing it out:** feature-detected (`chooseZipWriter`):
  - **File System Access:** `showSaveFilePicker` is called first in the click, while it is still
    a user gesture, then the stream pipes into the file. A failure aborts the write.
  - **Service worker:** `public/zip-download/sw.js`, scoped to `/zip-download/` only. The page
    registers a one-time id with a `MessagePort`, then opens `/zip-download/<id>/<name>` in a
    hidden iframe. The worker answers that request once with an attachment and pulls chunks from
    the page one at a time, which gives backpressure. The page sends a keepalive message every
    5 s, because browsers stop an idle worker mid-download. If the worker doesn't answer within
    15 s, nothing has been fetched yet, and that part falls back.
  - **One by one:** `save-files.ts`, unchanged. The copy says the browser can't save a ZIP.
- **UI:** with up to 500 photos, "Download all" is one click and one ZIP. With more, it opens a
  list of parts, each with its own Download / Try again, one running at a time.
- **Copy and state:** copy follows the HOST-10 rule ("sent to your browser", never "saved").
  Nothing is stored server-side, and no new route returns media bytes, so the 4.5 MB function
  limit doesn't apply.
- **Tests:** `zip-download.test.ts` covers the part split and names, a fixture ZIP re-extracted
  byte-identical by the system `unzip`, a failed original failing the part, a dropped request,
  URL refresh and a mid-part deletion, ZIP64 records for a synthetic 4 GiB+ entry, and writer
  choice. The integration test zips real R2 originals. The service worker and the save picker
  run only in a real browser: HOST-10 in release-validation.md.

### Private delivery

No media is reachable at a stable public URL (invariant 8). Photos are served through short-lived
presigned R2 GET URLs, minted by the DAL only after an access check. The bucket has no public
access and no custom domain (§7h). Signed URL generation is the *result* of authorization, never a
substitute for it. A download URL carries `response-content-disposition: attachment` with an
RFC 5987 filename, because the HTML `download` attribute is ignored cross-origin.

---

## 7a. Event theme

product.md §10.1; decision D19. One theme per event, entirely optional. It is a few columns on
the row the app already loads, not a new entity.

### Representation

| Column | Meaning | Default / unset |
|---|---|---|
| `theme_image_path` | Path of the normalized theme image under R2's `theme/` prefix (§7h) | `null` → default no-image treatment |
| `accent_color` | A key into the curated registry in `lib/theme/` (e.g. `violet`) | `violet` |
| `hashtag` | Existing column; stored without `#` | `null` → omitted everywhere, with no gap left |

- **Accent colors are keys, not colors.** The registry maps each key to a human label (shown in UI,
  never the raw key) and a base color. `deriveAccentRoles(color)` computes the applied shades
  (text on light, text on dark, button fill + button text, tint). It is a pure function, and a unit
  test asserts every curated key clears WCAG AA against the surfaces it is used on. That test is
  the contrast safeguard (product.md §10.1). An unknown stored key renders as `violet`, so a
  palette change can never break a render. A free custom color (open design question) would add a
  validated column and reuse the same function; nothing is reserved for it now.
- **Hashtag** is validated in the DAL on every write: optional leading `#` stripped; letters
  (including accented), digits and underscore only; no spaces; at most 30 characters (a design
  pass may tune this bound, but it stays one server-side constant). Existing free-text values are
  normalized, or cleared if invalid, by the Slice 15 migration.
- **Guest screens get the accent as scoped CSS custom properties** set server-side on the guest
  shell from `deriveAccentRoles` output. Host chrome and the Operator Console never receive them.
  No host-entered string is ever interpolated into CSS.
- **What counts as a theme change for outputs:** image, accent, hashtag, plus the event name and
  date that outputs also show. Because nothing themed is persisted (§7b, §7c), no invalidation
  step exists. The next render reads the current row.

### Theme image storage and upload

- **Storage:** the `theme/` prefix of the private R2 bucket (§7h; until Slice 25, the Supabase
  `event-theme` bucket). The **15 MB** limit and the accepted types (`image/jpeg`, `image/png`,
  `image/webp`) are checked at *Begin* and then signed into the presigned PUT (exact length and
  type), so R2 refuses any other file at upload. Kept separate from `captures/` so theme media
  can never be mistaken for, counted with, or downloaded as a capture (product.md §10.1).
  `events.theme_image_path` stores the path without the prefix.
- **Layout:** flat, one folder per event: `{event_id}/{upload_id}.upload` (the raw upload, transient)
  and `{event_id}/{upload_id}.{jpg|png}` (the normalized image). `upload_id` is a server-generated
  UUID. The browser never chooses a path.
- **Flow (host-authenticated, ownership-scoped, only while settings are editable):**
  1. *Begin*: server action mints a presigned PUT for a fresh `…/{upload_id}.upload` path (§7h),
     with the declared type and size signed in. The browser sends the returned headers.
  2. *Commit*: the server verifies the object exists, then normalizes it with `sharp`. It refuses
     HEIC/HEIF from its header before decoding, then decodes, rejects anything with more than one
     frame/page (animated WebP/PNG) or over a ~40-megapixel decode cap, rejects a shortest edge
     under 600 px, auto-orients, strips all metadata (EXIF/GPS never reaches a guest), and
     resizes to a ≤ 2400 px long edge. Output is
     JPEG, or PNG only when the source has transparency.
  3. *Swap*: one ownership-predicated `UPDATE events SET theme_image_path = $new`.
  4. *Prune*: list the event's folder and delete every object other than the current
     `theme_image_path`. This includes the raw upload and any previous image.
  - *Remove* = set `theme_image_path = null`, then prune (deletes everything in the folder).
  - Any failure before step 3 leaves the previous image in place (product.md §13). Leftovers from a
    crash or a concurrent upload are just "not current" objects, and the next prune removes them.
    No lock or saga is needed.
- **Formats (product.md §10.1/§14):** JPEG, PNG and static WebP, identified from the file's own
  header, never by the declared type. **Not accepted:** raw HEIC/HEIF (see §7 "HEIC/HEIF";
  refused in the browser pre-check by type or name, at *Begin* by declared type, by the type signed
  into the presigned PUT, and at *Commit* by header, each with "choose or export it as JPG, PNG or WebP" and
  the previous image kept), SVG (script-capable markup, never ingested), GIF, animated images,
  PDF/multi-page, RAW, video. Recommended source:
  ≥ 1600 px on the long edge so the poster format prints cleanly. Whether to warn below that is a
  design copy question.

### Delivery: public-facing, not publicly addressable

The theme image is *meant* to be seen by guests, on signage, and on shared keepsakes. That makes it
**public-facing presentation**. It is still **not publicly addressable storage**: the bucket is
private, the path is a random UUID, and no stable URL exists. Browser reads are short-lived signed
URLs minted by the DAL **after the surface's own access check**:

| Surface | Access check before a signed URL is minted |
|---|---|
| Host event pages and Look previews | Host ownership predicate (any lifecycle state, incl. Draft) |
| Guest event screens (`/e/[token]`) | Valid, current `event_token` (so it is only reachable after activation, and a rotated or revoked token stops it) |
| Gallery pages (`/g/[token]`) | Only in the branch where gallery access is actually granted. The locked/"only me" branch never loads it (criterion 43) |
| Keepsake and signage renderers | None to the browser; the server reads bytes with the service client |
| Link preview images (§5, D28) | No signed URL. The server embeds the bytes in a rendered JPEG, only when that link's own page would show the image |
| Operator Console pages | **Never.** No Console DAL function selects or signs it |
| Support access (§5b) | `getEventAccess` admits `support`, same as host event pages (planned, Slice 27) |

A signed URL copied out of a page expires on the existing short TTL. Replacing or removing the
image deletes the object on prune, so a URL minted earlier stops resolving then, not just at
expiry.

### Lifecycle

Theme edits are allowed in exactly the states where other event settings are editable, and never
change payment, activation, tokens or lifecycle state. A refund leaves the theme as configuration.
**Permanent deletion (D18)** gains one step in its storage-first order: delete the capture objects
**and** every object in the event's `theme/` folder → hard-delete `captures` rows → set
`media_deleted_at` (and clear `theme_image_path`) under the existing atomic guard. Re-running it
after a partial failure is still a no-op-safe sweep.

---

## 7b. Keepsakes (one sharing system, two families)

product.md §10.2–§10.3, invariants 10 and 14; decisions D19 and D20. A keepsake is Slice 10's
share card generalized, and **it replaces that code path**. There is one sharing system. It has
two families:

| Family | Source | Styles | Route |
|---|---|---|---|
| Single-photo | One committed capture, chosen by the guest | 5 | `GET /e/[token]/keepsake/photo/[captureId]/[styleId]` |
| Full Set | The requesting session's five committed captures, **derived by the server** | 5 | `GET /e/[token]/keepsake/set/[styleId]` |
| Full Set (host, D29) | One session's five, chosen by session by the owner or support (logged, D30), **derived by the server** | 5 | `GET /events/[eventId]/keepsake/[guestSessionId]/[styleId]` |

Both families use the same registry, render pipeline, DAL module (`lib/dal/keepsakes.ts`),
response contract, sharing toggle and preview approach. They differ only in how the source photos
are resolved and in the shape of the render input.

### Style registry

`lib/keepsakes/` holds one closed registry: two families, each with exactly five entries.

```
Single-photo entry: { family: "single",  id, label, Template }
Full Set entry:     { family: "fullSet", id, label, slots: [SlotRect × 5], Template }
```

- **`id`** is a stable string, unique across **both** families, so a style id identifies its
  family. A route refuses an id that belongs to the other family. Product-facing code never lists
  the ten together (product.md §10.2).
- **Canvas is set per family, not per style.** `SINGLE_CANVAS` is 1080 × 1350, set by the design
  pass. `FULL_SET_CANVAS` is one fixed size shared by all five Full Set styles. The `/design-app`
  amendment chooses it. No canvas is ever set per event or per guest. The Full Set canvas stays
  at or below about 2.5 megapixels, so a Full Set's render cost and output size stay close to a
  Single-photo keepsake's.
- **A Full Set entry declares its five slot rectangles** in canvas pixels, in canonical order. The
  template draws `photos[i]` in `slots[i]` and puts nothing else in a slot. The server pre-crop and
  the browser preview (below) read the same rectangles.
- There is one preselected-style constant per family.
- Unit tests assert that each family has exactly five entries and that ids are unique across both
  families. For every Full Set entry, they assert five in-bounds, non-overlapping slots.
- There is no template language, no host or guest template data, and no per-event style
  configuration (product.md §10.4). Styles are ordinary code, reviewed like code.

**The signature Full Set style** (product.md §10.2.2) is one entry of this registry. It has two
landscape slots, two portrait slots and a closing square, with no four corners meeting, and slot 5
is the square. That geometry lives only in the entry's slot rectangles and template. It may derive
from the construction in `lib/brand/logo.ts`, and it gets the same kind of geometry test that
`logo.test.ts` applies to the symbol. Nothing about it is stored in the database, and the routes
know nothing about it.

Each `Template` is a pure JSX component limited to the CSS subset Satori supports (flexbox,
absolute positioning, borders, radius, `object-fit`/`object-position`, bundled fonts). It renders
identically in two places:

- **Server, for the exported keepsake:** `ImageResponse` (Satori + resvg) at the family canvas,
  then `sharp` → JPEG (quality ~88, no metadata). Photographic output as JPEG is roughly 5–10×
  smaller than resvg's PNG, which matters on venue networks.
- **Browser, for previews:** the same component, rendered by React DOM inside a fixed-size box
  scaled to fit (see "Previews" below).

### Render inputs: closed structs

```
KeepsakeContext = {                                // shared by both families
  event: { name, date|null, hashtag|null }         // date: parts derived from event_date only
  theme: { accent: AccentRoles, image: { src }|null }
}
SingleKeepsakeInput = KeepsakeContext & {
  style: SingleStyleId
  photo: { src, width, height }                    // the capture's display derivative
  message: string|null                             // the capture's committed message
}
FullSetKeepsakeInput = KeepsakeContext & {
  style: FullSetStyleId
  photos: [SlotPhoto, SlotPhoto, SlotPhoto, SlotPhoto, SlotPhoto]  // canonical order, cropped to slot
}
SlotPhoto = { src }
```

As built (Slice 16, `lib/keepsakes/context.ts`): images are `src` strings — a data URI of bytes the
server has already prepared, or a signed/bundled URL in a DOM preview — so one template serves
both targets. `date` is a small struct (`label`, `stamp`, `day`, `monthYear`, `weekday`) because
the styles print the same event date in different forms (Booth's `18.10.2026`, Journal's numeral);
it is still event information only. Exact-key tests pin every shape.

One context builder copies only these fields from the event row. It never copies the guest display
name, the welcome message, tokens, links, counts, timezone, lifecycle, payment or host data. A unit
test asserts the exact keys of each builder's output (invariant 14, product.md §10.2 "never
contains").

- **The Full Set input has no message field**, so no guest message can reach a Full Set template.
  It has no per-photo metadata either: a `SlotPhoto` is pixels and dimensions only, with no
  timestamp, id or capture reference.
- Each template decides whether it shows `dateLabel`. Showing the date is optional per template.
- The theme image is a separate field and never an element of `photos`. A template therefore has
  no way to put it in a capture slot, and it is never a sixth source image.
- No QR or URL can appear, because none is an input.
- Text reaches Satori as React text nodes, never as parsed markup, so HTML injection through the
  event name, message or hashtag is structurally impossible.
- Templates truncate text to their layout bounds and must degrade cleanly on glyphs the bundled
  fonts lack.

### Full Set sources and order

The DAL function `getFullSetSources(eventId, guestSessionId)` is the **only** way to obtain a Full
Set's photos. It never accepts capture ids from the client.

- **Selection:** every `committed` capture where `guest_session_id = $session AND event_id =
  $event`, **including hidden and deleted rows**, ordered by `committed_at, slot_index`. Both
  predicates always apply, so no capture from another session or another event can appear.
- **Eligibility:** the set is eligible only if exactly five rows come back and every row has
  `hidden_at IS NULL`, `deleted_at IS NULL` and a display derivative. Otherwise the result is "not
  available". There is no partial result, so nothing downstream can build a four-photo Full Set or
  fill a gap.
- **Order is `(committed_at ASC, slot_index ASC)`:**
  - `committed_at` is set exactly once, in the guarded `pending → committed` update (§6), and never
    rewritten. Moderation only writes `hidden_at`, `deleted_at` and `favorited_at`.
  - `slot_index` is unique among one session's committed rows (the D5 partial unique index), so it
    breaks any timestamp tie. The order is total, and it is stable across reloads, hide/unhide and
    time.
  - **No schema change is needed.**
  - The order never uses upload-start order, `created_at`, storage paths or anything the client
    sends. Position 5, the fifth committed capture, is the closing square in the signature style.
- **Hidden vs. deleted needs no extra state:**
  - Moderation never changes `status` (§6), so a deleted capture stays a committed row and keeps
    holding its slot. A session with a deleted capture can never again have five visible committed
    captures, so its Full Set is **permanently** unavailable by construction. No flag has to be
    maintained, and the frame is not restored.
  - A hidden capture blocks the Full Set only while `hidden_at` is set. Unhiding restores
    eligibility, with the same five captures in the same order.
- **The same function drives availability in the UI:** it plus `sharing_enabled` sets the flag on
  the guest's own view and completion screen, so the page and the route cannot disagree. Where the
  flag is false, the Full Set is **absent** from the page, not shown disabled (product.md §10.2.2).
- **Preview before five (D29):** `isFullSetPreviewable` (capture open, sharing on, fewer than five
  committed rows, none deleted) lets the guest's picker show "Your five" with the photos kept so
  far, laid out by `(committed_at, slot_index)` in the browser. It is drawn only in the DOM with
  `buildFullSetPreviewInput`, which pads empty slots. Nothing is requested, Share and Save are off,
  and no route exports a partial set: `buildFullSetKeepsakeInput` refuses an empty slot and
  `getFullSetSources` is unchanged.
- **Host Full Set (D29):** `listHostFullSets` runs the same eligibility rule over every session of
  the event (owner or support) for the Photos tab, and `makeHostFullSetKeepsake` renders one session's
  set through the same `getFullSetSources` and renderer. The host names a session, never
  captures, so a set never mixes guests. It re-confirms owner access and the same five ids
  before responding. Support access is admitted and logged (D30). The guest sharing setting doesn't apply; the
  plan's style entitlement does; it works until media deletion or archive.

### Crop and orientation

- **Sources are the display derivatives** (≤ 1600 px JPEG). They were auto-oriented from EXIF with
  `sharp().rotate()` at commit and carry no metadata, so their stored dimensions are the true
  upright ones. Originals are never read or written.
- **Single-photo:** unchanged. The photo is contained, never stretched, and never cropped more than
  modestly (the design pass's rule).
- **Full Set:** each slot is filled by a **cover crop** of its photo. The photo is scaled uniformly
  until it covers the slot, and the overflow is trimmed. Nothing is ever stretched.
  - The crop is a pure function, `coverCrop(photoW, photoH, slotW, slotH, focus)`, with CSS
    `object-position` semantics: on each axis, the trimmed amount is split `focus : (1 − focus)`.
  - **The focus is a template constant, not a per-photo value.** Horizontally it is centred.
    Vertically it is centred, except when a taller photo is cropped into a wider slot. Then the
    focus is biased toward the top, because people's heads usually sit in the upper part of a
    portrait frame. The exact bias is tuned in design.
  - That is the whole strategy: deterministic, orientation-aware, testable, and with no image
    analysis.
- **No AI and no content analysis.** There is no face or subject detection, and not libvips'
  `attention`/`entropy` smart crop either. Those are content-dependent, the browser preview cannot
  reproduce them (so preview and export would disagree), and they can lock onto a bright
  background. No per-capture focal point is stored, because nobody is allowed to set one
  (product.md §10.5).
- **Honest limitation:** a geometric crop doesn't know where the people are.
  - A portrait photo in a landscape slot keeps only part of its height. That is about 50% of a 3:4
    portrait in a 3:2 slot, and about 35% at the brandmark's literal 76:36 frame ratio.
  - A subject that isn't near the focus can be cut off.
  - Design reduces this by avoiding extreme slot ratios and compositions that depend on a perfect
    crop. Only content analysis could remove it, and MVP excludes that.
- **Server:** before composition, `sharp` crops each source to its `coverCrop` rectangle and
  resizes it to the slot's pixel box (`extract` + `resize`). Satori/resvg then embed five
  slot-sized images, not five 1600 px ones.
- **Browser:** the same template draws the uncropped image with `object-fit: cover` and the same
  `object-position`. By definition, that is the same crop.
- A unit test checks `coverCrop` against the CSS rule for portrait, landscape and square inputs in
  every slot shape, and checks that the same inputs always produce the same rectangles.

### Request, authorization, response

Both routes are Route Handlers under `/e/[token]/keepsake/`. They are side-effect free, so they
are GETs and need no CSRF token.

- The Full Set URL contains no guest session id and no capture ids. The session comes from the
  signed guest cookie, and the captures come from `getFullSetSources`.
- The client sends only the event token (already in the path), its cookie, and the selected style.

Every request re-checks, in the DAL:

1. **guest event access holds**: `event_token` resolves (via the existing `getEventByToken`) to an
   activated event that is not archived and whose media isn't deleted (`isKeepsakeEventReachable`).
   An expired event still qualifies (D29): the guest's own view and originals last until media
   deletion, so their keepsakes do too. A rotated, revoked or refund-cleared token therefore
   resolves to nothing;
2. the signed guest cookie holds a session for **this** event;
3. `sharing_enabled` is true;
4. `styleId` is in the registry **for this route's family**;
5. the sources resolve:
   - **Single-photo:** the capture matches `(id, guest_session_id, event_id)`, is `committed`, is
     not hidden or deleted, and has a display derivative;
   - **Full Set:** `getFullSetSources` returns an eligible set.

**Check 1 is guest access, not the capture gate.** It never calls `isCaptureOpen` and never
requires the capture window to be open. Keepsakes of either family work while capture is open,
before it opens again, and after it closes, for as long as the guest can still reach their own
captures under the existing token and session rules (product.md §10.2). The paid/active/open
capture gate belongs only to reserve and commit (§6).

The server then renders and **re-confirms before it responds**. One indexed query checks that the
source capture ids are still committed, not hidden and not deleted. If a host's hide lands while a
render is in flight, the guest gets not-found, not the bytes. The check is cheap and shared by
both families.

Responses:

- A failure of check 1, 2, 4 or 5, or of the re-confirm, returns the same generic not-found. There
  is no oracle for probing other guests' capture ids or eligibility, as today.
- A failure of check 3 returns "sharing disabled".
- Neither route loads another session's captures or consults gallery visibility. Both work
  identically before and after reveal without exposing either.

A successful response is `image/jpeg` with `Cache-Control: private, no-store` and the filename
`fiveframes-{event-slug}-{style}.jpg` (no guest name).

- `?download=1` adds `Content-Disposition: attachment` for the **save** action, so saving works by
  plain navigation in in-app browsers where blob downloads are unreliable.
- Otherwise, **share vs. save** is a client concern over the same bytes.

**Prepare before the Share tap (both families).**

- The client fetches **only the selected style's** bytes, when that style is selected. That
  includes the preselected style when the picker opens.
- Changing style aborts the previous fetch (`AbortController`) and prepares the newly selected
  style.
- The Share tap calls `navigator.share({ files })` with the bytes already in hand, inside the user
  gesture. Save is the fallback wherever the share sheet is unavailable.
- Other styles are never rendered speculatively.

**What a prepared file can and can't do.**

- Authorization is evaluated when the server renders and re-confirmed just before it responds.
  Once the bytes reach the guest's device, they cannot be revoked.
- Suppose the host hides one of the five after a Full Set was prepared but before the guest taps
  Share. The tap shares the bytes the device already holds. Re-checking at tap time would put a
  network round trip inside the gesture `navigator.share` needs, which defeats the reason for
  preparing.
- The exposure is bounded to one open picker:
  - prepared bytes live only in memory and are dropped when the picker closes;
  - they are never written to Cache Storage, IndexedDB or a service worker;
  - every new selection, save navigation or reopen is re-authorized against current state.
- This is the same boundary as product.md §10.3's "exported keepsakes can't be recalled" (an
  accepted risk). The architecture claims no revocation beyond it.

### Previews

Picker thumbnails and host Look previews are the real templates rendered by React DOM (§7c). They
are never server renders.

- **Guest, Single-photo:** the previews use the capture's image, which the own view has already
  loaded.
- **Guest, Full Set:** the five style thumbnails use the **thumbnail derivatives** of the five
  captures, which the own view already holds. All five style thumbnails share the same five URLs,
  so the browser loads each image once. A larger preview stage may use the display derivatives.
  Opening the Full Set picker therefore costs one server render (the preselected style's export),
  not 5 × 5 compositions.
- **Host Look:** both families, drawn on bundled sample photos with the event's theme, in every
  editable state. The Full Set needs five samples of mixed orientation, including a portrait
  photo that lands in a landscape slot. No guest data and no token are involved.
- **Demo (D14):** DOM previews of either family, with a fixed sample theme and sample or in-memory
  local photos, and no server call. If the demo ever offers a save, it rasterizes in the browser
  and marks the image as a demo sample. It never calls the keepsake routes.
- **Parity:** DOM vs. Satori output is checked visually per style, for both families, in Slice 16.
  - The Full Set's crops can't drift, because both paths use `coverCrop`'s rule.
  - If parity is poor, the fallback is small server-rendered previews from the same templates.
    That is reversible and needs no new decision.
  - For the Full Set, that fallback reads five sources per thumbnail, so it is a last resort there.

### Caching and invalidation

**Nothing is persisted, for either family.** Every export renders from the current event row,
theme and capture rows (product.md §10.2).

- Changing the theme image, accent, hashtag, name, date or a style design can never leave a stale
  branded output on the server.
- A hide, unhide or delete takes effect on the next request with no invalidation step.
- Deleting a source capture needs no keepsake cleanup, because there is nothing to clean up.
- Exported keepsakes on guests' devices are out of reach by product decision (§10.3, accepted
  risk).
- Browser previews use the theme loaded when the picker opens. The export always reflects the
  server's current state.
- The server may keep an in-memory, per-instance cache of theme image bytes keyed by
  `theme_image_path`. Paths are immutable (each upload gets a new UUID), so that cache is correct
  without invalidation.

### Cost and performance shape

| Per render | Single-photo | Full Set |
|---|---|---|
| Source reads | 1 display derivative (~0.2–0.5 MB) | 5 display derivatives (~1–2.5 MB), fetched in parallel |
| Server work | Decode, compose, JPEG | 5 × (decode, crop, resize), compose, JPEG |
| Decoded pixels in memory | A few MB | A few tens of MB (five 1600 px sources before cropping), plus the canvas |
| Theme image | Per-instance cache | Same |
| Output | One canvas JPEG | One canvas JPEG |

These are estimates, not measurements.

**Demand per guest who opens a picker:**

- previews: 0 renders;
- opening the picker: 1 render (the preselected style);
- each further style selected: 1 render;
- Share: 0 renders (the bytes are already held);
- Save: 1 render (the `?download=1` navigation);
- a repeat visit: the same again, because nothing is cached.

Renders happen only on demand, never eagerly, and a Full Set is offered only to sessions that
already have five eligible captures.

Unique renders and request volume are separate numbers:

- **Distinct guest/style combinations** (the bounded quantity): 250 sessions (D13) × 5 Full Set
  styles = **1,250** per event. If each is rendered exactly once, that is **6,250 source-image
  reads**. It is also the most a render cache could ever hold per event.
- **Request volume** is not bounded by that number. Because nothing is cached, every selection,
  save or revisit is a new render. Neither of the following is a ceiling; they are workload
  estimates:
  - *Realistic:* some sessions reach five captures, and each makes a few requests. That is
    hundreds of Full Set renders, or low thousands of source reads.
  - *Heavy:* every session requests every Full Set style twice (say, selecting it and then saving
    it). That is 2,500 renders and 12,500 source reads.
- Both are small at launch scale. **D19's on-demand, never-persisted strategy therefore holds for
  both families** (D20). Ordinary fair use covers abusive repetition (§10).

**Slice 16 measurement gate.** Measure on a Vercel preview against the development storage, cold
and warm:

- Full Set render p95, using five 1600 px sources plus a 2400 px theme image: target ≤ 2.5 s
  warm and ≤ 5 s cold;
- peak function memory: at most half the configured function memory;
- Full Set JPEG size: ≤ ~800 KB;
- Single-photo: D19's existing target (p95 well under ~2 s, output a few hundred KB).

In the pilot, also record: renders per guest per family, the share of sessions that reach five
captures, and storage egress per event.

**If the Full Set misses the gate** after ordinary tuning (slot-sized pre-crop, parallel reads,
JPEG quality), the fallback is D19's recorded runner-up, applied to the Full Set family only:
content-addressed persisted output.

- The key is a hash of the style, the template version, the five capture ids with their display
  paths, and every event and theme field in the input.
- Authorization and the re-confirm still run on every request before stored bytes are served.
- D18 deletion must remove those objects.
- Adopting the fallback needs a new decision entry. Nothing is reserved for it now.

### Failure semantics

| Situation | Outcome |
|---|---|
| Fewer than five committed captures | No Full Set anywhere in the UI; the route returns generic not-found |
| One of the five hidden | Same, until the capture is unhidden; then available again, in the same order |
| One of the five deleted | Same, permanently for that session; no frame restored |
| Missing cookie/session, bad token, expired lifecycle, or failed re-confirm | Generic not-found |
| Sharing off | "Sharing disabled" |
| Unknown style id, or an id from the other family | Generic not-found |
| A source's bytes missing or undecodable | Retryable server error ("couldn't prepare, try again"). Never a partial Full Set, and never a substituted image |
| Theme image object missing or undecodable | Render with the style's no-image treatment (every style must already look complete without one) and log it |
| Satori/resvg/`sharp` error or timeout | Retryable server error |

**The routes write nothing: no row and no object.** So no failure can consume a frame, change a
capture's state, or touch an original.

### As built (Slice 16)

- **Every image is prepared for the exact box its template draws it in**: the Single-photo window,
  each Full Set slot, and each style's theme-image box (`THEME_IMAGE_BOXES`), all via `coverCrop`
  and `sharp`. So `object-fit`/`object-position` never matter on export, and the DOM preview's CSS
  crop is the same crop.
- **Two targets, one template.** A few concerns serialize differently for Satori and the browser
  (`lib/keepsakes/templates/target.ts`, `parts.tsx`): line clamping, single-line ellipsis, fonts
  (the same TTFs reach the DOM through `next/font/local`), and large drop shadows. Shadows are CSS
  in the preview and a pre-blurred bitmap on export (the same σ = blur/2 rule), because resvg's
  Gaussian blurs were the dominant render cost; parity is unchanged.
- The renderer reads its bundled TTFs from disk; `next.config.ts` traces them into the keepsake
  routes.
- Each render logs one structured `keepsake.render` line (family, style, outcome, ms, KB, sampled
  peak RSS), with no guest, capture or event identifiers.
- The Slice 16 gate was met on a Vercel Preview co-located with the database (measurements in
  docs/progress.md). The on-demand, never-persisted strategy stands for both families.

### Migration from share cards

- `lib/media/share-card.tsx` → `lib/keepsakes/` (its layout may become one of the Single-photo
  styles; that is the design pass's call). `lib/dal/share-cards.ts` → `lib/dal/keepsakes.ts`, with
  the same ownership predicate plus the expiry and style checks, and `getFullSetSources`. The
  `getShareCard` server action (base64 data URL) → the two Route Handlers above.
  `use-share-capture.ts` → the picker flow.
- `captures.share_path` is retired. Stop reading and writing it. An idempotent cleanup deletes the
  existing `…/share` objects and nulls the column. Then a forward migration drops the column, and
  D18 deletion stops listing it. Until the drop, deletion keeps handling it.
- **As built:** the new code neither reads nor writes `share_path`, and D18 no longer lists it.
  `pnpm ops:retire-share-cards [--apply]` deletes `…/share` objects, deriving each path from the
  capture's `storage_path`, so it needs no column and reruns as a no-op. Migration
  `20260930020000_retire_share_cards.sql` drops the column. **Deployment order:** the column must
  outlive any deployment still running the old code against that database. (1) Deploy code that no
  longer uses `share_path` everywhere that database is served. (2) Rerun the cleanup with
  `--apply`, which catches any cards old code made in between. (3) Only then apply the migration.
  Done on the one (production) database on 2026-10-11: the cleanup found 0 objects and the
  column is dropped.
- `events.sharing_enabled` is unchanged. It now governs making, sharing and saving keepsakes of
  both families (product.md §10.3), and it never affects original downloads.

---

### Occasion styles (D33) — built 2026-12-09

Each occasion except Other has its own ten: Print + four Single-photo styles and Signature + four
Full Set styles. Other keeps the original ten unchanged.

- **Registry.** `OCCASION_STYLES[occasion]` (`lib/keepsakes/styles.ts`) lists each family's five,
  Print/Signature first. New ids are scoped to the occasion (`wedding.arch`), so an id still
  names one family and one occasion. Each occasion's metadata and geometry (windows, slots,
  theme-image boxes) live in `lib/keepsakes/occasions/<occasion>.ts`. Its templates are in
  `<occasion>-templates.tsx`, built from the shared kit in `kit.tsx`. `geometry.ts` merges the
  geometry into `FULL_SET_SLOTS` / `SINGLE_WINDOW_BOXES` / `THEME_IMAGE_BOXES`. `SingleKeepsake`
  and `FullSetKeepsake` draw Other's styles as before and dispatch every other id through
  `occasions/templates.ts`.
- **Gate.** `stylesForPlan(family, features, occasion)` and `isStyleAllowed(id, features,
  occasion)` require the occasion. A style must be in that occasion's list **and** allowed by the
  plan (Free: Print and Signature only). All three DAL gates pass
  `occasionOf(access.event.occasion)`, so a style from another occasion is refused as not-found.
  The guest picker and host/support Full Sets list `stylesForPlan(..., context.theme.occasion)`.
  `buildKeepsakeContext` adds `theme.occasion` to the closed context. No other input changes.
- **Rendering.** Every text colour comes from a ground (`grounds(look, accent)` in `kit.tsx`).
  `occasion-contrast.test.ts` holds each one at AA for every look × accent, including dark grounds
  over a white theme image under `IMAGE_SCRIM` (0.92). Full Set slots keep the `coverCrop` rule,
  canonical order and exactly five. Slots stay clear of the 40 px ornament band.
  `occasion-render.test.ts` renders every occasion × look × style through Satori.
- **Filenames.** The dot in an occasion-scoped id becomes a dash (`…-wedding-arch.jpg`).

## 7c. Signage and previews

product.md §10.1, §11.3; decision D19. Extends the Slice 8 signage renderer (`lib/media/signage.ts`):
five formats of self-contained SVG (four, plus table-number cards on Standard and Premium),
rendered on demand, never persisted.

### Themed signage

`renderEventSignageSvg(format, input)` takes `{ eventName, hashtag, accent: AccentRoles,
themeImage: bytes|null, qr }`. The theme image is embedded as a base64 data URI of the normalized
JPEG/PNG (no external reference), on the formats and in the regions the design pass assigns. Every
interpolated string goes through the existing `escapeXml`. The accent comes only from the registry.

**The QR plate is fixed, not themed:**

- modules always `INK` on a white plate; accent never used inside the plate;
- the plate's padding is ≥ 4 modules (the quiet zone) at every format size, and nothing (image,
  tint, mark, bracket) is drawn inside the plate rectangle;
- no logo is inserted into the modules; error-correction level stays fixed;
- the encoded value is always `{origin}/e/{event_token}`, built server-side. There is no input for
  a host-chosen destination.

A unit test per format asserts plate color, quiet-zone size, and that no other element's bounds
intersect the plate. Human print-and-scan checks cover the rest (roadmap Slice 17).

### The QR input is a discriminated type

```
qr = { kind: "live", captureUrl }   // constructible only from an activated event with event_token
   | { kind: "preview" }            // carries no URL at all
```

`preview` renders a **static, bundled, non-decodable placeholder** the same size as a real QR. It is
a fixed module pattern that is deliberately not a valid QR symbol, so no scanner resolves it, plus a
visible "Preview — not a working code" mark. It is never derived from any event field, token or URL,
and no temporary or real token is ever minted for it. That is the trust boundary: a preview
contains nothing that can admit anyone, even if it is screenshotted.

### Routes and gating

| Output | Who | When | Response |
|---|---|---|---|
| Signage **download** (existing `/events/[id]/signage/[format]`) | Owning host | Only with `activated_at` and `event_token` (unchanged) | `attachment` SVG, `live` QR |
| Signage **preview** | Owning host | Any editable state | Inline only (no download affordance). `preview` QR before activation, `live` QR after |

The preview is rendered server-side by the production renderer (inline in the Look page or a
sibling inline route; an implementation choice). It is never a separate mock-up.

### What the Look page previews, and with what

| Preview | Rendered by |
|---|---|
| Guest screens | The real guest shell components, with sample content and the event's theme, inside a scaled frame on a host-authenticated page. No token and no guest DAL call, so nothing a guest could reach is created |
| Keepsake styles, both families (five Single-photo, five Full Set) | The real keepsake templates in the DOM (§7b), with bundled sample photos (portrait + landscape; five mixed-orientation samples for the Full Set) |
| Signage formats | The real signage renderer, server-side (above) |

Nothing here is a screenshot, so previews cannot drift from production output except through
DOM/Satori rendering differences, which each style's visual check covers.

### As built (Slice 17)

- **One renderer, pure geometry plus a writer.** `lib/media/signage-layout.ts` turns the closed
  input into rectangles and text lines, and `lib/media/signage.ts` draws exactly that. The tests
  check scannability as geometry: plate, ≥ 4-module padding, nothing intersecting it. They also
  decode the rasterized output with a real QR decoder.
- **Text is outlined** from the bundled brand TTFs (`opentype.js`), like the lockup. A signage
  file therefore needs no fonts to print or display, the long-name rules measure the real glyphs,
  and host text reaches the SVG as path data. Only glyphs the fonts lack (emoji, CJK) are written
  as `<text>`, and those are escaped, as is the `<title>`.
- **Preview route:** `/events/[id]/signage/[format]/preview`. It is owner-only, requires an
  editable state, is inline only, and sends `no-store` and a sandboxing CSP. It is the same
  renderer, with the host's unsaved accent and hashtag applied after the same validation a save
  uses. The theme image is embedded at ≤ 1200 px instead of the download's full size; the crop is
  identical.
- The plate is sized for a 29-module symbol, the smallest a capture URL can produce. Longer URLs
  keep the format's QR size, and their quiet zone only grows.

### Table-number cards (D24, Standard and Premium)

product.md §11.3. A fifth format, `table-number`, in the same layout model and renderer. Its
input is the closed signage input plus `tableNumber: 1..100`.

- **Layout first.** The number, name, instruction and plate go into `signage-layout.ts`, so
  `signage.test.ts` checks the plate, quiet zone and safe area as it does for the other four.
  The number is outlined from the brand TTF like every other text. The card is one size,
  standing (tent) style, and the number has to stay legible from across a room at 1–3 digits.
- **No theme image on this format** (product.md lets FiveFrames decide per format). It keeps
  the number dominant, and it keeps each card a few tens of KB, which the download below needs.
  Accent and hashtag apply as usual.
- **Same QR on every card.** All cards encode `{origin}/e/{event_token}`. There is no per-table
  token, query parameter or tracking.
- **Download:** `/events/[id]/signage/table-numbers?count=N` returns one ZIP of N SVGs
  (`table-01.svg` …), built in memory with `fflate` (a new, small, pure-JS dependency). Gating:
  owning host, activated, `event_token` set, `PLANS[plan].features.tableNumberCards` (Standard and
  Premium), `1 ≤ N ≤ 100`. The count is
  not stored. A Vercel Function response is capped at **4.5 MB**
  ([Vercel limits](https://vercel.com/docs/functions/limitations#request-body-size)), so a test
  renders 100 cards with the longest allowed event name and hashtag and asserts the ZIP is under
  4 MB. If a design change ever breaks that, move to per-card downloads through `save-files.ts`,
  never a larger response.
- **Preview:** card number 12 (a sample), through the existing preview route and QR union.
  Draft previews use `preview`. The Look page shows it only when the event's plan has
  `tableNumberCards` (Standard or Premium).
- `test/qr-decode.ts` decodes the format's rasterized output, like the other formats.

**As built (Slice 24):**
- **The card.** 500 × 700, 5 × 7 in portrait, for a table-number stand. The field (night plus
  accent glow) carries the lockup, a "TABLE" kicker, the number in Fraunces, a one-line name and
  the hashtag. There is no date. The white side carries a 160-unit QR (≈ 4 cm) and the fixed
  copy. The number's size is fitted to "100", the widest number a set can hold, so every card in
  a set matches.
- **Download only as a set.** `getSignageDownload` refuses `table-number`, and
  `getTableNumberCardsDownload` serves the ZIP. Card files are `table-01.svg` …, padded to the
  count's digits. Its gate is `signageFormatsFor`, which requires `printSignage` and
  `tableNumberCards`.
- **Text is relative path data on a 0.1-unit grid** (`signage-fonts.ts`), for every format. 0.1
  unit is at most 0.001 in in print. Relative commands make a repeated glyph the same bytes
  wherever it sits. The ZIP compresses each file on its own, so this is what keeps 100 cards at
  about 1.3 MB in the worst case (complex glyphs at the name's smallest step), against 3.9 MB
  with absolute coordinates. Don't go back to absolute path data.
- Look → Signage lists it as "Numbers", with a Tables field. The dashboard links to it with
  `?preview=table-numbers`.

---

### Wedding collections and Christmas (D34) — built 2026-12-09

- **Collections.** Wedding's entries in `OCCASION_STYLES` carry a `collection` key
  (`invitation`, `botanical`, `editorial`). The registry stays one flat, closed list per family,
  so the gate (`isStyleAllowed`) and the keepsake routes are unchanged. Grouping is presentation:
  the picker groups by `collection` and renders the anchor first. Collections never reach the
  render inputs. The D33 Wedding ids leave the registry, so a request naming one gets the
  routes' existing `not_found`.
- **Christmas.** `christmas` joins `OCCASION_KEYS` (`lib/looks/occasions.ts`) and, by forward
  migration, `events_occasion_check`. It needs a default look and recommended looks in the looks
  registry (Gala is its default). Its styles and sign designs follow D33's per-occasion files.
- **Birthday, Christmas and Corporate collections (Phase 6).** Each has three collections in
  `lib/keepsakes/occasions/{birthday,christmas,corporate}-*.tsx`, built on
  `collection-kit.tsx`. Unlike Wedding's, a Phase 6 collection owns its palette (`uses.color` is
  the accent only), so its text grounds are exported as `*_GROUNDS` and held to AA by
  `collection-contrast.test.ts`. The SVG ornament helpers that signage also needs live in the
  JSX-free `ornament-math.ts`. Name-derived text (the honoree, an age, a family, an
  organisation) comes only from `names.ts`, whose every fallback is tested; nothing parses
  host text anywhere else. Birthday's and Corporate's D33 ids leave the registry (D34,
  accepted 2026-12-10), so a request naming one gets `not_found`.
- **Faces.** A collection may set its own faces, declared per style as `faces` in the registry.
  `render.tsx` loads them with the look's fonts. Colours still come from the look and accent, and
  every text colour from a kit Ground.

### Occasion signs (D33) — built 2026-12-09

`lib/media/signage-occasions.ts` gives each occasion except Other a sign design:
- a field outline (`fieldShape`): arch, ticket, pennant, scallop, slant, inset or perforated;
- an alignment (start or middle) for name, meta and lockup;
- a border in the QR card's outer margin (`qrFrame`).

`layoutSignage` places all three (`layout.shape`, `layout.frame`, centred lines). `signage.ts`
clips the field with the shape, using evenodd for perforations, and draws the frame.
`presentation()` passes `occasion` (and the Look page's unsaved override). The design-system route
reads it from the URL.

These never change: the plate, the quiet zone, the brackets, the scan copy, the join line and the
lockup. `signage-occasions.test.ts` checks the shape and frame against the plate, quiet zone, safe
area and every text for each occasion × look × format, and decodes each QR. The URL-less preview
decodes to nothing. Other passes no occasion, so its SVG is unchanged.

### Sign design (D34) — built 2026-12-09

- **Storage.** A new `events.sign_design` column (text, closed key set, check constraint, null
  meaning the occasion's default), added by forward migration. It is read through the event
  presentation, never directly by the renderer, like `effectiveLook`. An unknown key or another
  occasion's key resolves to the occasion's default.
- **Designs.** `OCCASION_SIGN_OPTIONS` in `lib/media/signage-occasions.ts` lists an occasion's
  pickable designs, the first being the default. Wedding has `invitation` (rounded card field, double
  rule), `botanical` (arch, garland) and `editorial` (bevel, crop corners). Birthday has
  `patisserie`, `balloon` and `milestone`; Christmas `parol`, `evergreen` and `nochebuena`;
  Corporate `gala`, `conference` and `report`. A design may set its own `night` (it replaces the
  look's; the test holds white and every accent's `onDark` at AA on it). `signDesignFor(occasion,
  pick)` resolves the design, and `resolveSignDesign(occasion, stored, features)` applies the
  gate (the plan's `allLooks`). Each design is
  still a `fieldShape`, an alignment, a `qrFrame` and its ornaments, all placed by
  `layoutSignage`, so `signage.test.ts` and the real-decoder tests cover every design × look ×
  format.
- **Ornament marks.** A design names its drawn ornament (`marks`), from
  `lib/media/signage-marks.ts`: rules, strips and garlands in the field's edge band, one motif
  in a free top corner, and on the poster a column either side of the plate. `layoutSignage`
  places them last (`withMarks`) into `layout.marks`, each with the rectangles its ink covers. A
  mark that would meet the lockup or a text is left out, never moved over it. Field marks are
  drawn inside the field's clip; scan marks on the white side, never in the plate or its quiet
  zone. A design with marks replaces the look's edge ornament. `signage-occasions.test.ts`
  checks every mark against the field, the safe area, the plate, the brackets, the lockup and
  every text, for every look × format.
- **Gate.** The signage DAL (`lib/dal/signage.ts`) resolves the design beside
  `isSignageFormatAllowed`: a Free event always renders the default.
- **Writes.** The host sets it on Look → Signage (a select whose value saves with the Look form)
  through `changeEventSettings` / `updateEventConfig` (`signDesign`, validated in `toRow` and
  plan-gated with the look). Support
  access may set it too, so it joins `support_update_event`'s allowlist and
  `lib/support/labels.ts` (§5b).

## 7d. Revealed-gallery layouts

Decision D22, product.md §7.5. The host picks how the revealed gallery is arranged: **Masonry**
(default), **Rows** or **Grid**. It is presentation only.

- **What it can't change.** `/g/[token]` decides access exactly as before (token, visibility,
  reveal) and only then reads `gallery_layout` (through `resolveGalleryLayout`, Masonry for
  anything unreadable). `listCapturesForGalleryViewer` doesn't take the layout: same filters
  (committed, not hidden, not deleted), same order (`created_at`), same signed display-derivative
  URL per capture. All three layouts share the tile button, "Show more" and the `PhotoViewer`,
  which shows the whole photo (`object-contain`).
- **Geometry** (`components/ff/gallery-layout.tsx`, `lib/gallery/layouts.ts`, `.ff-gallery-*` in
  `app/globals.css`). One flat `<ul>` in gallery order; container queries on the gallery's own
  width pick a tier (<560 / 560–879 / ≥880 px). Each tile's box has its final shape before the
  image loads, so there is no layout shift and no measuring script.
  - Masonry: 2 / 3 / 4 columns. `placeMasonry` puts each photo in the shortest column (leftmost on
    a tie), precomputed per tier as CSS variables in column-width units plus a gap count. Exact
    at any width, no overlaps, and prefix-stable, so Show more never moves a tile.
  - Rows: flex-wrap; each tile grows from a basis of `aspect × row height` (140 / 150 / 200 px),
    so a row shares one height and fills the width; the last row keeps its natural size.
  - Grid: 3 / 4 / 5 equal squares, `object-cover` for display only.
  - Shape comes from `display_width/height`; unknown → square. Tile shapes clamp to 1:3–3:1.
- **Dimensions.** `generateDerivatives` returns the display derivative's size and commit stores
  it in the same update that marks the capture committed. Older captures: idempotent
  `pnpm ops:backfill-display-dimensions [--apply]` (reads display derivatives only, writes only
  null columns).
- **Host setting.** Settings · Event & gallery → "Gallery layout": three native radio cards with
  small abstract sketches, saved with the form (`saveEventAndGalleryAction`). The Create flow
  doesn't include the field, and a save without it leaves the stored value alone. The DAL refuses
  anything but the three values; so does the column's check constraint.
- **Marketing.** The homepage gallery section and the guest-journey collection mockup render
  through `GalleryLayoutList` with the marketing stock photos, so they show only real arrangements.
- The host Photos page keeps its own management grid.

### Time sections (D24)

product.md §7.5: on by default for every event, display only.

- **Same key for order and sections.** The gallery is ordered by `captures.created_at`, so
  sections are hour buckets of `created_at` in the event's IANA timezone. Using one key keeps
  every section contiguous. Bucketing by `committed_at` while ordering by `created_at` could
  split an hour in two.
- **Computed on the server.** `listCapturesForGalleryViewer(eventId, timezone)` tags each item
  with `section: { key, label }` from the pure `lib/gallery/time-sections.ts`
  (`assignTimeSections`). The key is the UTC instant of the local hour's start
  (`zonedHourStartUtcMs` in `lib/events/timezone.ts`), so a repeated DST hour gets two sections.
  The label comes from `formatEventHour` in the event's timezone, never the server's. Whether it
  includes the day ("Sat, 7 PM") is decided once per gallery: do the min and max `created_at` of
  the visible captures fall on different local days? The whole signed list is sent at once, so
  every label is final on the server, and the client never gets a capture's own time. The
  timezone only labels: the list, its filters and its order don't depend on it or on the setting.
- **Rendering.** Consecutive items with the same key form one `GalleryLayoutList` under a
  heading (`groupBySection`). "Show more" appends to the last section when the key matches, or
  starts a new one. Masonry placement is per section and prefix-stable, so appending never moves
  a tile. Section headings are `h2` with the label, nothing else (no counts).
- **What doesn't change:** `listCapturesForGalleryViewer`'s filters and order, access checks
  (sections are computed only after access is granted), and the layout tiers.
  `gallery_time_sections = false` renders the single flat list exactly as before.
- **Host setting:** a "Time sections" switch under "Gallery layout", saved by
  `saveEventAndGalleryAction`. The form also posts a `galleryTimeSectionsField` marker, because an
  unchecked switch posts nothing. A save without the marker (the Create flow) leaves the stored
  value alone, like `gallery_layout`. Column `gallery_time_sections boolean not null default true`
  (migration `20261011030000`), so every older event has sections on.
- **Marketing** keeps calling `GalleryLayoutList` directly, without sections.

---

## 7e. Send to Google Drive (D24) — deferred to the first update

Not built in this update. product.md §11.2.1 defines it. Until it ships, the site may list it on
Premium only as "coming soon", and no host screen offers it.
Recorded here so the later slice starts from settled constraints:

- **Source set:** the same rows as `listOriginalDownloadUrlsForEventHost` (committed,
  non-deleted, hidden included). Originals are streamed byte-for-byte.
- **Scope:** `drive.file` only (non-sensitive; files the app creates). Never a restricted Drive
  scope, which would trigger a security assessment (D24 cites Google's page).
- **Transfer:** Drive has no import-from-URL, so FiveFrames streams every original out of Storage
  with Drive resumable uploads. A Premium event can hold several GB, so this is a background
  job (one item per capture, idempotent by capture id within an export folder), not one request.
  Candidates are Vercel Workflows (Vercel's documented answer for work beyond function duration
  limits, [limits page](https://vercel.com/docs/functions/limitations#max-duration)) or a
  Postgres-backed queue drained by cron. Choosing one is the slice's first decision, and it
  needs infrastructure approval.
- **Token:** the refresh token is encrypted at rest, server-only, deleted and revoked when the
  export ends.

## 7f. Co-host access (D24) — deferred to the first update

Not built in this update. product.md §11.2.2 defines it, with the same "coming soon" rule as
§7e. Starting constraints for that slice:

- **It reuses the event-access check from support access (§5b, Slice 27).** Co-host adds a
  `cohost` role to `getEventAccess` for an accepted, unrevoked co-host on a Premium event.
  - Owner-only functions (plan, payment, refund, invites, deletion) stay as they are.
  - Each function on product.md §11.2.2's "can run" list admits `cohost` deliberately. That list
    is wider than support's: it includes delete and favorite. There is no
    blanket "or co-host" predicate.
  - If co-host ships before Slice 27, it builds `getEventAccess` itself, with the same rules.
- **Shape:** an `event_cohosts` table (`event_id`, `user_id`, invited email, `invited_at`,
  `accepted_at`, `revoked_at`), with at most one active row per event (a partial unique index).
  Invites go by email with a single-use token. Accepting requires signing in as the invited
  email.
- **Tests:** every `run` action is allowed for the co-host; every `own` action, another host and
  a revoked co-host are refused; and invite races yield at most one active co-host.

---

## 7h. Storage on Cloudflare R2 (D26) — built, Slice 25

Built in Slice 25 (2026-10-11). Supabase Storage is retired for media; its buckets stay only for
the legacy `share_path` cleanup (`pnpm ops:retire-share-cards`).

- **One private bucket per environment, split by prefix:** `captures/` (originals and
  derivatives, same key layout as today under that prefix) and `theme/` (theme images).
  Deletion by prefix and the access checks work per prefix. The dev bucket reports location
  `APAC` (checked in Slice 25). No `r2.dev` public access and **no custom domain**: R2 makes a
  bucket publicly readable through a custom domain, and presigned URLs don't work there
  ([public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/),
  [presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)). Every read and
  write goes through the S3 API endpoint (`<account>.r2.cloudflarestorage.com`).
- **No CDN for media.** Media is private and per-viewer, R2 egress is free, and a cached edge
  copy could outlive a host hiding a capture. Public static assets already go through Vercel's
  CDN. Revisit (for example, a Worker that checks our own signed token) only if venue checks
  show slow galleries. That change would stay inside `lib/storage/`.
- **Browser caching instead.** Originals and derivatives are never modified (invariant 10), so
  objects are written with a long, `private` `Cache-Control`. Presigned GETs are signed on
  fixed time windows, so the same viewer gets the same URL for an object within a window and
  the browser reuses it instead of refetching on every page load. The window is half the TTL. A
  URL is valid for at least the TTL after it is handed out and at most 1.5× it (captures 10–15
  min, theme 30–45 min), so it still expires soon after access is withdrawn. A browser may keep
  showing a copy it already fetched after a host hides that capture. Only that same viewer, who
  already saw it, keeps it, and nothing new is served.
- **One storage module**, `lib/storage/r2.ts` (server-only, behind the DAL's checks), wrapping
  the S3 API with `@aws-sdk/client-s3` (checksums only when required, so a presigned PUT needs no
  checksum header). `lib/media/storage.ts` (captures) and `lib/media/theme-storage.ts` (theme)
  add the prefix to the unprefixed paths the database stores:
  - presign GET (short expiry);
  - presign PUT (type, exact length and cache policy signed);
  - get and put for server work;
  - delete by prefix (D18 permanent deletion: list, then batch delete).

  Every media call goes through it. No route talks to R2 directly.
- **Guest upload** keeps the reserve → upload → commit sequence (§6) and its idempotency rules
  unchanged. Only the upload step changes. The server issues a presigned authorization for
  exactly the reserved object key, and commit verifies the object exists (HEAD) before
  committing, as today. **Decided: one restartable presigned PUT, not multipart** (§7 "Upload").
  `lib/media/tus.ts`, `tus-js-client` and the TUS test are gone; `captures.upload.integration.test.ts`
  replaces them against real R2.
- **Theme image upload** (D19) and **D25 ZIP fetches** use the same presigned paths. The bucket
  CORS allows the app's origins for PUT and GET only. CORS is set in the Cloudflare dashboard
  (the app's R2 token is object-scoped and can't change bucket settings). Each environment's
  rule lists its own origins; the rule is in docs/progress.md.
- **Existing dev media** was copied, not dropped: `pnpm ops:copy-media-to-r2` copies exactly the
  objects committed captures and current theme images point at, idempotently, reading only from
  Supabase Storage.
- **Credentials:** `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_BUCKET`,
  server-only, never `NEXT_PUBLIC_`, read only in `lib/storage/`. They are listed in `.env.example` by name.
- **Tests:** the integration tests that touch media (captures, upload, theme, keepsakes, signage,
  gallery layouts, lifecycle deletion) run against the dev R2 bucket through `test/storage.ts`.
  Unit tests mock nothing new.

## 7i. Occasions and looks (D31) — built 2026-12-09

Product: product.md §10.1 "Occasion and look", criteria 99–104. Design: design-direction.md →
"Occasions and looks" (the looks themselves are a draft awaiting visual approval).

**Data.** `events.occasion` (closed set, default `other`, check constraint) and `events.look`
(nullable key, shape-checked only; null = follow the occasion's default). Migration
`20261209010000_occasions_and_looks.sql`, which also adds both to `support_update_event`'s
`settings_changed` allowlist. Local only: not applied to production.

**Registry (`lib/looks/`, client-safe).**

- `definitions/*.json`: one versioned file per look from a closed vocabulary, validated by
  `schema.ts` (`parseLookDefinition`) at load. Font keys come from `fonts.ts`, texture and ornament
  names from `schema.ts`/`ornaments.ts`. No CSS, no host values.
- `registry.ts`: `OCCASION_LOOKS` (each occasion's looks, default first), `PLANNED_LOOKS`,
  `isLookAllowed` (Free: any occasion's default), and **`effectiveLook({occasion, look, plan})`**,
  the one resolver every renderer uses. A chosen look wins; otherwise the occasion's default; a
  look the plan doesn't offer resolves to the occasion's default.
- `ornaments.ts`: deterministic, parametric SVG ornaments and textures. Every ornament is clipped to
  an edge band (`frameClipPath`): 40 px on keepsakes, and a per-format band inside the signage
  field. Colors come from the look palette and accent roles only.

**Where the look applies.**

- *Keepsakes:* `buildKeepsakeContext` copies `theme.look = effectiveLook(...)` into the closed
  context. Templates read it through `templates/look.ts` (`nameType`, `accentFaceType`,
  `displayName`, `lookLayers`). The canvas draws the texture first and the ornament last. The
  compositions, slots, crops and brandmark positions are unchanged. The export loads only the
  look's faces (`render.tsx`). The preview loads all seven faces lazily through `next/font/local`
  (`components/ff/keepsakes/fonts.ts`).
- *Signage:* `presentation()` in `lib/dal/signage.ts` adds the resolved look (with the Look page's
  unsaved `occasion`/`look` overrides). `layoutSignage` swaps the name face, case, tracking and
  steps (`lookRule`), the field's night and its scrim treatment, and places `layout.ornament` in
  the field's band. The scan side, plate, quiet zone, brackets, fixed copy and join line never
  change. Text is still outlined from the bundled TTFs (`signage-fonts.ts` parses each face on
  first use).
- *Guest screens:* unchanged by the look in MVP.

**Original is byte-identical.** An event with no occasion or look renders FiveFrames Original, and
`lib/looks/original-parity.test.tsx` holds every template's markup and every signage SVG to hashes
captured before looks existed (criterion 101).

**Gating (criterion 104).** A Free event can save only an occasion's default look
(`LookNotOnPlanError` in `lib/dal/events.ts`, owner and support paths), and every renderer resolves
through `effectiveLook`, so a stored non-default look is never rendered on Free: it falls back to
the occasion's default instead of failing a guest's keepsake. The host UI lists only the plan's
looks (`looksForPlan`).

**Host UI.** Create → Details has the occasion chips (skippable). Look (create and settings) opens
with `LookPicker`: occasion chips, the occasion's looks as cards (a Print keepsake DOM preview plus
the production table card or phone-screen SVG), "See all looks" grouped by occasion, and the
look's suggested color with "Use this color" (never applied by itself).

**Tests.**

- `lib/looks/looks.test.ts`: files, occasion lists, the resolver, the gate, contrast with every
  accent, font coverage, ornament determinism and clipping.
- `looks-render.test.ts`: every look × style through Satori.
- `looks-signage.test.ts`: every look × format for the layout rules and a real QR decode.
- `original-parity.test.tsx`.
- `lib/dal/looks.integration.test.ts`: columns, saves, the support log, and the Free gate at save
  and at render.

**Occasion owns layout (D33).** On top of the look, the occasion now picks the keepsake styles
(§7b "Occasion styles") and the sign's form (§7c "Occasion signs"). On the Look page, the occasion
comes first, with the copy "Sets the keepsake and sign designs for your kind of event." The look
follows with "Sets the style: type, colour and finish." The previews follow the unsaved occasion
at once: a picked style that isn't in the new occasion falls back to Print/Signature. On
`/design-system`, `?occasion=` selects the occasion for every section.

## 8. Payment

**Payment mode (decision D23).** `PAYMENT_MODE` in `lib/payments/mode.ts` is a checked-in
constant. At launch it is `manual`: there is no checkout, `startCheckoutAction` refuses, and every
event activates through §8a. The Share step subscribes to the D21 live stream, so it turns into
the QR hand-over when an operator confirms. Host and public payment copy branch on the same
constant (`PAYMENT_COPY_BY_MODE`). The rest of this section describes the `online` path, which
stays built, tested and wired, webhook included.

PayMongo Checkout Sessions (`POST /v2/checkout_sessions`). The host is shown the price breakdown
— event price, processing fees, total, refundability — from our own records before redirect, not
derived from provider UI.

Activation is **webhook-driven, never redirect-driven**: the `checkout_session.payment.paid` event
arrives at `/api/webhooks/paymongo`, where the handler verifies the `Paymongo-Signature` header
against the endpoint's signing secret, records the delivery idempotently by provider event id,
sets `activated_at`, and issues `event_token` and `gallery_token`. A host who closes the browser
mid-redirect still gets an activated event; a forged redirect activates nothing (invariant 7).

PayMongo webhook endpoints are scoped to test or live mode, so preview and production register
separate endpoints with separate secrets. Provider refunds are handled manually through the
PayMongo dashboard for MVP; the application exposes the request and reflects the resulting state
(spec §15.1).

### 8a. Manual payment and the shared activation path

product.md §7.2 adds a second path to the same activated state: an authorized operator confirming
a supplier-assisted/manual payment through the Operator Console, instead of PayMongo's webhook.
Both paths must converge on identical activation behavior (decision D16) — no separate "manual
activation" code path that could drift from the provider one.

**One idempotent `activateEvent(eventId, paymentId)` DAL function, called from two trust
boundaries:**

- The PayMongo webhook handler calls it after verifying the `Paymongo-Signature` header and
  recording the delivery idempotently by provider event id (unchanged from §8 above).
- An Operator Console server action calls it after `requireOperator()` succeeds and the
  ownership-conflict check (§5a) passes, immediately after writing the manual payment's
  `confirmed_at`/`confirmed_by` onto the `payments` row.

Both call sites hand `activateEvent` a `payments.id` — it never activates on its own inference of
"payment looks confirmed," only on an explicit, already-authorized caller telling it a specific
payment row is confirmed.

**The atomic guard is the same pattern as D13, applied to activation instead of capacity:**

```sql
UPDATE events
  SET activated_at = now(), event_token = $token, gallery_token = $gallery_token
  WHERE id = $event_id AND activated_at IS NULL
  RETURNING *;
-- zero rows returned ⇒ already activated; treat as an idempotent success, not an error.
```

A replayed PayMongo webhook and a double-clicked "confirm" button in the Console both hit this
same `WHERE activated_at IS NULL` guard, so neither can double-activate, regenerate tokens, or
corrupt lifecycle state — the exact property invariant 7 and product.md's shared-activation
requirement ask for. Because `event_token`/`gallery_token` are only ever minted inside this one
guarded statement, there is no path — provider or manual — that issues a second, inconsistent
pair of links for the same event.

**Manual refunds** follow the mirror shape: an operator-authorized server action (again gated by
`requireOperator()` and the ownership-conflict check) writes `refunded_at`/`refunded_by` on the
`payments` row and clears `activated_at`-derived link availability the same way a provider refund
already does (spec §15.1) — both refund paths converge on the same "return the event to unpaid,
disable its links" behavior, not two separate implementations.

### 8b. Operator Console

product.md §5.1 requires a small internal tool for read-mostly operational visibility plus the two
privileged mutations above. It lives at `app/(operator)/`, gated by `requireOperator()` on every
route and every server action — never by page-level UI hiding alone.

- **Event list/search and detail** read the same `events`/`payments`/`guest_sessions`/`captures`
  rows the host dashboard already reads, but **without a host-ownership predicate** — operator
  visibility is explicitly cross-host (product.md §5.1). This is a separate DAL module
  (`lib/dal/operator-events.ts`) rather than reusing the host-scoped queries, so the "no ownership
  predicate" case is never accidentally reachable from a host-facing code path, and vice versa.
- **Aggregate counts only, never guest media, on the Console's own pages.** The Console queries `count(*)`-shaped aggregates
  over `captures` (per product.md §5.1.2) and never selects or signs a URL for an individual
  capture's storage object. There is no DAL function an operator route could call to obtain a
  capture's signed image URL — the capability simply does not exist on that code path, rather than
  being hidden by the UI.
  - This is a good-faith design boundary, not a claim of technical exfiltration-proofing: the
    Console runs on the same service-role-keyed DAL as everything else, so the boundary is "this
    module never mints media URLs," not a separate credential that literally cannot. That is the
    same honest framing §10 already applies to RLS.
- **Payment ledger** (`/operator/payments`, D23): a read over `payments` rows that took money
  (`confirmed_at` set, or provider `paid`/`paid_duplicate`), joined to the event through
  `payments_event_id_fkey`. Two foreign keys link the tables, so the embed must name it. Each
  row becomes a payment line, plus a negative refund line dated `refunded_at`. Months and totals
  use Asia/Manila. The CSV route (`/operator/payments/export`) runs `requireOperator()` itself.
  Read-only, and no new table (D17).
- **Confirm manual payment / record manual refund / override guest capacity** are the only
  mutations the Console exposes (§8a, §6a). Every other field the Console displays is read-only from this surface. Changing an
  event's settings or hiding photos happens in support access on the host's own pages (§5b,
  planned), never in a Console-side editor. Ownership, plan, deletion and original downloads stay
  host-only (product.md §5.1.2).
- **Support access entry (D27, built):** the event page has "Open in support access" and the
  event's `support_actions` log with each operator's email, newest first.

- **Capacity on the event page (D24):** plan, `guest_session_count` of `guest_session_cap`, a
  "Raise capacity" form (new cap and a required reason, refused for the operator's own event),
  and the history read from `capacity_overrides`, newest first, starting from the plan default.
  Confirm manual payment shows the event's chosen plan and pre-fills its list price as the
  amount, which the operator can change for an agreed amount (D23 consequences).

**Event signage (product.md §11.3)** is rendered from the event's `event_token`. Downloads exist
only after activation. Theming and host-only Draft previews with a placeholder QR are covered in
§7c.

### 8c. Plans and Free activation (D24)

product.md §15.3. Three plans, one closed registry, server-enforced (invariant 15).

**Registry.** `lib/plans/registry.ts` replaces `EVENT_PRICE_*` in `lib/payments/pricing.ts`. No
`server-only` import, for the same reason as the old price constant (Share step, Console,
marketing and DAL all read it):

```ts
PLANS = {
  free:        { priceCentavos: 0,     guestSessionCap: 10,  hostedAccessDays: 7,   tableNumberCards: false },
  intimate:    { priceCentavos: 49900, guestSessionCap: 100, hostedAccessDays: 183, tableNumberCards: true  },
  celebration: { priceCentavos: 139900, guestSessionCap: 300, hostedAccessDays: 365, tableNumberCards: true  },
}
```

Plan ids are registry keys and never reach the UI raw. Labels come from a label map (CLAUDE.md
"labels, not identifiers"). `HOSTED_ACCESS_DAYS` leaves `lib/events/policy.ts`, and
`GRACE_PERIOD_DAYS` (30) stays there because it is the same on every plan.
`EXPIRY_WARNING_DAYS_BEFORE` (30) also stays: on a 7-day Free event it simply makes the warning
visible from activation, which is what product.md §15.2 asks for. Marketing pricing copy reads
the registry, and `content.test.ts` keeps forbidding "renew" and any mention of Google Drive
until §7e ships.

**Choosing.** `events.plan` is null on a new draft. The Share step asks for a plan before
anything else and offers Free only while `hosts.free_event_claimed_at` is null. The host can
change it until activation. A provider checkout created under one plan writes `payments.plan`.
Changing `events.plan` afterwards supersedes that pending checkout (the existing
`supersedeSiblingPendingCheckouts` path), so the new plan gets a new checkout.

**Activation takes its plan from what was bought, not from the draft.** `activateEvent` changes
from `(eventId, paymentId)` to `(eventId, source)`, where `source` is
`{ kind: 'payment', paymentId } | { kind: 'free' }`. The one guarded update stays the one
guarded update:

```sql
UPDATE events
  SET activated_at = now(), event_token = $t, gallery_token = $g,
      activating_payment_id = $payment_id_or_null,
      plan = $plan,                       -- payments.plan, or 'free'
      guest_session_cap = $plan_cap,      -- PLANS[plan].guestSessionCap
      hosted_until = now() + $plan_days,  -- PLANS[plan].hostedAccessDays
      grace_until = hosted_until + 30 days
  WHERE id = $event_id AND activated_at IS NULL
  RETURNING *;
```

A late webhook for a superseded Standard checkout therefore activates Standard, which is what
was paid for, even if the draft now says Premium. A paid plan can't be activated without its
payment row, and the Free branch hardcodes `'free'`.

**Free: claim, then activate.** "Once per account, ever" is its own atomic guard on the
`hosts` row, the same pattern as D5/D13/D16. It is never a count of Free events:

```sql
-- claim_free_event(p_host_id, p_event_id): one statement
UPDATE hosts
  SET free_event_claimed_at = coalesce(free_event_claimed_at, now()), free_event_id = p_event_id
  WHERE id = p_host_id
    AND (free_event_claimed_at IS NULL OR free_event_id = p_event_id)
    AND EXISTS (SELECT 1 FROM events
                WHERE id = p_event_id AND host_id = p_host_id AND activated_at IS NULL)
  RETURNING free_event_id;
-- zero rows ⇒ Free already used on another event, not this host's event, or the event is
-- already active → refuse. An already-active event can never consume the Free event.
```

`activateFreeEventAction` checks ownership with `getEventForHost`. If the event is already
active on `free` (a repeated tap after success), it returns success without claiming. Otherwise
it claims, then calls `activateEvent(eventId, { kind: 'free' })`. The claim is idempotent for the same event. A retry
after a crash between the two statements re-claims the same event and activates it, so a
failure can't burn the Free event without producing it. Two drafts racing for Free serialize on
the `hosts` row, and exactly one wins.

**Refunds and Free.** There is no payment row, so the Console offers no refund on a Free event.
The refund path refuses `plan = 'free'` explicitly anyway.

**`activating_payment_id` can now be null on an active event.** Every reader that assumed an
active event has an activating payment must handle Free: `deriveDraftPaymentState`, the
Console's payment panel and refund action, the ledger (which is unaffected, since it reads
`payments`), and lifecycle derivation (which keys off `activated_at`, so is also unaffected).
The slice greps for `activating_payment_id` and covers each reader with a test.

**Existing rows.** The migration backfills activated events to `plan = 'celebration'` (they were
sold as ₱999 / 12 months) and leaves their stored cap (250) and `hosted_until` alone. Drafts
stay null. Existing `payments` rows backfill to `'celebration'`. Activation therefore never
lowers a live event's cap.

**As built (Slice 20, paid plans only):**
- Migration `20261011000000_event_plans.sql` is additive, because Vercel Production still serves
  older code against the dev database. `payments.plan` is nullable, and the plan-aware
  `begin_provider_checkout_for_plan()` sits beside Slice 8's `begin_provider_checkout()`
  rather than replacing it. Once no deployment runs pre-plans code: make `payments.plan` NOT
  NULL and drop the old function (docs/progress.md, release follow-ups).
- `activateEvent(eventId, paymentId)` keeps its signature for now. It reads `payments.plan`
  (scoped to the same event, so a foreign payment id throws) and stamps plan, cap,
  `hosted_until` and `grace_until` in the one guarded update. The `{ kind: 'free' }` source
  arrives with Free in Slice 21.
- The checkout function reads `events.plan` under the event-row lock and supersedes a pending
  checkout made for a different plan. The caller expires that session at PayMongo
  afterwards, best-effort. `startCheckoutAction` redirects to the Share step when no paid plan
  is chosen.
- Manual confirm refuses with `plan_not_chosen` and records `payments.plan`. The Console form
  posts the plan it showed, and the action refuses if the host switched since, because the
  operator agreed an amount for a specific plan.
- `setEventPlan` (`lib/dal/events.ts`) is owner-scoped with `activated_at IS NULL` in the same
  statement. The Share step's `PlanPicker` saves on change, with a no-JS submit.
- `Plan.features` (`printSignage`, `allKeepsakeStyles`, `tableNumberCards`)
  describes Free's lighter event (product.md §15.3.1, D24 amendment). Marketing reads it now.
  Slice 21 enforces it on the server for Free events, each at the existing gate:
  - the signage download route refuses print formats;
  - keepsake render routes refuse non-preselected styles.
- Marketing reads `MARKETING_PLANS` (Free, Standard, Premium). It shows Free ahead of Slice
  21 at the user's request, so the site must not be deployed until Slice 21 lands.
  `content.test.ts` forbids literal guest counts, "one price"/"no tiers", "renew" and
  "Google Drive".

**As built (Slice 21, Free):**
- **The claim and the activation are one transaction, not two statements.** The design above
  claims, then activates. That leaves a gap: an operator confirming a payment for the same
  draft between the two would burn the account's Free event on a paid event. Migration
  `20261011010000_free_event.sql` therefore moves the one guarded update into
  `activate_event()`, which every source now calls through `activateEvent(eventId, source)`
  (`{ kind: 'payment', paymentId } | { kind: 'free' }`). For Free it:
  1. locks the `hosts` row first, so two Free activations on one account queue instead of
     deadlocking on each other's events;
  2. refuses (`free_event_unavailable`, P0005 → `FreeEventUnavailableError`) when the claim
     names another event;
  3. runs the guarded `WHERE activated_at IS NULL` update with plan `'free'` and no payment;
  4. if that update hit a row, claims the host row and clears `plan = 'free'` on the host's
     other drafts.
  An event a payment already activated touches no claim, and a repeated tap is zero rows plus
  an unchanged claim. The function also refuses a paid plan without a payment, and Free with
  one.
- `hosts.free_event_claimed_at` and `free_event_id` have a both-or-neither check and no foreign
  key. `isFreeEventAvailable(hostId)` reads them.
- Choosing Free is `choose_free_plan()`. It sets `plan = 'free'` on an owned draft only while
  the account is unclaimed (`for share` on the host row). Choosing activates nothing:
  `activateFreeEvent(hostId, eventId)` (owner-checked) does that, from the Share step's
  "Activate free event".
- Readers of a null `activating_payment_id`:
  - the webhook now flags any payment that didn't activate the event as `paid_duplicate`,
    including one that lands after a Free activation, which also supersedes pending checkouts;
  - `recordManualRefund` refuses `plan = 'free'` (`free_event`);
  - the Console shows "Free · Activated" and offers no refund.
- Free's limits are gated where the bytes are served, from `eventPlanFeatures(event)`:
  - `isSignageFormatAllowed` in both signage reads (download and preview): digital only;
  - `isStyleAllowed` in both keepsake routes: Print and Signature only.
  The host and guest screens list only `signageFormatsFor` / `stylesForPlan`. A draft that chose
  Free previews Free's set, and a draft with no plan previews the paid set.

---

## 9. Reliability

Venue conditions are assumed hostile. The design choices that follow from that:

- **Resumable or safely restartable uploads** — TUS for large files, signed upload URLs otherwise.
- **Idempotency from the first request** — the client-generated `reserve_key` means a retry, a
  double tap, or a request that timed out after the server committed it all collapse onto one slot.
- **Reservation TTL** — an abandoned upload cannot permanently strand a frame.
- **No client-side source of truth** — remaining frames are always read from the server. A stale
  or lying client cannot exceed the allowance.
- **Server-state reconciliation on return** — a guest reopening the app sees whatever the server
  says; there is no local queue to reconcile, so "committed or not, never both" is trivially true.

### Realtime

**Server-mediated SSE, with polling as the fallback (decision D21, superseding D9's polling-only
posture).** Realtime is a quality expectation, not a correctness dependency (product.md §11.4).

```
Browser (EventSource) ──▶ GET /events/[eventId]/live ──▶ DAL getDashboardVersion ──▶ Postgres
        ▲                    host session + ownership       (every 3 s, server-side)
        └── "version changed" ──▶ router.refresh() ──▶ server components re-read via the DAL
```

- **The browser talks only to this app.** The route requires a verified host session and the DAL
  ownership predicate. A malformed id, a missing event and another host's event all get the same
  404. No Supabase client, key or session reaches the browser (§3, D3/D4).
- **The stream carries an opaque version hash, not dashboard data.** On a new hash, the client
  refreshes the page, and every number is re-read on the server. Nothing is counted from
  messages, so duplicate or missed messages can't corrupt what the host sees.
- **Change detection is server-side polling.** The route re-reads the version every 3 s and
  emits only on a change. The version covers the event row (`updated_at` moves on every write,
  including joins), the derived lifecycle and reveal state (so time-based transitions with no
  write are noticed), and committed, hidden and favorited capture counts.
- **Bounded:** each stream ends itself after 240–270 s, under `maxDuration = 300` (Vercel Fluid
  compute's default). EventSource reconnects after 3 s. Heartbeat comments are sent after 25 s of
  silence. The client closes the stream while the tab is hidden, and backs off (15 s → 5 min)
  after repeated failed attempts or a non-200 answer.
- **Polling stays underneath:** every 8 s (15 s on Photos) while the stream isn't delivering, and
  every 60 s as reconciliation while it is. It pauses while hidden, and refreshes on return or
  `online`. Every background refresh is gated on a tiny `HEAD` probe to the same route. A failed
  refresh request makes Next fall back to a full browser navigation, which would leave an
  offline tab on the browser's error page.
- **Supabase Realtime is still not a drop-in.** Client-side Realtime would ship a Supabase client
  and key to the browser and make RLS load-bearing (§10). That remains a security-model revision
  requiring its own decision. D21 deliberately avoids it.

---

## 10. Security and privacy model

| Control | Where it lives |
|---|---|
| Host owns event | DAL ownership predicate on every event query |
| Operator authorization | `requireOperator()` reads the `operators` table for the authenticated Supabase Auth user on every Console route/action (§5a); never a client-asserted role |
| Operator/host conflict of interest | DAL equality check (`event.host_id !== operatorUserId`) on manual-payment confirm and manual-refund mutations (§5a) |
| Operator support access (planned) | `getEventAccess` role check per DAL function, owner-only functions untouched; each change and its `support_actions` entry in one transaction; display derivatives in the grid; originals and keepsakes only through logging paths (D30); log visible to the host (§5b, D27) |
| Guest scoped to one event | Signed cookie bound to `guest_session_id` + `event_id` |
| Capture gate | Server-side re-check of paid/active/open on **reserve and commit**, not just page render |
| Media privacy | Short-lived presigned URLs minted after an access check; one private R2 bucket (`captures/`, `theme/`), no public access, no custom domain |
| Theme image | Private bucket; signed URL only after the surface's own check (§7a table); never for the Console's own pages; server-chosen paths; SVG never accepted |
| Keepsake isolation | Per-request check of own committed, non-hidden capture (Single-photo) or the server-derived five eligible captures of the cookie's own session (Full Set), + sharing toggle + lifecycle, re-confirmed before responding (§7b); closed render inputs (no display name, links, tokens; no message in a Full Set) |
| Signage / preview QR | Live QR only from an activated event's token; Draft previews use the URL-less `preview` type (§7c) |
| Live dashboard stream | Host session + DAL ownership predicate on connect, ownership re-read on every server tick; sends only an opaque version hash; no browser Supabase client (§9, D21) |
| Link secrecy | 128-bit tokens, unique-indexed, rotatable |
| Secrets | Server-only env vars, read only in `lib/dal/` and `lib/auth/`; no secret is ever `NEXT_PUBLIC_` |
| Server-only enforcement | `import 'server-only'` on DAL modules |

### What RLS does and does not protect

Being precise here matters, because the convenient version of this claim is false.

Supabase ships two classes of credential, and they behave differently:

- The **anon / publishable key** maps to the `anon` Postgres role, which **is** subject to RLS.
  With RLS enabled and no permissive policies, that key reaches no table data.
- The **service role / secret key** maps to a role carrying the `bypassrls` attribute. It
  **ignores RLS entirely.** Supabase's own guidance is to use it only for server-side work and
  never to expose it to a browser.

Our DAL uses the service role key. **RLS therefore protects nothing on our primary access path** —
every row the DAL touches is reachable regardless of policy. Enabling deny-all RLS is still
worth doing, but for one specific reason: it means that if an anon key is ever introduced and
leaked, or a client-side Supabase call is added by mistake, that path yields nothing. It is
insurance against a future error, not a check on the code we are writing.

The practical consequence: **DAL discipline is the security model.** Ownership predicates and
`import 'server-only'` are load-bearing, and the service role key is the single most sensitive
secret in the system.

### Keepsake, theme and preview threat model

The Single-photo route takes a capture id and authorizes it against the requesting guest's own
session. The Full Set route takes no capture ids at all: the server derives the five from the
cookie's session. Neither loads another session's captures or consults gallery visibility, so
making a keepsake before reveal cannot leak the gallery (invariant 14, criteria 29 and 56). The paths this
feature adds, and what closes each one:

| Threat | Mitigation |
|---|---|
| Reading another event's theme image | Private bucket, UUID path, signed URLs only after owner/token/granted-gallery check; the locked gallery never loads it |
| Keepsake of another guest's, hidden, or another event's photo | DAL predicate on `(capture id, guest session, event)` + committed/not hidden/not deleted, re-checked every request; generic not-found |
| Full Set mixing sessions or events, or substituting another guest's photo | No client-supplied capture ids; `getFullSetSources` selects by both `guest_session_id` (from the signed cookie) and `event_id`, and requires exactly five eligible rows, with no partial result |
| Stale Full Set after a hide | Eligibility re-derived from current rows on every request and re-confirmed after the render, before responding. Bytes already on the guest's device can't be revoked (bounded to one open picker, §7b) |
| Bypassing the sharing toggle | Checked server-side in the route, not only by hiding the button |
| Enumerating cached derivatives | None exist — keepsakes and signage are never persisted |
| Stale signed URLs | Existing short TTL; replace/remove prunes the object, so old URLs die then |
| Private data leaking into a keepsake | Closed `KeepsakeInput` (no display name, tokens, links, counts, host data); JPEG re-encode carries no metadata; theme image EXIF stripped at ingest |
| Preview becoming real access | URL-less `preview` QR type; no temporary token; preview responses are inline-only and host-owned |
| Cross-host theme edits | Ownership predicate on every theme mutation; server-generated upload path; commit verifies the path is under that event's folder |
| Text injection into images | Satori takes React text nodes (no markup parsing); SVG interpolation always via `escapeXml`; hashtag charset-validated; accent is a registry key, never raw CSS |
| Hostile image files | SVG never accepted; decode-pixel cap; single-frame check; size and type signed into the presigned PUT, so R2 refuses anything else |
| Render-endpoint abuse | Bounded work per request (a Full Set reads five sources, so about 5× a Single-photo render's I/O), cookie + capture authorization; no dedicated limiter in MVP (product.md allows ordinary fair use). Watch pilot logs and add a simple per-session limit if needed |

---

## 11. Testing strategy

Weighted toward the invariants, not toward coverage percentage.

**Local test database (2026-12-09).** `.env.local` points at production, so tests never read it.
- `pnpm test` runs unit tests only (`vitest.config.ts` excludes `*.integration.test.ts` and loads
  no env file).
- `pnpm test:integration` (`vitest.integration.config.ts`) runs the integration suites against the
  local Supabase from `supabase start` (Docker), with settings only from `.env.test.local` (copy
  `.env.test.example`). `test/integration-guard.ts` refuses to start unless the Supabase URL and
  any storage endpoint are loopback addresses, and refuses any setting or legacy service key that
  names the production project. Suites get a 60 s test timeout.
- Local storage: the local Supabase's S3-compatible endpoint stands in for R2. `lib/storage/r2.ts`
  takes an optional `R2_ENDPOINT` (and `R2_REGION`) for this only; deployed environments leave it
  unset. The bucket `fiveframes-local` is declared in `supabase/config.toml`.
- `supabase/roles.sql` (local only, run before migrations) restores the default grants the
  production project was created with. Newer local stacks grant the API roles nothing, which
  would make even the service role fail where production works.
- Migrations: `supabase migration up --local` or `supabase db reset --local`. Never `--linked`
  without the user's approval: the linked project is production.

- **Integration tests against a real Postgres** (Supabase local or a dev branch) for the frame
  mechanism: concurrent reserve storms, duplicate reserve requests sharing one `reserve_key`,
  retry-after-failure, abandoned reservation expiry, moderation-does-not-restore-a-frame. These
  are the tests that matter most.
- **Unit tests** for lifecycle state derivation, token handling, and access decisions.
- **Event Theme & Keepsakes** (D19): the registry has exactly five styles; the `KeepsakeInput`
  builder never includes display name, links or tokens; every curated accent clears contrast;
  hashtag validation; signage QR plate/quiet-zone/no-overlap per format; the `preview` QR carries no
  URL and does not decode; integration tests for keepsake authorization (other guest, hidden,
  deleted, sharing off, expired event) and for theme replace/remove leaving exactly one object and
  deletion (D18) emptying the theme folder; originals are byte-identical after keepsakes are made.
  Each style is rendered to image for portrait/landscape/square, with and without theme image,
  hashtag and message, then human-inspected against its DOM preview.
- **Full Set keepsakes** (D20): exactly five Full Set styles, and style ids are unique across both
  families; every Full Set entry has five in-bounds, non-overlapping slots; the signature style has
  two landscape, two portrait and one square slot, with slot 5 square and no four corners meeting;
  `coverCrop` is deterministic and matches CSS `object-position` semantics; the Full Set input has
  no message field and none of the forbidden keys. Integration against real Postgres: fewer than
  five committed captures, one hidden, one deleted, another session's or event's captures, sharing
  off, an expired event, and a Single-photo style id on the set route are all refused; hide →
  refused, unhide → the same five in the same order; order is stable under equal `committed_at`
  (falls back to `slot_index`); a hide between render and response returns not-found; no row or
  object is written and no frame is consumed. Each Full Set style is rendered for all-portrait,
  all-landscape and mixed sets, with and without theme image and hashtag, then human-inspected
  against its DOM preview.
- **Plans (D24)**, integration against real Postgres, required by CLAUDE.md for activation and
  capacity changes:
  - concurrent Free activation of two drafts of one host: exactly one activates;
  - a double-tapped Free activation of one draft: one activation, same tokens;
  - Free is refused after its event is deleted, and on another host's event;
  - payment activation stamps `payments.plan`, not a later-changed `events.plan`, and stamps the
    plan's cap and `hosted_until`;
  - a Free event has no refund path;
  - joins at exactly 10, 100 and 300 under concurrency.
- **Capacity override (D24)**, same requirement:
  - two concurrent overrides serialize, and each log row's `previous_cap` is the cap it replaced;
  - joins racing an override never exceed whichever cap is in force;
  - raise-only, blank reason, own event, unactivated event and > 5,000 are all refused;
  - the service role can't update or delete a log row, and a host-account cascade still removes
    it.
- **Support access (D27, planned), integration tests against real Postgres:**
  - every function on the "can" list works for an operator, and writes exactly one entry in the
    same transaction (a forced log failure leaves the change unapplied);
  - every function on the "can't" list refuses an operator, called directly, not just hidden in
    the UI: plan, checkout, refund request, event and photo deletion, favorite, original and ZIP
    signing;
  - a non-operator, non-owner gets not-found from every migrated function;
  - an operator on their own event gets `owner`, and nothing is logged;
  - the photo view signs display derivatives only, and logs once per 30-minute window;
  - a support change to the event date that crosses a UTC day boundary round-trips in the
    event's timezone;
  - the host's list shows labels and no operator identity; the log is append-only like
    `capacity_overrides`.
- **Time sections (D24), unit tests:**
  - hour buckets in a non-Manila zone;
  - a photo just before and just after local midnight, which must land in different sections
    with the day label shown (the day-boundary case);
  - a DST repeated hour;
  - contiguity under the gallery order;
  - "Show more" appending to the last section.
- **Table-number cards (D24):**
  - layout geometry and real-decoder checks for the format;
  - count bounds;
  - every card encodes the same capture URL;
  - the 100-card ZIP stays under 4 MB.
- **`pnpm typecheck` and `pnpm lint`** on every change.
- **Manual device validation** on real iPhone and Android hardware, including in-app browsers,
  starting in the first capture slice rather than at final QA (see roadmap). It is human-run and
  is not automated.

---

## 12. Deployment and environments

- **Production:** Vercel project + Supabase production project (`ap-southeast-1`).
- **Preview:** Vercel preview deployments against a Supabase development project. Real managed
  infrastructure rather than local replicas, so behavior matches production — with PayMongo
  test-mode keys and a test-mode webhook endpoint.
- **Local:** there is no separate dev project yet (progress.md). `.env.local` is production, so
  integration tests and local end-to-end runs use the local Supabase in Docker (§11).
- Schema changes are migrations in `supabase/migrations/`, applied forward. No ad-hoc dashboard edits.

**Function region:** functions run in Singapore (`sin1`), next to Supabase in `ap-southeast-1`,
pinned by `"regions": ["sin1"]` in `vercel.json`. Until 2026-12-08 they ran in Vercel's default
US East region (`iad1`, found in Slice 16), so every query and storage read crossed the Pacific.
Keep the function region and the database region together.

The development Supabase project (`five-frames-dev`) is provisioned (Slice 1). Vercel, production
Supabase, and PayMongo are not yet provisioned — each happens in the slice that first requires it.

### Observability

Vercel logs plus structured server-side logging on the capture lifecycle (reserve, upload
outcome, commit, expiry reason) — cheap, and the only way to see what venue networks are
actually doing to uploads. Error tracking (Sentry or similar) is added when there is real
traffic to track, not before.

---

## 13. Technical risks

| Risk | Impact | Response |
|---|---|---|
| In-app browsers (FB/Messenger/IG) restrict camera, file picker, or direct storage upload | Core guest flow broken for a large share of PH users | Validated inside the first capture slice, on real devices, as an exit condition — not deferred to final QA |
| HEIC conversion needed and expensive or lossy | Photo pipeline rework | Materialized in Slice 15: the prebuilt `sharp` can't decode HEVC HEIC. MVP accepts JPEG/PNG/WebP directly and relies on browser conversion where it happens (§7 "HEIC/HEIF"); no client conversion or custom image stack. Originals stay untouched; the derivative path is isolated behind `lib/media/` |
| Venue network worse than resumable upload can absorb | Guests lose captures | Reservation TTL guarantees no permanently lost frame; measure real failure rates during capture-slice device testing |
| Operator account compromised (once support access lands, §5b) | One login reaches every event's settings and photos, originals included (D30) | Few operators, granted only by the checked-in script (D15); no deletion in support access; every action, photo view, download and keepsake logged and shown to the host. Slice 27 decides whether operator accounts need a second factor |
| Service role key exposure | Total data compromise — RLS does not stop it (§10) | Server-only modules, no `NEXT_PUBLIC_` secrets, key never referenced outside `lib/dal/` and `lib/auth/` |
| Plan capacities (up to 300 sessions, 1,500 captures) not yet load-tested; no load test has run at any size | Join/reserve contention or storage throughput surprises at a big Premium event | Load-test the Premium cap (300 joins, then captures) against a preview deployment before launch. Operators can raise a cap, so the test also covers a few hundred above 300 |
| Free event abused through new accounts | Free storage and hosting for repeat users | Email-confirmed sign-up, 10 sessions and 7 days bound the value. Accepted (product.md §19) |
| PayMongo merchant onboarding requires completed KYC | Blocks payment slice, not development | Capture slices are built before payment; activation is gated by `activated_at`, seeded directly in dev |
| Bulk download of a full event exceeds serverless limits | Host cannot get their media conveniently | D25: ZIP parts of up to 500 built in the browser (§7 "Bulk download"), with the one-by-one fallback below. Previously: MVP ships sequential signed-URL downloads (host "Download all" and guest "Download my photos" share `lib/media/save-files.ts`: each original is fetched in full and saved from a blob before the next starts, because a link navigation per file let later ones cancel earlier ones, HOST-10); server-side archive is a known follow-up |
| Keepsake render latency/cost higher than assumed (Single-photo target: p95 well under ~2 s, output a few hundred KB; Full Set gate in §7b: p95 ≤ 2.5 s warm, ≤ 5 s cold, ≤ ~800 KB) | Slow share/save on venue networks | Slice 16 measurement gate (§7b). If the Full Set misses it after tuning, add content-addressed persistence for that family (D19's runner-up) via a new decision; the render input is already deterministic |
| Geometric Full Set crops cut people out (a portrait photo in a landscape slot keeps about half its height, or less at extreme ratios) | Full Sets look careless | Deterministic cover crop with a top-biased focus (§7b); design avoids extreme slot ratios and compositions that need a perfect crop; human review of mixed-orientation renders in Slice 16. No content analysis in MVP |
| DOM preview ≠ Satori export for a style | Guest/host sees one thing, gets another | Satori-subset CSS only; per-style visual parity check in Slice 16; fallback to small server-rendered previews from the same templates |
| iOS/in-app browsers reject `navigator.share` after async work, or block blob saves | Share/save fails for some guests | Bytes fetched on style selection, before the Share tap; `?download=1` navigation for save; verified on real devices in Slice 16 |
| Theme image degrades signage scannability | Guests can't join | Fixed QR plate outside theming; per-format geometry tests; human print-and-scan in Slice 17 |
