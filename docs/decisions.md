# FiveFrames — Decision Log

Consequential decisions only. Ordinary engineering choices are not recorded here.
Product decisions live in [docs/product.md](./product.md); how the system is built lives in
[docs/architecture.md](./architecture.md).

Status values: **Proposed** (awaiting user approval) · **Accepted** · **Superseded**

> **Baseline approved 2026-09-21.** D1–D11 are Accepted and are the standing architecture for
> implementation. Revisiting an accepted decision means superseding it with a new entry that
> records what changed and why — not editing it in place.

> Re-baselined 2026-09-21 against the five-photo, no-video specification. The log was renumbered
> rather than amended, because no decision had been accepted at that point. The previous
> video-provider decision is deleted outright, not carried as future infrastructure:
> [product.md §18](./product.md) states the MVP architecture reserves nothing for video.

---

## D1 — Supabase as the primary backend platform

> Amended by D26 (2026-10-11, planned): file storage moves to Cloudflare R2. Postgres, Auth and
> the DAL stay on Supabase.

**Status:** Accepted (2026-09-21)
**Context:** The spec requires Postgres-grade consistency for frame limits, host accounts, and
private object storage with direct browser upload. It names Supabase as an obvious candidate but
does not commit to it.
**Decision:** Use Supabase for Postgres, host auth, and photo storage. Region `ap-southeast-1`
(Singapore), the closest to the Philippine market.
**Reasoning:** It covers all three needs with one vendor and one bill, and the alternative —
assembling Neon or RDS plus an auth provider plus S3 — adds integration surface without solving
anything the spec asks for. The lock-in is mostly at the auth layer; Postgres and object storage
are portable.
**Alternatives:** Separate best-of-breed services. Rejected as more moving parts for a product
whose spec explicitly asks for as few as practical.

---

## D2 — PayMongo for payment

**Status:** Accepted (2026-09-21)
**Context:** GCash, Maya, and cards must all work for the Philippine launch. The spec names
PayMongo as plausible but not required.
**Decision:** PayMongo, using hosted Checkout Sessions (`POST /v2/checkout_sessions`) with signed
webhooks.
**Evidence (first-party):** PayMongo's own documentation lists GCash, Maya, GrabPay and ShopeePay
under e-wallets and Visa/Mastercard under cards; documents the Hosted Checkout quick start with
`checkout_session.payment.paid` as the confirmation event; and documents per-endpoint webhook
secrets with a `Paymongo-Signature` header for verification. Webhook endpoints are scoped to test
or live mode separately.
**Reasoning:** Covers all three required methods natively, is a Philippine-domiciled provider with
peso settlement, and the hosted Checkout Session flow keeps card data entirely out of our system.
No concrete problem exists that would justify looking further.
**Dependency:** Requires a PayMongo account with KYC completed — a real-world prerequisite the
code cannot work around.

---

## D3 — Guest sessions are our own signed cookie, not Supabase anonymous auth

**Status:** Accepted (2026-09-21)
**Context:** Guests are anonymous, per-browser, per-event, and never create accounts. Supabase
offers anonymous auth, which would make guests first-class Postgres identities.
**Decision:** Issue our own httpOnly, Secure, SameSite=Lax signed cookie carrying a
`guest_session_id`, backed by a `guest_sessions` row.
**Reasoning:** Anonymous auth would create one throwaway auth user per guest per event —
thousands of rows of permanent identity debt for sessions that are explicitly disposable — and
buys nothing, because guests never query Postgres and never use Supabase Auth. Every read and
write of guest data is mediated by the DAL.
**Boundary, stated precisely:** guests *do* have one direct interaction with Supabase — they
upload bytes straight to Storage, which the spec requires. That happens only under a server-issued
upload authorization scoped to a single object path (D7). It is a per-upload capability, not a
client library and not database access.
**Consequence (important):** guests are not Postgres roles, so RLS cannot express guest
permissions. See D4.

---

## D4 — Authorization lives in a server-side Data Access Layer; RLS is narrow insurance, not a backstop

**Status:** Accepted (2026-09-21)
**Context:** Follows directly from D3.
**Decision:** All data access goes through `lib/dal/` on the server using the service role key.
The browser never receives a Supabase client, never queries Postgres, and never uses Supabase
Auth; its only direct contact with Supabase is uploading bytes to Storage under a server-issued,
path-scoped upload authorization (D7). RLS is enabled with deny-all policies on every table.
**Evidence (first-party):** Supabase documents that the service role key authorizes through a
Postgres role carrying `bypassrls` and therefore **skips RLS entirely**, while the anon/publishable
key maps to the `anon` role, which is subject to RLS — "no data is accessible through the API
when using a publishable key, until you create policies." Its guidance is to never use a secret
key in the browser.
**Reasoning:** One authorization model is safer than two partially-overlapping ones. A split
model — RLS for hosts, DAL for guests — invites the failure where a rule is enforced in one path
and forgotten in the other.
**What deny-all RLS actually buys us — stated accurately:** nothing on our primary path, because
the service role key bypasses it. It is insurance against a *future* mistake: if an anon key is
ever introduced and leaked, or someone adds a client-side Supabase call, that path yields nothing.
An earlier draft of this log claimed RLS meant "a leaked key still yields nothing," which is false
for the one key that matters most.
**Trade-off:** DAL discipline is the security model. Ownership predicates on every event query,
`import 'server-only'` on DAL modules, and protecting the service role key are all load-bearing.

---

## D5 — The five-frame limit is enforced by a database constraint, not application logic

**Status:** Accepted (2026-09-21)
**Context:** Product invariants 1–5 require that a guest session never exceeds five committed
photos, under concurrency, rapid repeated taps, and retries.
**Decision:** A reserve → upload → commit flow, with a check constraint restricting `slot_index`
to 0–4 and a partial unique index on `(guest_session_id, slot_index)` over live statuses.
**Reasoning:** Counting rows in application code and then inserting is a race. Making the limit a
constraint means concurrent requests collide in Postgres and lose, regardless of what the
application code does. The strongest guarantee available is the one that does not depend on
correct code paths.
**Note on the revised allowance:** with video removed there is a single kind of capture, so the
slot key loses its `kind` component and the schema gets simpler — five slots, one index, no
per-kind branching anywhere in the mechanism.
**Alternatives:** Advisory locks (correct but easy to bypass by forgetting to take one);
`SELECT count(*)` then insert (racy); serializable isolation everywhere (heavier, and still
application-dependent).

---

## D6 — The reserve idempotency key is generated by the client before the first request

**Status:** Accepted (2026-09-21)
**Context:** Invariant 3 requires that retrying a submission never produces a duplicate capture.
**Decision:** The client generates a `reserve_key` UUID at the moment the guest taps confirm,
before any network request, and sends it with the first reserve attempt and every retry. A unique
index on `(guest_session_id, reserve_key)` makes reserve idempotent; conflicting inserts return
the existing row.
**Reasoning — this corrects a real defect in the earlier baseline.** That draft had the server
mint the key *during* reserve. Two concurrent requests from one double-tapped confirm button
would then mint two keys, take the row lock in turn, and claim two **different** slots —
consuming two of the guest's five frames for one intended photo. Invariant 1 would still hold
(never more than five) while invariant 3 silently broke, and the product's scarcity mechanic
would be quietly unfair to the guest. Idempotency has to exist before the first request reaches
the server, which means the client has to own the key.
**Semantics:** one `reserve_key` identifies **one capture attempt** and maps to at most one
`captures` row for its lifetime. It is created and persisted before the first network request —
persisted, not held in memory, so it survives a reload or a backgrounded browser. Every duplicate
confirm action and every retry for that attempt reuses it; a different photo is a different
attempt with a fresh key.
**Expired reservations are terminal for their key.** If a retry arrives after the reservation has
lapsed, the server does not revive the row, reassign its slot, or allocate a second slot under the
same key — it reports the attempt as lapsed and the client starts fresh with a new key. Commit is
likewise refused for a lapsed reservation. Without this rule, "the same key came back" would have
an undefined answer precisely in the slow-network case the product has to survive. The guest loses
nothing: the released slot is free, so the fresh attempt takes one and net consumption is still
exactly one frame per photo. Full status table in architecture §6.

---

## D7 — Direct-to-storage photo upload via signed upload URLs, with TUS for large files

> Superseded in part by D26 (2026-10-11, planned): photo storage moves to Cloudflare R2, which
> has no TUS. Direct-to-storage under a server-issued, per-object authorization stays.

**Status:** Accepted (2026-09-21)
**Context:** The spec fixes two requirements: large media uploads go directly to storage rather
than through the application server, and uploads must be resilient to interruption on weak venue
connections. With video removed, this is now the only upload path in the product, so it carries
the whole reliability story.
**Decision:** Mint short-lived signed upload URLs server-side; upload directly from the browser.
Use Supabase Storage's TUS resumable protocol for large files, standard signed upload otherwise.
**Evidence (first-party):** Supabase documents `createSignedUploadUrl` as a way to give users
time-limited upload URLs without exposing primary credentials; documents TUS support for
resumable uploads, recommended above ~6MB; and states the constraints — 6MB fixed chunk size and
`409 Conflict` on concurrent uploads to the same path.
**Two distinct lifetimes, not one:** a `createSignedUploadUrl` token is valid for **2 hours**,
while a TUS resumable upload's created upload URL may remain valid for up to **24 hours** — which
is what lets a long-interrupted resumable upload resume later. The client must not assume the
24-hour figure applies to a signed token. Both are longer than the reservation TTL, so upload
credentials can outlive the reservation; that is safe only because commit is refused for a lapsed
reservation (D6).
**Reasoning:** Satisfies both fixed requirements with the storage provider already chosen in D1,
with no additional vendor. The 409-on-concurrent-path behavior is a bonus: a duplicated retry
fails cleanly instead of racing.
**Deferred:** the exact size threshold between the two paths is set during the capture slice
against real files from real devices, not guessed now.
**Deferred item resolved (Slice 3, 2026-09-21):** Slice 2's real-device testing produced no upload
failures severe enough to force this immediately, so the threshold above is set from Supabase's
own first-party recommendation rather than guessed: resumable uploads above **6MB** — the same
value as the fixed TUS chunk size — standard signed-URL PUT below that. This is an implementation
detail the original decision already anticipated and explicitly deferred, not a change to the
decision itself, so it is recorded here rather than as a new or superseding decision. Client-side
authorization for the TUS path uses the `token` from `createSignedUploadUrl` in the `x-signature`
header, not the anon key or any broader credential — the D3/D4 boundary (no Supabase client or
session token in the browser) holds for the resumable path exactly as it does for the standard
one. **Verified against a real interrupted upload and a real reload on a real device, reported
2026-09-21** — an interruption mid-upload resumed rather than losing the frame, and a page reload
mid-upload resolved to a consistent state. See `docs/progress.md` for the full result.

---

## D8 — Event lifecycle state is derived from timestamps, not a mutable status column

**Status:** Accepted (2026-09-21)
**Context:** Capture must close automatically after a safety-net grace period if the host forgets.
**Decision:** Compute lifecycle state from timestamps at read time. Cron materializes state for
display and sends warnings, but is never consulted for authorization.
**Reasoning:** A status column updated by cron is wrong for as long as the job is late or failed —
and the failure mode is guests capturing after capture should have closed, which violates
product invariant 6. A derived state is correct the instant the deadline elapses.

---

## D9 — Realtime is polling for MVP

**Status:** Accepted (2026-09-21). Superseded in part by D21 (2026-10-01): the dashboard now also
gets a server-mediated SSE signal, with this entry's polling kept as the fallback. The reasoning
below about client-side Supabase Realtime still stands.
**Context:** The spec calls live dashboard updates a quality expectation and explicitly requires
the product to remain correct without them.
**Decision:** Poll the host dashboard on an interval. No realtime transport in MVP.
**Reasoning:** The spec pre-authorizes this fallback, and adding a realtime transport before the
product is validated is speculative infrastructure.
**Not a free upgrade later.** Client-side Supabase Realtime would require shipping a Supabase
client and anon key to the browser and subscribing from there — deliberately crossing the
boundary set in D3/D4 and making RLS load-bearing for the first time, rather than the narrow
insurance D4 describes. Choosing it later means revisiting the security model and writing real
host-read policies, and warrants its own decision. Server-mediated options (shorter polling, or
server-sent events driven by the DAL) preserve the current boundary and should be weighed first.

---

## D10 — Cache Components not enabled for MVP

**Status:** Accepted (2026-09-21)
**Context:** Next.js 16 offers an opt-in caching model (`cacheComponents: true`, `use cache`).
**Decision:** Leave it off.
**Reasoning:** Almost every surface here is request-authoritative — frame counts, event state,
moderation status, signed URLs. A stale render of any of them is a correctness bug rather than a
performance gain. It can be adopted for marketing surfaces later if they justify it.

---

## D11 — Bulk download is client-driven sequential signed URLs for MVP

**Status:** Accepted (2026-09-21). Superseded in part by D25 (2026-10-11): still client-driven,
but now packaged as streamed ZIP parts, with the one-by-one save kept as the fallback.
**Context:** The spec requires bulk download of originals but leaves the mechanism open. A large
wedding can produce well over a thousand photos across several GB.
**Decision:** Issue per-capture signed URLs and have the host dashboard download them
sequentially. No server-side zip in MVP.
**Reasoning:** Streaming a multi-GB archive through a serverless function will hit execution
limits, and building an out-of-band archive job is real infrastructure for a feature whose shape
the spec has not settled. Sequential signed URLs satisfy invariant 11 — the host can always get
their media — without any of that.
**Trade-off:** Noticeably less convenient than a single zip. A server-side archive job is a
recognized follow-up, not a permanent position.

---

## D12 — "After the event" gallery reveal is anchored to capture closing

**Status:** Accepted (2026-09-21)
**Context:** product.md §7.3 defines reveal timing as "after the event (default), immediately, or
a custom reveal time," but the schema has no separate "event end" timestamp distinct from capture
lifecycle — only `capture_opened_at`, `capture_closed_at`, `safety_net_closes_at`, plus the
optional, host-editable `event_date`.
**Decision:** `isGalleryRevealed()` (`lib/events/lifecycle.ts`) treats "after the event" as
revealed once capture has ended — closed manually or via the automatic safety-net close — i.e.
lifecycle state `capture_closed`, `expired`, or `archived`. "Immediate" reveals as soon as the
event is activated; "custom" reveals at `reveal_at`.
**Reasoning:** Capture ending is the point at which the event is functionally over for guests —
the product.md lifecycle table itself pairs "Capture closed / Ended" with "Gallery: per reveal
setting." Anchoring to a separate, unenforced `event_date` field would let the gallery reveal
before capture even opens if a host under-filled that field, which is a plainer read of
invariant 8 (unrevealed gallery never viewable) than the spec text alone resolves.
**Reopen note:** revisit if a future slice adds an explicit "event end" concept independent of
capture (e.g., a multi-day event where capture closes far after the event nominally ends).

---

## D13 — Event join capacity is an atomic counter with a configurable cap, not a hardcoded constant

**Status:** Accepted (2026-09-22)
**Context:** product.md §9.5 adds a launch-scale boundary — up to 250 joined guest sessions per
event (1,250 theoretical captures) — distinct from and in addition to the five-frame per-session
allowance (§9.1). Unlike the five-frame allowance, the spec is explicit that this number is a
**hypothesis to validate**, not a permanent invariant (it is deliberately absent from the §12
invariant list), so it must stay easy to change and must not be enforced the same way as the
frame count.
**Decision:** Add `guest_session_cap` (default 250) and `guest_session_count` to `events`. Joining
increments the counter and enforces the cap in one atomic `UPDATE ... WHERE guest_session_count <
guest_session_cap RETURNING ...`; the `guest_sessions` insert only happens if that update returns
a row, in the same transaction.
**Reasoning:** This reuses the exact concurrency pattern already accepted for the frame mechanism
(D5/D6) — a single atomic statement acts as both the lock and the guard, so two simultaneous joins
racing the last slot cannot both succeed. A `SELECT count(*) ... WHERE` followed by a conditional
insert has the identical race D6's log describes for frames (two concurrent requests both read
"under cap" before either commits), just against `guest_sessions` instead of `captures`.
**Why a column, not a `CHECK` constant:** the five-frame allowance is hardcoded (§12.12) because
it is a real product invariant. This number is explicitly not that — product.md §19 lists it as a
hypothesis "to validate via load testing and early real events." A plain column keeps the launch
value changeable without a schema migration that touches enforcement logic, and costs nothing
structurally even though no per-event override is required yet.
**Scope, stated precisely:** this bounds *new joins* only. It never touches the `captures` table,
never revokes an admitted guest's session, and is invisible to every guest already joined — they
keep their full five-frame allowance. Reaching the cap produces the calm "event is currently full"
state (product.md §9.5, §13), not an error, and does not affect capture, moderation, reveal, or
download for anyone.
**Alternatives:** A partial unique index like the frame mechanism's `slot_index` was rejected —
frames have a small, fixed set of legal index values (0–4) to check membership against; sessions
have no equivalent bounded identity space, so a counter is the natural mechanism, not a unique
index over an unbounded value.

---

## D14 — The public pre-purchase demo is entirely client-side; no server storage, no persisted row

**Status:** Accepted (2026-09-22)
**Context:** product.md §7.1 requires a demo that previews the five-frame capture mechanic before
payment, without ever creating a real event, a real capture/gallery link, or an unbounded storage
path, and without becoming a way to run a real event for free.
**Decision:** The demo is a static, unauthenticated route rendering the five-frame interaction
against bundled sample images or a photo the visitor picks from their own device, held only as an
in-browser object URL. No network call in the demo path writes to Postgres or Storage; there is no
`demo_sessions` table, no server action, no signed upload URL, and no token minted for it.
**Reasoning:** Every alternative that lets a demo touch the server — a nullable `is_demo` flag on
`events`, a separate short-lived table, a rate-limited anonymous-upload path — adds bookkeeping
whose entire job is to keep demo state from leaking into the real event lifecycle (§4) or being
abused for storage. A demo with no server write path satisfies §7.1 by construction: it cannot be
mistaken for a draft event, cannot produce a link because no link-bearing row exists, and cannot
be an upload-abuse vector because there is no upload.
**Trade-off, accepted:** the demo cannot preview gallery reveal or host moderation against real
persisted data — only the capture interaction and a locally-rendered sample gallery. That matches
what §7.1 actually asks the demo to demonstrate ("the core mechanic ... and the resulting gallery
experience"), not a corner cut to get the simpler design.

---

## D15 — Operators are Supabase Auth users gated by an explicit grant table, not a role platform

**Status:** Accepted (2026-09-22)
**Context:** product.md §5/§5.1 adds an internal Operator role, distinct from host privileges,
that must be enforced server-side, must not be confused with host authority merely because both
may use the same auth provider, and must have a production-safe way to be granted without
normalizing direct database editing as the ordinary privilege-management workflow. The spec is
explicit that a general org/RBAC platform is not required.
**Decision:** Operators authenticate through the same Supabase Auth already used for hosts. What
makes an account an operator is a row in a new `operators` table (`user_id` references
`auth.users`), checked server-side by `requireOperator()` on every Console route and mutation —
never a client-supplied claim. Granting operator status is a small authenticated script
(`pnpm ops:grant-operator <email>`), checked into the repo and runnable only by whoever already
holds the service-role credential — the same trust boundary as running a migration — not a
database edit performed ad hoc through a dashboard, and not a self-service admin UI.
**Reasoning:** Reusing Supabase Auth instead of a second identity system is "preserve the existing
host-auth model where practical" taken literally — there is no product or security reason for
operators to need a different login mechanism. Keeping operator status in its own table, rather
than a flag on `hosts` or a Supabase Auth custom claim, keeps host and operator authority
structurally separate even when the same person holds both (product.md is explicit this must be
possible: a host who is separately authorized as an operator still cannot confirm their own
event's payment — see the ownership-conflict check in architecture §5a). A checked-in grant script
satisfies "don't normalize direct DB editing as the workflow" without building the admin UI
product.md explicitly excludes, and matches the launch expectation of one or a very small number
of operators (product.md §19).
**Alternatives considered:** A `role` column on `hosts` (rejected — conflates two authority models
product.md explicitly separates, and would make "a host who is also an operator" awkward to
express); a fully separate auth provider for operators (rejected — no requirement calls for it,
and it would violate "preserve the existing host-auth model where practical" for no benefit); an
in-app operator-management UI (rejected as premature — the RBAC-platform non-goal, and headcount
of ~1 doesn't justify it; revisit only if headcount grows materially post-launch).

---

## D16 — Provider and manual payment converge on one idempotent activation function

**Status:** Accepted (2026-09-22)
**Context:** product.md §7.2 requires provider-confirmed and operator-confirmed manual payments to
both preserve the payment-before-activation invariant (§12.7) and to never double-activate,
regenerate inconsistent links, duplicate payment state, or corrupt lifecycle state under repeated
notifications or repeated confirmation attempts — for either source.
**Decision:** A single `activateEvent(eventId, paymentId)` DAL function, called only after each
caller has independently verified its own trust boundary (webhook signature for provider payments;
`requireOperator()` plus the ownership-conflict check for manual payments — architecture §5a/§8a).
It performs one atomic guarded `UPDATE events ... WHERE activated_at IS NULL RETURNING *`, the
same pattern already accepted for the frame slot mechanism (D5/D6) and event-join capacity (D13).
**Reasoning:** This is the identical class of concurrency problem D13's log already describes,
applied to activation instead of capacity or slots: two independent triggers (a replayed webhook,
a double-clicked Console confirm button, or one of each arriving close together) racing to
activate the same event. A single atomic statement as both the lock and the guard means only one
of them can ever win, regardless of which source triggered it, and the loser's caller sees an
idempotent no-op rather than a corrupted or duplicated state. Two separate activation
implementations — one for PayMongo, one for manual — would each need to reinvent this guard
correctly, and any future third payment source would need a third reimplementation; one shared
function makes drift between paths structurally impossible rather than a matter of code review
discipline.
**Consequence:** `event_token`/`gallery_token` are minted in exactly one place in the codebase,
inside this guarded statement — never anywhere else, for either payment source.

---

## D17 — Manual payment and refund audit trail lives on the payment row itself, not a separate audit log

**Status:** Accepted (2026-09-22)
**Context:** product.md §7.2.1 requires manual payment confirmation and manual refunds to be
auditable (event, amount/currency, method/category, paid-at, confirmed-at, confirming operator,
optional reference/note, refund facts). product.md §5.1 separately states that **view-level**
audit logging (who looked at what) is not required for MVP.
**Decision:** The `payments` table (architecture §4/§8a) carries `source`, the manual fields, and
`confirmed_at`/`confirmed_by`/`refunded_at`/`refunded_by`/notes directly on the row. No separate
`audit_log` table is introduced.
**Reasoning:** The product requirement is specifically about **mutation** auditability (who
confirmed or refunded a payment, and when) — not a general activity log of every read. The
payment row already is a durable, timestamped, attributed record of exactly those mutations; a
parallel audit-log table would duplicate the same facts in a second place for no requirement it
additionally satisfies. This keeps the manual payment model close to "the minimum persistent model
needed," per the scope of this reconciliation, and avoids building accounting-software-shaped
infrastructure the spec explicitly does not ask for.
**Reopen note:** if a future, separately-decided change requires view-level audit logging (who
looked at which event's payment detail), that is new scope requiring its own decision — this one
covers mutation auditability only.

---

## D18 — Lifecycle automation is one daily Vercel Cron route; permanent deletion is storage-first, marker-last

**Status:** Accepted (2026-09-23)
**Context:** product.md §15.2 requires expiry, a grace period, and permanent deletion after it,
none of which anything actively triggers on its own — unlike the rest of the event lifecycle
(decision D8), which is entirely derived from timestamps and needs no scheduled job to be correct.
Permanent deletion is a genuine, irreversible side effect (removing Storage objects and capture
rows), not a read, so *something* has to actually run it.
**Decision:**
- A single Vercel Cron target (`GET /api/cron/lifecycle`, `vercel.json`, daily) is the only
  scheduled mechanism added. It authenticates via `CRON_SECRET` (`Authorization: Bearer`, the
  header Vercel Cron sends automatically once that env var is set) — no new job platform, no
  queue, no separate worker service.
- The route does two independent, idempotent things: (1) a global sweep marking abandoned
  `pending` capture reservations `expired` past their existing TTL — cosmetic, for Operator
  Console accuracy only, never load-bearing (the per-guest-session lazy sweep in
  `reserve_capture()` already guarantees the frame-limit invariant on its own); (2) permanent
  deletion for every event whose `grace_until` has elapsed and whose media hasn't been deleted
  yet, each processed independently so one event's failure can't block another's.
- Permanent deletion order is: delete Storage objects for every capture (original, display,
  thumbnail, share) → hard-delete the `captures` rows → mark `events.media_deleted_at` last, via
  an atomic `WHERE media_deleted_at IS NULL` guard (the same guard pattern as D5/D6/D13/D16). A
  retry after a crash partway through re-lists whatever capture rows are still present and
  reprocesses them; re-deleting an already-removed Storage object is a no-op, not an error, which
  is what makes the sequence safe to rerun from any point of failure without a saga/transaction
  log. Once `media_deleted_at` is set, a repeat call is a pure no-op — matching "never restore
  media after permanent deletion."
- `hosted_until` and `grace_until` are stamped once, inside `activateEvent`, at the activation
  instant (the same "compute once, derive forever after" pattern D8 already uses for the rest of
  the lifecycle) — not left for a later cron-driven "expiry transition" write. `grace_until` is
  computed as `hosted_until + GRACE_PERIOD_DAYS` rather than being independently re-derived later,
  since product.md ties both to fixed durations from the same activation event.
- `safety_net_closes_at` is computed once, inside `openCapture`, anchored to the event's
  configured date (not the capture-open instant) per product.md §7.3, and held fixed across a
  reopen. This closes a real gap: before this slice, no real activation/capture-open code path
  ever set `safety_net_closes_at`/`hosted_until`/`grace_until` at all (only the dev-only
  `activate-event-dev.ts` script did), so the automatic safety-net close, expiry, and grace period
  had never actually fired for a real, provider- or manually-activated event.
- The durations themselves (72h safety net, 365-day hosted access, 30-day grace, 30-day advance
  warning) live in `lib/events/policy.ts`, explicitly documented as launch-policy hypotheses per
  product.md, not invariants like the five-frame limit.
**Reasoning:** product.md explicitly calls these durations "launch policy," not fixed forever, and
explicitly says not to build an elaborate job platform. A single idempotent cron route reusing the
existing atomic-guard pattern needs no new infrastructure concept, stays consistent with every
other lifecycle mechanism already in the codebase, and is trivially safe to rerun on any schedule,
including ad hoc manual retries.
**No external communication channel exists for the required advance-expiry warning.** product.md
requires the host be "warned in advance of expiry" but defines no email/SMS/push delivery
mechanism anywhere, and the roadmap/build instructions for this slice explicitly forbid inventing
one. The warning is therefore in-product only (a banner on the host dashboard, computed the same
derived way as everything else, `getExpiryWarning()` in `lib/events/lifecycle.ts`) — a host who
never opens their dashboard in the 30 days before `hosted_until` won't see it. **This is a real,
recorded launch prerequisite**, not a silent gap: before a genuine production launch, product needs
to decide on an actual outbound channel (most likely transactional email to the host's account
email, since Supabase Auth already has it) and that is new scope for its own slice/decision, not
implied by this one.

---

## D19 — Event Theme & Keepsakes: private theme media, one on-demand keepsake renderer, no persisted keepsakes

**Status:** Accepted (2026-09-30). Extended by D20 (Full Set keepsakes), which applies items 3–4
to a second keepsake family and replaces this entry's cost figure; everything else here stands.
**Context:** product.md §10 (accepted 2026-09-30) adds an optional event theme (one image, one
curated accent color, one optional hashtag), exactly five FiveFrames keepsake styles that
**replace** the single branded share card ("one sharing system, not two"), themed signage, and
host-only previews of all of it — including in Draft, with a placeholder QR (§7.2, §11.3). It
also adds invariant 14 and extends invariant 10. It leaves rendering, caching, theme-image
storage and format limits to architecture (§17). The existing share card (Slice 10) is cached
once per capture at a fixed `…/share` path with no invalidation, which would keep serving stale
branded output after any theme change; it is also fetched *after* the guest's tap, which risks
losing the user gesture `navigator.share` needs on iOS.
**Decision:**
1. **Theme config lives on `events`**: `theme_image_path` (nullable), `accent_color` (a key from a
   curated code registry, default `violet`; never a raw host-supplied value), and the existing
   `hashtag`, now validated server-side (stored without `#`; letters incl. accented, digits,
   underscore; bounded length). No theme table, no revision counter, no design-document model.
2. **The theme image lives in a new private bucket, `event-theme`**, flat per event
   (`{event_id}/{upload_id}…`). The host uploads directly under a server-issued, path-scoped
   signed upload URL (the D7 pattern); the server validates and normalizes it (single-frame
   raster only, pixel cap, auto-orient, metadata stripped, bounded long edge) into one object and
   points `theme_image_path` at it. Every theme write ends by pruning every other object in that
   event's folder, so a replace/remove/crash leaves no durable orphan. It is **public-facing
   presentation, not publicly addressable storage**: every browser read is a short-lived signed
   URL minted after the same access check that governs the surface showing it (owner, valid event
   token, or granted gallery access). Never minted for the Operator Console.
3. **Keepsakes are rendered on demand and never persisted.** One route, authorized per request
   against the requesting guest's own committed, non-hidden capture (invariant 14), the sharing
   toggle, and the event's lifecycle, renders the chosen style from the capture's display
   derivative plus the event's **current** theme and returns image bytes. No storage object, no
   cache row, no path to enumerate or clean up. The existing share-card path **becomes** this
   system: `share_path` and its stored `…/share` objects are retired, not kept alongside it.
4. **Five styles are a closed code registry of JSX templates** restricted to the CSS subset
   `next/og` (Satori) supports. The same template renders server-side for the exported keepsake
   and in the browser (React DOM, scaled) for the guest's five-style picker, the host's Look
   previews, and optionally the demo — one template definition, no screenshots.
5. **Signage stays on-demand SVG** and takes the same theme input. The QR plate is fixed (dark on
   light, untouched quiet zone, nothing inside it). Before activation, previews render the same
   renderer with a static, non-decodable placeholder that carries no URL and is visibly marked as
   a preview; the renderer's QR input is a type that cannot carry both.
6. **D11 is unchanged.** Host and guest original downloads and sequential bulk original download
   are untouched; keepsakes are a separate output with no ZIP or batch path.
**Reasoning:**
- *No persisted keepsakes* removes the stale-branding problem instead of managing it. "A keepsake
  always uses the event theme as it is when the keepsake is made" (§10.2) holds by construction,
  with no invalidation rule for theme image, color, hashtag, name, date or style changes to get
  wrong. It also removes lifecycle-deletion and orphan handling for keepsakes. The cost is one
  bounded render per share/save (at most five captures × five styles per session), which is small
  at launch scale (≤ 250 sessions/event, D13).
- *Content-addressed persisted caching* (key = hash of style + every render input) was the
  runner-up. It is correct but adds per-capture storage objects, prefix listing in D18 deletion,
  and orphaned variants after every theme change, all to save sub-second renders nobody has
  measured as a problem. Because the render inputs are already a closed, deterministic struct,
  adding it later is a contained change if pilot data asks for it.
- *Shared DOM/Satori templates for previews* keep five picker thumbnails off a weak venue network
  (they reuse the display image the guest already has, with no extra round trips) and make host
  previews use the real templates. The alternative, five server renders per picker open, costs
  about five image downloads each time on the worst networks in the product.
- *A separate private bucket* lets Storage itself enforce the theme's smaller size limit and
  format list at upload time, and keeps theme media structurally apart from guest captures, which
  product.md requires to stay out of gallery, counts, downloads and the Console.
- *Pruning the folder* instead of reading the old path and then deleting it is race- and
  crash-tolerant without a lock: whatever isn't the current path is garbage.
**Consequences:**
- The keepsake picker renders the selected style's server bytes when the style is selected, so
  the Share tap calls `navigator.share` with bytes already in hand. This fixes the latent
  gesture-timing risk in today's flow.
- Keepsakes are encoded as JPEG (they are photographic), not resvg's PNG, to keep downloads small
  on venue networks.
- DOM-preview vs. Satori-export parity must be checked visually per style (architecture §7b).
  If parity proves poor, the fallback is small server-rendered previews from the same templates.
  That is reversible and needs no new decision.
- The accent safeguard is a pure function over a color (`deriveAccentRoles`), applied to the
  curated set and unit-tested for contrast. A free custom color (an open design question,
  product.md §19) would reuse it plus a new column. This decision does not model that now.
- D18 permanent deletion gains one step: delete the event's `event-theme` folder with the capture
  objects, before rows and the `media_deleted_at` marker.
**Rejected:** a theme-revision counter (every write path must remember to bump it, and a forgotten
bump is a silent stale output); eager generation of all five styles per capture (up to 25 renders
per session, mostly never used); making `event-theme` a public bucket because the image is shown
publicly (it would make theme media guessable-URL-reachable, which invariant 8 forbids); a
separate share-card path kept next to keepsakes (two sharing systems); minting a temporary real
token for Draft signage previews (a working link before payment, which invariant 7 forbids).

---

## D20 — Full Set keepsakes: a second family in D19's renderer, sources derived server-side, deterministic crops

**Status:** Accepted (2026-09-30), with two clarifications made at approval: the lifecycle
check is guest event access, not the capture window, and the cost figures separate distinct
renders from request volume.
**Context:** product.md §10.2 was amended on 2026-09-30. Keepsakes now come in two families of
exactly five styles each:

- **Single-photo:** unchanged from D19.
- **Full Set:** combines all five committed captures of one guest session in commit order, with
  no guest message.

A Full Set is available only while all five captures are committed and unhidden, and never after
one is deleted. One Full Set style must follow the brandmark's construction: two landscape slots,
two portrait slots and a closing square, with capture 5 in the square. Product leaves several
questions to architecture (product.md §17): how a render proves the five captures, how commit
order is established, output dimensions, how crops work across mixed orientations, and the cost
of five-source renders.

D19 assumed one capture per render and costed "five captures × five styles" per session. That no
longer describes the workload.

**Decision:**

1. **One system, two families.** Both families use one registry (`lib/keepsakes/`), one render
   pipeline, one DAL module, one response contract, one sharing toggle and one preview approach.
   - Registry entries carry `family`. Ids are stable and unique across both families.
   - Canvas is set per family, not per style. The Full Set canvas is a single constant that the
     design amendment chooses, at or below about 2.5 MP.
   - A Full Set entry declares its five slot rectangles. The brandmark geometry lives only in the
     signature style's slots and template, never in the database or the routes.
2. **The server derives the Full Set's sources.** `GET /e/[token]/keepsake/set/[styleId]` takes
   no capture ids and no session id.
   - `getFullSetSources` selects the committed captures of the signed cookie's session **and**
     event, including hidden and deleted rows.
   - The set is eligible only if there are exactly five rows and all are unhidden, undeleted and
     have a display derivative. There is no partial result.
   - The same function sets the UI's availability flag.
   - The Single-photo route becomes `…/keepsake/photo/[captureId]/[styleId]`. Its checks are
     unchanged.
   - Both routes re-confirm their sources after rendering and before responding.
   - The routes' lifecycle check is the existing guest event-access rule: a valid, current event
     token for an event that is not expired/archived, plus the guest's session cookie for that
     event. It is **not** the capture gate. Both families stay available after capture closes,
     like every other guest action on their own committed photos. `isCaptureOpen` applies only to
     reserve and commit.
3. **Order is `(committed_at, slot_index)`, with no schema change.** `committed_at` is written
   once, in the guarded commit update. `slot_index` is unique among a session's committed rows
   (D5). Together they give a total, stable order.
4. **Crops are deterministic and geometric.** A Full Set slot is filled by a cover crop, computed
   by one pure function with CSS `object-position` semantics and a per-template focus (centred,
   biased toward the top when a taller photo fills a wider slot).
   - The server pre-crops the display derivatives with `sharp`, and browser previews apply the
     same rule in CSS.
   - There is no content analysis of any kind.
5. **Still on demand, still never persisted.** D19's reasoning holds for Full Sets.
   - Only the selected style is prepared.
   - Picker thumbnails are DOM renders from thumbnail derivatives the device already holds.
   - Slice 16 carries a concrete measurement gate (architecture §7b). If the Full Set misses it,
     D19's content-addressed runner-up is the fallback for that family only, adopted by a new
     entry.
6. **The Full Set render input has no message field and no per-photo metadata.** The theme image
   stays a separate input and never a slot.
7. **Unchanged:** one sharing system; private source media; originals never modified; keepsakes
   made only by guests from their own session; D11 original downloads; D14 (the demo stays
   client-only, with DOM previews of either family).

**Reasoning:**

- *Deriving the five captures on the server* makes the product rule the query:
  - Client-supplied ids would need a validation step that re-derives the same set anyway, and
    they would open a substitution surface.
  - Selecting hidden and deleted rows too, then requiring five eligible ones, makes "never four,
    never a gap" structural.
  - Deletion is permanent by construction: moderation never changes `status`, so a deleted row
    holds its slot forever. No new state is needed.
- *`(committed_at, slot_index)`* is enough because both columns are immutable once committed and
  the pair is unique within a session. A migration (a sequence column, or a DB-clock default)
  would change nothing observable.
- *Geometric crop, not smart crop:*
  - libvips `attention`/`entropy` and face detection are content-dependent, so the browser preview
    could not reproduce them.
  - Face detection would add ML infrastructure, and product rules out AI in the flow.
  - A fixed, top-biased focus is predictable, testable, and identical in preview and export. Its
    limitation is stated honestly (architecture §7b, §13), and design is asked to avoid layouts
    that need a perfect crop.
- *On demand, still:*
  - Estimated demand: an event has at most 1,250 distinct guest/style combinations (250 sessions
    × 5 styles), which is 6,250 source reads if each is rendered once. Request volume is a
    workload estimate, not a bound: realistically hundreds of Full Set renders, and in a heavy
    scenario (every style requested twice) 2,500 renders and 12,500 source reads.
  - Persisting outputs would reintroduce everything D19 removed — invalidation on theme change,
    D18 cleanup, orphans — plus an extra hazard: a stored Full Set that outlives a hide.
  - Measure first, cache only if needed.
- *Re-confirming after the render* costs one indexed query. It makes a hide that lands during an
  in-flight render take effect, which is the strongest guarantee available without breaking the
  share gesture. Bytes already on the device can't be revoked, and that is recorded rather than
  papered over.

**Consequences:**

- Slice 16 grows a second phase (Full Set) but stays one slice around one renderer (roadmap).
- The Full Set's design (the five compositions, names, preselected style, the canvas, the exact
  brandmark-derived geometry and the crop focus bias) is a prerequisite for Phase B, not for
  Phase A.
- D18 needs no change while outputs stay unpersisted.
- Accepted limitation: a prepared-but-unshared Full Set on the device survives a later hide, for
  as long as the picker stays open.

**Rejected:**

- client-supplied capture ids (a substitution surface, and redundant with server derivation);
- a partial or padded Full Set after a hide or delete (product forbids it);
- a new ordering column or a DB-clock `committed_at` migration (the existing pair is already total
  and stable);
- smart crop, face/subject detection or stored focal points (content-dependent, preview drift, AI
  or editor surface);
- eager rendering of all five Full Set styles when the picker opens (5 × 5 source compositions,
  mostly unused);
- a per-style canvas (arbitrary output sizes with no product need);
- a separate Full Set sharing path or decision system (two sharing systems).

---

## D21 — Live host-dashboard updates are server-mediated SSE over the app's own route, with polling kept as the fallback

**Status:** Accepted (2026-10-01, Slice 18). Supersedes D9's polling-only posture; D9's rejection
of client-side Supabase Realtime is unchanged and restated here.
**Context:** product.md §11.4 wants counts and new captures on the host dashboard to update
within a few seconds, and says correctness must never depend on it (§13, criterion 34). D9 chose
polling for MVP and named server-mediated SSE as the option to weigh first, because browser-side
Supabase Realtime would ship a Supabase client and key to the browser and make RLS load-bearing,
crossing D3/D4. Slice 18 (MVP-optional polish) asked whether SSE works on the current Next.js 16 /
Vercel deployment without a new provider.
**Evidence (first-party, checked 2026-10-01):**
- Vercel: Node.js functions stream responses by default, and "connections close at the
  function's maximum duration"; with Fluid compute the default and Hobby maximum is 300 s (Pro
  800 s). Browsers reconnect SSE on their own. Active CPU is billed only while code runs, not
  while a function waits on I/O. Vercel sends HTTP/2 pings on idle long responses, and recommends
  heartbeat data for HTTP/1.1 clients.
- The project has Fluid compute on with a 300 s default (Vercel project settings, read-only
  check).
- Next.js 16 route handlers can return a `ReadableStream` `Response`, and `maxDuration` is a
  route-segment export (local docs in `node_modules/next/dist/docs/`).
- One Vercel Preview confirmed the stream arrives unbuffered (`text/event-stream`, first event
  while the connection stays open) and that a real guest join updated the dashboard through it.
**Decision:**
1. The browser talks only to FiveFrames. `GET /events/[eventId]/live` is an authenticated Route
   Handler. It needs a verified host session (`getAuthenticatedHost`, the proxy also redirects a
   signed-out request) and the DAL ownership predicate (`getEventForHost`). A malformed id, a
   missing event and another host's event all get the same 404. No browser Supabase client or
   session is introduced; Supabase stays behind the DAL (D3/D4 unchanged).
2. **The stream is an invalidation signal, not data.** It sends only an opaque 16-character hash
   of what the dashboard shows (`getDashboardVersion`). The browser never learns counts, names,
   tokens or ids from it; on a new hash it calls `router.refresh()`, which re-reads everything
   through the DAL. Nothing is counted or derived from messages, so duplicate, replayed, reordered
   or missed messages can cause at most an extra or a later refresh, never a wrong number.
3. **Change detection is server-side polling, stated plainly.** The route re-reads the version
   every 3 s (one ownership-predicated event read plus three `count` queries) and emits only when
   it differs. It is not a database push. The hash covers `events.updated_at` (which moves on
   every event write, including each D13 join increment), the join counter, the derived lifecycle
   state, reveal state, whether capture can reopen (so a safety-net close or a custom reveal time
   passing is noticed with no write), and the committed, hidden and favorited capture counts.
4. **Bounded connections.** Each stream ends itself after 240–270 s (jittered) under a 300 s
   `maxDuration`, sends a comment heartbeat after 25 s of silence, stops when the event is no
   longer the host's, and gives up after three consecutive read failures. EventSource reconnects
   after `retry: 3000`. The client closes the stream while the tab is hidden. After three failed
   attempts without an open, or when the browser closes it for good (non-200), the client stops
   the browser's retry and reopens with a capped backoff (15 s doubling to 5 min).
5. **Polling stays as fallback and reconciliation.** It runs every 8 s (15 s on Photos) while the
   stream isn't delivering, and every 60 s while it is. It pauses while the tab is hidden and
   refreshes once on return or on `online`. Every background refresh first sends a tiny `HEAD`
   probe to the same route and is skipped if the app is unreachable. Next falls back to a full
   browser navigation when a refresh's request fails, which strands an offline tab on the
   browser's error page (found on the Slice 18 Preview).
**Reasoning:**
- It meets §11.4 with nothing new to operate: no pub/sub, no Redis, no Realtime, no new
  provider or secret, and the D4 trust boundary is exactly as before.
- An opaque version plus a server refresh keeps one source of truth (the server render). Pushing
  counts would duplicate dashboard logic in a second place, where it could drift.
- 3 s server reads keep "within a few seconds" at a small, bounded cost: a handful of indexed
  `count(*)` queries per open dashboard, and only for hosts actually looking at one (one owner
  per event). Fluid compute bills idle waiting as I/O, not CPU.
**Alternatives rejected:**
- Browser Supabase Realtime (D9's reasons: it crosses D3/D4 and makes RLS load-bearing).
- Postgres `LISTEN/NOTIFY` from the function: it needs a direct session connection that the
  pooled/serverless path doesn't give, plus a driver. That is more infrastructure for an
  optional feature.
- A hosted pub/sub or Redis for resumable streams: a new provider. It isn't needed, because a
  reconnect starts from the current version.
- Faster polling alone: every tick would render the whole dashboard server-side, which costs more
  than a hash check and is slower to notice changes.
**Consequences:**
- Moderation made in the host's own tab still refreshes through its server action. A change
  made elsewhere is noticed only if it changes a counted value. A hide and an unhide of two
  different photos between two reads can cancel out; the 60 s reconciliation poll corrects it.
- Signing out is enforced on the next connection (≤ 270 s). An already-open stream carries only
  opaque hashes, so this exposes nothing.
- Functions currently run in `iad1` against Singapore Postgres, so each read crosses the Pacific.
  The Preview measured about 7.5 s from a join to the updated dashboard (about 3.7 s locally).
  The existing region follow-up (docs/progress.md) would bring it down; nothing here depends on
  it.
- Correctness never depends on SSE delivery (criterion 34): with the stream blocked, the
  dashboard still converged by polling.


## D22 — Revealed-gallery layouts: three host-chosen, CSS-only arrangements of one unchanged photo list

**Status:** Accepted (2026-10-01, gallery-layout slice).
**Context:** The revealed gallery was a fixed square grid. The product now treats it as the
finished event result, browsed by scrolling (product.md §7.5), and the host chooses how it is
arranged: Masonry, Rows or Grid. The choice must change presentation only. Masonry and Rows show
each photo in its own shape, which needs its aspect ratio before the image loads, and captures
didn't store dimensions.
**Decision:**
1. **Storage.** `events.gallery_layout text not null default 'masonry'`, checked to
   `masonry | rows | grid`. The column default gives existing events Masonry, and
   `resolveGalleryLayout` renders anything unreadable as Masonry. The host sets it only in
   Settings · Event & gallery; Create doesn't show it, and its saves leave it untouched (absent
   field = unchanged). The DAL refuses any other value. No generic settings blob and no
   page-builder model.
2. **Dimensions.** `captures.display_width` / `display_height` (nullable) record the display
   derivative's own pixel size, written at commit from the derivative the server just produced
   (`generateDerivatives` returns it). Older captures are filled by the idempotent
   `pnpm ops:backfill-display-dimensions --apply`, which reads only display derivatives and writes
   only null columns. A capture without dimensions renders as a square tile, never as an error.
3. **One list, any layout.** `listCapturesForGalleryViewer` is unchanged in scope, filters and
   order, and doesn't take the layout. The page reads the layout only after its existing access
   decision. The viewer, signed-URL minting (one display-derivative URL per capture, as before),
   "Show more" and moderation are shared by all three.
4. **CSS geometry, no measuring script.** `components/ff/gallery-layout.tsx`
   (`GalleryLayoutList`) renders one flat `<ul>` in the gallery's own order, sized by container
   queries on its own width (tiers <560 / 560–879 / ≥880 px, mirrored in
   `lib/gallery/layouts.ts`):
   - Masonry: greedy shortest-column placement (`placeMasonry`), precomputed for 2/3/4 columns as
     CSS variables in column-width units, then absolutely positioned. It is exact for any width,
     prefix-stable (Show more never moves a tile) and keeps DOM/focus order chronological.
   - Rows: flex-wrap with each tile's grow and basis proportional to its aspect ratio, so a row
     shares one height and fills the width. A filler keeps the last row at natural size.
   - Grid: equal squares.
   Tile shapes are clamped to 1:3–3:1, so an extreme panorama never becomes a sliver; the viewer
   always shows the whole photo.
5. **The marketing site renders its gallery samples through the same component**, so it can only
   show arrangements the product produces.
**Alternatives rejected:**
- CSS multi-column masonry: column-major order (photo 1 and photo 251 side by side in a large
  gallery, focus order down column 1 first), and appending reshuffles columns.
- Grid row-span masonry: needs thousands of implicit grid lines for a full 1,250-photo event,
  beyond some engines' limits, and quantizes heights.
- A JS layout library or measuring on the client: a hydration-time reflow or flash, and a new
  dependency, for something CSS can do from stored dimensions.
- Measuring dimensions lazily on the public gallery route: heavy work and writes on a public
  read path. Commit already decodes the image.
- Serving thumbnails via `srcset`: doubles the signing calls per render, and 400 px thumbnails
  are soft in a two-column phone Masonry. Kept for a later performance pass if needed.
**Consequences:**
- Commit now writes two more columns in its existing update. Slot allocation, idempotency,
  expiry and the frame mechanism are unchanged.
- Justified rows vary in height when a wide photo doesn't fit the line and the line's photos
  stretch to fill it. Row targets (140 / 150 / 200 px) are tuned so that's occasional.
- Production rollout: apply migration 20261001000000 (additive, safe before or after code), then
  run the backfill. Until the backfill runs, older captures show as squares in Masonry and Rows.

---

## D23 — Sales-led launch: a checked-in payment mode, manual payment only, and a read-only ledger

**Status:** Accepted (2026-10-02). Amends D2 for launch: PayMongo stays the provider, but is off.
**Context:** FiveFrames will market the product personally at launch: talk with each host, demo
it with them, agree the sale, and take payment directly (product.md §7.2 "sales-led"). The
self-service PayMongo path (D2) is built, but the founder doesn't want hosts paying online yet,
and the live PayMongo account (KYC, live webhook) isn't a launch dependency any more. Manual
payment confirmation, refunds and the per-payment audit record already exist (D16, D17,
Slice 9). What was missing: a way to turn online payment off without breaking the Share step
(with no keys, "Pay online" threw), host and public copy that doesn't promise online payment,
and a view of all money received for bookkeeping.
**Decision:**
1. **`PAYMENT_MODE` in `lib/payments/mode.ts`, a checked-in constant (`manual` | `online`), set
   to `manual`.** Not an env var: switching changes host screens and public copy together, so
   it ships as one reviewed change, and Preview and Production can't disagree. Same reasoning as
   the single price constant (`lib/payments/pricing.ts`).
2. **In `manual` mode** the Share step shows the price breakdown and a status ("Waiting for
   FiveFrames to confirm your payment") instead of "Pay online". It's a status, not a control,
   and creates no record (product.md §7.2). The page subscribes to the D21 live stream, so a
   host sitting beside the operator sees the QR appear when it's confirmed. `startCheckoutAction`
   refuses and redirects to the Share step. `deriveDraftPaymentState` returns `manual`, so a
   leftover provider row never shows PayMongo copy. Public copy comes from
   `PAYMENT_COPY_BY_MODE` in `lib/marketing/content.ts`, and `content.test.ts` fails if a page
   says "PayMongo" or "Pay online" directly.
3. **Nothing on the provider path is removed.** The webhook route, `startProviderCheckout`,
   `begin_provider_checkout` and their tests stay as they are. A signed webhook still activates
   an event through `activateEvent` (a real payment is never ignored). Switching to `online` is
   the constant plus live keys, KYC and the webhook (release-validation.md ENV-03).
4. **Ledger = a read over `payments`, no new table (D17 holds).** `listPaymentLedgerForOperator`
   (`lib/dal/payment-ledger.ts`) reads every row that took money: `confirmed_at` set (manual),
   or `provider_status` `paid`/`paid_duplicate`. It pages past the API row limit. Pure helpers in
   `lib/payments/ledger.ts` turn each into a payment line plus, if refunded, a separate negative
   refund line dated when the refund happened. They also compute month totals in Asia/Manila and
   build the CSV, with formula-injection guarding since event names and notes are user-typed.
   Pages: `/operator/payments` and `/operator/payments/export`. The export runs
   `requireOperator()` itself, since route handlers sit outside the operator layout. Read-only:
   confirming and refunding stay on the event page.
5. **`e_wallet` manual method** (migration `20261002000000`), so GCash/Maya receipts aren't
   recorded as "other".
6. **"Awaiting payment" filter** on the Console event list: unactivated events, including ones a
   refund returned to draft.
**Alternatives rejected:**
- An env var for the mode: marketing pages render statically and client chrome can't read
  server env, so it would need `NEXT_PUBLIC_` plumbing. Environments could drift.
- Deleting the PayMongo code: going back to it later is planned, and the code is tested.
- A host "I've sent payment" button: the founder is in the conversation, so it adds a state
  product.md §7.2 forbids for no benefit at this stage.
- A ledger/audit table: duplicates facts already on `payments` (D17's reasoning).
**Consequences:**
- The Share step's "Total" is the list price. A discounted sale is recorded at its real amount
  in the Console and the ledger, but the host's screen still shows the list price.
- A refund attaches only to the payment that activated the event. A duplicate manual payment
  can't be refunded through the Console. That's unchanged from Slice 9, and rare when one
  person confirms.
- Provider rows have no paid time of their own, so the ledger dates them by confirmation or
  creation time.

---

## D24 — Plans: Free first event, Standard ₱499, Premium ₱999

**Status:** Accepted as a product change (2026-10-11). Technical design is open and is settled in
the implementation slices below. Amends the single launch price (D23 consequences,
`lib/payments/pricing.ts`), D13's single default cap, and D16's list of activation sources.
**Context:** Launch had one price (₱999, aiming for ₱1,490), one capacity (250 sessions) and 12
months of access, and product.md excluded a free tier and multiple tiers. The founder wants an
entry price for small events, a plan for big ones, and a way to let a host try FiveFrames for
real before paying.
**Decision (product.md §15.3):**
1. **Three plans, one guest experience.** Free (10 sessions, 7 days, once per host account,
   ever), Standard ₱499 (100 sessions, 6 months), Premium ₱999 (300 sessions, 12 months).
   Plans differ only in capacity, hosted access and Premium extras. Five frames, keepsakes,
   theme, gallery and the brandmark are identical on every plan. Every plan is a one-time fee:
   no renewals, extensions or subscriptions. The ₱1,490 target and the ₱499/year renewal
   hypothesis are retired.
2. **Free is a third activation source**, not a payment. It goes through `activateEvent`, and
   "once per account" is an atomic guard, the same pattern as D5/D13/D16.
3. **Operators can override any event's capacity**, on any plan including Free, in the
   Console, raise-only, with a required reason. Each override is an append-only log entry
   (event, old and new cap, reason, operator, time), never updated or deleted, shown as history
   on the event's Console page. It has the same no-own-event rule as D17 confirmations and
   refunds. Unlike them, it is its own record, since it isn't a payment.
   This is the overflow answer at the venue, since there's no self-service upgrade and payment
   is manual at launch (D23).
4. **Premium extras that take no host time:** Send to Google Drive (host-initiated, after
   the event), table-number cards, and two human services (set-up together, help on the day)
   that grant operators nothing new.
5. **Time sections are the default gallery view on every plan.** Presentation only, under
   D22's rules.
6. **Branding is never removable**, on any plan or for any price.
**Reasoning:** Capacity and time are the costs that scale, and they separate a test dinner from
a wedding. Feature-gating the guest experience would make the cheaper plans feel broken and
undercut the brandmark's discovery loop (§19). "First event free" over a repeatable small
free event was the founder's call. It is simpler to explain, and accounts are email-confirmed.
**Amended 2026-10-11 (founder's call): Free is a lighter event, not the whole product.** It
replaces item 1's "one guest experience" for Free only (product.md §15.3.1):
- event link, on-screen QR and the phone-screen format only;
- accent color only;
- one keepsake style per family (the preselected Single-photo style and the signature Full Set);
- no live counts.

The gallery, moderation, downloads and five frames are unchanged. Two lines held:
- Downloads stay, because of Invariant 11.
- Free keeps a Single-photo keepsake rather than only the Full Set. A Full-Set-only keepsake
  would make using all five frames the only way to get one, which product.md §10.2.2 forbids.

The limits are enforced server-side for Free events (Invariant 15) in Slice 21, alongside Free
activation. They are recorded as entitlement flags in `lib/plans/registry.ts`, which marketing
already reads.

**Amended 2026-10-11 (founder's call): Premium gets co-host access after launch, and both
after-launch features may be advertised as "coming soon."**
- **Co-host access** (product.md §11.2.2): one invited co-host per Premium event. They can
  run the event but not own it: no plan, payment, refund, invites or deletion. It ships in the
  first update with Send to Google Drive. It touches every host ownership check (Invariant 9,
  CLAUDE.md "every event query carries an ownership predicate"), so it gets its own design pass
  then (architecture §7f).
- **Coming soon:** the site may list both on Premium only as clearly labelled "coming soon"
  (§11.2.1). `content.test.ts` rejects any mention of either without "soon" on the same line.
- **Table-number cards** (Slice 24) are listed on the paid plans now, so Slice 24 must land before
  the site deploys, the same as Free and Slice 21.

**Amended 2026-10-11 (founder's call): the paid plans are renamed Standard and Premium.**
"Intimate" and "Celebration" named event types, and hosts with other events read them as "not
for me". Nothing else about the plans changes. The stored ids stay `intimate` and
`celebration`. They are in `events.plan`, `payments.plan` and the migration's check
constraints, and the UI only ever shows the registry's `label`, so renaming them would mean a
data migration for no visible gain. The site marks one paid plan (Standard) "Most popular", and
both paid plan cards build on Free.

**Amended 2026-10-11 (founder's call): Free gets the full theme and live counts.** Two of the
lighter-event limits above are withdrawn. Free hosts can add a theme image and hashtag, and see
live guest and photo counts. Both cost nothing to serve: the theme is one small image per event,
and counts are the existing D21 stream. Both also let a host try the parts that sell the product.
Free still leaves out printable signage and keeps one keepsake style per family. The
`themeImageAndHashtag` and `liveCounts` registry flags are removed, since no plan differs on them
now (product.md §15.3.1; criteria 83 and 85 withdrawn).

**Amended 2026-10-11 (founder's call): Standard gets table-number cards too.** They are a
signage format like the others, cost the same to render on either plan, and suit Standard's
events (dinners, birthdays) as much as Premium's. They leave item 4's Premium extras. Premium
now differs from Standard by its capacity, hosted access, help from us, and the after-launch
Drive and co-host features (product.md §11.3, criterion 78).

**Technical shape (2026-10-11):** settled in architecture.md §6a (override function and
append-only log), §7c (table-number cards), §7d (time sections), §7e (Drive, deferred) and §8c
(plan registry, `activateEvent(eventId, source)` stamping plan, cap and `hosted_until` from what
was bought, and the Free claim on `hosts`). The choices that matter most:
- Activation reads the plan from `payments.plan`, never the mutable draft choice, so a late
  webhook activates exactly what was paid for.
- The Free guard is a claim on the `hosts` row with no foreign key to the event, so deleting the
  event can't return it. The claim refuses an already-active event, so a paid event can never
  consume the Free event.
- The override log is append-only by revoked grants, not by convention.
**Send to Google Drive is deferred to the first update after launch (2026-10-11).** It is not
in this release, and nothing may offer it until it ships (product.md §11.2.1, §18). Constraints
for that slice, kept from Google's own documentation:
- Drive has no import-from-URL. Its documented upload types (simple, multipart, resumable) all
  send the bytes from the app
  ([Drive uploads](https://developers.google.com/workspace/drive/api/guides/manage-uploads)).
  So FiveFrames must stream GBs out of Storage, and D11's reasoning rules out one serverless
  request. It needs a background job, which is new infrastructure needing approval
  (architecture §7e). It is D11's "server-side follow-up" in a different form.
- `drive.file` is classed as non-sensitive and limited to files the app creates or the user
  opens with it
  ([Drive scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)).
  Restricted Drive scopes would need a security assessment, so don't use them. The OAuth consent
  screen and brand verification are still needed.
**Still open:** load-testing capacity at 300 (no load test has run at any size).
**Slices for this update:** (a) plan model: registry, `events.plan` / `payments.plan`, per-plan
cap and `hosted_until` at activation, the plan on the Share step, dashboard, Console and
marketing; (b) Free activation and its claim; (c) operator capacity override and log; (d) time
sections; (e) table-number cards. Next update: (f) Send to Google Drive.

---

## D25 — "Download all" streams ZIP parts in the host's browser

**Status:** Accepted (2026-10-11). Supersedes D11's "no zip" in part. D11's client-driven
principle stands.
**Context:** The founder wants "Download all" to give ZIP files in MVP, in parts of 500 photos
(product.md §11.2.3). A Premium event can hold 1,500 photos, several GB. The obvious design
is to build the ZIPs on a server and store them, and current provider limits rule it out without
new infrastructure and a paid plan:
- A Vercel Function response is capped at 4.5 MB
  ([Vercel limits](https://vercel.com/docs/functions/limitations#request-body-size)).
- Supabase Storage caps a single file at 50 MB on the Free plan, 500 GB on Pro
  ([file limits](https://supabase.com/docs/guides/storage/uploads/file-limits)), and this
  project is configured at 50 MB.
- Supabase Edge Functions get 2 s of CPU per request and 256 MB of memory
  ([limits](https://supabase.com/docs/guides/functions/limits)). That's too little to checksum
  GBs.

**Decision:** The browser builds each part as it downloads it. The host page already fetches
every original by a fresh signed URL (D11, `lib/media/save-files.ts`). For a ZIP part it
streams those responses into a stored (uncompressed) ZIP, written straight to a file:
- through the File System Access API where available;
- otherwise as a service-worker-streamed download.

It uses a small streaming ZIP library with ZIP64 support. Parts hold up to 500 photos in gallery
order. Where neither streaming route exists (feature-detected, not by user agent), it falls
back to D11's one-by-one save. The details are in architecture §7 "Bulk download (D25)".

**Reasoning:**
- No new infrastructure, no paid plan, nothing extra stored, and no new copy of private media
  on our side.
- JPEG/PNG/WebP are already compressed, so a stored ZIP costs nothing and keeps bytes identical
  (Invariant 10).
- Streaming keeps memory flat whatever the part size.
- 500-photo parts stay well under the 4 GB classic ZIP limit even without ZIP64, and match the
  plans: Free and Standard fit in one file.

**Alternatives rejected:**
- A server-built archive in Storage: needs Supabase Pro for files over 50 MB, plus a background
  job and cross-region transfer (Vercel `iad1`, Supabase `ap-southeast-1`).
- Edge Functions: CPU limit.
- An in-memory blob ZIP: crashes phones at hundreds of MB.

**Consequences:**
- Some browsers and in-app browsers get the one-by-one fallback. That's acceptable because it
  is today's behavior, stated plainly.
- The download needs the page open while it runs, as today.
- A server-side archive job (shared with the Drive export, architecture §7e) stays possible
  later if hosts need "close the tab and get a link".

---

## D26 — Photo and theme storage on Cloudflare R2, before launch

**Status:** Accepted (2026-10-11). Built in Slice 25 (2026-10-11), a prerequisite of the ZIP
slice (26). It amends D1 (Supabase stays for Postgres, Auth and the DAL) and supersedes D7's TUS
mechanism. See "As built" at the end of this entry.

**Context:** FiveFrames sends far more data out than it takes in: guests scroll galleries, hosts
download whole events (as ZIPs, D25), and the Drive export will come later. A full Premium
event is about 6 GB of originals, and a busy gallery can serve over 100 GB.
- **Supabase** counts Storage egress against one shared quota: 5 GB on Free, 250 GB on Pro,
  then $0.09/GB uncached
  ([egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress)).
- **R2** egress is free through the S3 API, and storage is $0.015/GB-month
  ([R2 pricing](https://developers.cloudflare.com/r2/pricing/)).

There are no real customer photos yet, so moving now is a code change, not a data migration. That
was the founder's deciding reason.

**Decision:** Captures (originals and derivatives) and theme images live in one private R2
bucket per environment, under `captures/` and `theme/` prefixes (founder's choice, 2026-10-11).
They are reached only through the S3 API with server-held credentials:
- **Reads:** short-lived presigned GET URLs, minted by the DAL after the same access checks as
  today. A signed URL is still the result of authorization, never a substitute for it. No
  custom domain and no CDN in front of media (2026-10-11): a custom domain makes an R2 bucket
  public, presigned URLs don't work on one, and guarding it needs either a Pro-plan WAF rule or
  a Worker. Media is private and per-viewer, and R2 egress is free, so a CDN adds risk without
  saving cost. Browser caching (stable signed URLs within a time window) covers repeat views.
- **Uploads:** browsers upload directly to R2 under server-issued presigned authorization for
  one object key. That is the same trust shape as D7, with a different mechanism (below).
- **Server work:** derivatives, keepsake rendering, theme processing and permanent deletion
  (D18) read and write R2 from the server.

Supabase Storage is retired for media. Postgres, Auth, the DAL, RLS posture and every
invariant are unchanged.

**What the slice must settle (architecture §7h):**
- **Resumable upload without TUS.** R2 documents presigned PUT for single objects, and
  resumability through S3 multipart
  ([R2 uploads](https://developers.cloudflare.com/r2/objects/upload-objects/)). The product needs
  uploads that are "resumable or safely restartable" (product.md §14). Options:
  - a presigned single PUT for typical photos, safely restarted on failure;
  - server-signed multipart parts for large files.

  The Keep sequence's retry rules (CLAUDE.md, NET-02) must hold either way, and real-device
  venue-network checks rerun.
- **Placement.** An R2 location near the Philippines, since Vercel functions are in `iad1`.
  Confirm against R2's documented location options before creating the bucket.
- **CORS** on the bucket for browser PUT and GET: uploads and D25's ZIP fetches.
- **Credentials.** An R2 access key and secret, server-only and never `NEXT_PUBLIC_`. They are
  now as sensitive as the Supabase service-role key for media.
- **Existing dev objects.** Copy them across or let dev events lose their photos. This is a
  one-off decision for dev only; there is no production data.

**Needs the founder:** a Cloudflare account with R2 enabled (Cloudflare asks for a payment
method even within the free allowance), one bucket with the Asia-Pacific location hint and no
custom domain, and its keys placed in `.env.local` and Vercel by the
founder. Under CLAUDE.md, the agent doesn't create provider accounts or enable paid features.

**Alternatives rejected:**
- **Stay on Supabase Storage and migrate later:** egress becomes the main storage cost as
  events grow, and a later move means copying real customer media while it's live.
- **Supabase Storage behind a CDN:** cached egress is cheaper ($0.03/GB), but signed private
  URLs don't cache well per viewer, and it isn't free.

**Consequences:**
- The CLAUDE.md storage gotchas (signed TUS `…/upload/resumable/sign`, `lib/media/tus.ts`) are
  replaced when the slice lands.
- release-validation.md marks every case that uploads, displays or downloads media for rerun.
- A second vendor and secret to operate.

**As built (Slice 25, 2026-10-11): the open questions, settled.**
- **Upload: one restartable presigned PUT, not resumable multipart.** The browser declares type
  and size on reserve. The server refuses an unusable file before touching a slot, then signs
  the type, the exact length and the cache policy into a PUT for the one reserved key. Checked
  against the dev bucket: R2 answers 403 for another length, another type, a missing signed
  header or another key. Retry restarts the whole upload into the same key under the same
  `reserve_key`.
  - Chosen because phone photos are a few MB and the frame is consumed only at commit, so a
    restart costs bandwidth, never a frame or a duplicate.
  - Multipart means a create/part/complete protocol, server-signed parts, and client state to
    persist across reloads. It is the same kind of moving part as TUS, whose endpoint broke
    NET-02.
  - Revisit only if real venue checks (NET-02) show large photos failing repeatedly.
  - Product.md §14 allows "resumable *or* safely restartable."
- **Placement:** the dev bucket reports `APAC`.
- **CORS:** set by the founder in the Cloudflare dashboard. The app's token is object-scoped and
  can't read or change bucket settings.
- **Dev objects:** copied, not dropped (`pnpm ops:copy-media-to-r2`: 414 of the 420 objects live
  rows point at; the other 6 were already gone, from 2026-09-22 test events).
- **Orphans:** nothing removed an upload whose reservation lapsed, contrary to an earlier
  architecture note. D18 now deletes the event's whole `captures/{event_id}/` prefix, so orphans
  go at permanent deletion. No sweep runs during an event.


---

## D27 — Operator support access: operators run any event through the host's own pages, with every action logged

**Status:** Accepted (2026-10-11). Built in Slice 27 (architecture §5b "As built"). It amends D15's scope (not its
mechanism) and architecture §8b's "the Console never mints a media URL" boundary.

**Context:** FiveFrames is sales-led (D23). Staff sell every event, set it up with the host and
support it on the day, often from somewhere other than the venue. product.md §5.1.2 was written
for a self-service product, where staff are outsiders: operators could read state and perform
three mutations, and nothing else. In practice, "capture didn't open", "the date is wrong" or "hide
that photo, the host can't get to it" could only be fixed by the host, or by the host sharing their
login, which is worse than a logged staff tool. The founder asked for operators to have the host's
view plus more (product.md §5.1.3, 2026-10-11).

**Decision:** An operator can open any event's own host pages in **support access**, from the
Console, on any plan and without the host's approval:
- **Allowed:** what a host does to run and configure an event: details, Look, capture open and
  close, reveal and gallery settings, sharing, links, signage, and viewing and hiding photos.
- **Not allowed:** what owns the event or can't be undone: plan, payment, refunds, deletion of
  the event or a photo, original downloads, co-hosts and ownership. Favorites stay the host's.
- **Logged:** every action, including viewing photos, is a permanent, append-only log entry. The
  host sees it on their event page as "FiveFrames support"; the Console shows the operator.

Mechanism (architecture §5b):
- **One event-access check.** `getEventAccess(userId, eventId)` returns the caller's role on the
  event (`owner` or `support`, later `cohost`, §7f). Owner wins on an operator's own event.
- **Deny by default.** Each host DAL function admits roles explicitly. Owner-only functions keep
  their `host_id` predicate and are never touched.
- **Atomic logging.** A support change and its log entry commit together, the same way the
  capacity override does (D24).

**Reasoning:**
- It matches how the company actually works: staff already run these events with the host.
- The host's own pages are the right tool. A second, Console-side editor would duplicate every
  form and drift from what the host sees.
- The host can see the log, so access isn't hidden from the customer. Keeping deletion and
  downloads out bounds what one compromised operator account can do irreversibly.
- The shared check is the same change co-host access (§7f) needs, so this slice does that groundwork.

**Alternatives rejected:**
- **Keep the read-only Console:** forces shared logins.
- **Impersonating the host (signing in as them):** no attribution, reaches owner-only actions,
  and is listed as a non-goal.
- **A blanket "or operator" predicate on every host query:** a single missed function reaches
  payments or deletion. Explicit per-function roles fail closed instead.
- **Requiring the host's approval per session:** blocks the on-the-day case it exists for. The
  visible log is the accountability instead.

**Consequences:**
- Guest photos are now visible to staff in support access. The terms and privacy policy must say
  so before launch (product.md §19 open item).
- An operator account now reaches every event's photos and settings, so it is the most valuable
  login in the system. The grant stays the checked-in script (D15). Slice 27 did not add a
  second factor. It is a recommended follow-up before real customers, using Supabase Auth MFA on
  operator accounts, and needs the founder's go-ahead because it adds a sign-in step
  (progress.md).
- CLAUDE.md's "no DAL function an operator route could use to obtain a capture's signed image
  URL" narrows to the Console's own pages. Support access may sign **display derivatives** only,
  never originals.
- Every new host DAL function from here on must state which roles it admits.

## D28 — Readable share links and link previews

**Status:** Accepted (2026-10-11). Built (architecture §5 "Link shape", "Link previews").

**Decision:** Capture and gallery links carry the event name as a slug before the token
(`/g/maria-and-jon/<token>`), and both token pages give chat apps a preview image with the event
name, over the theme image only where that page would show it.

**Reasoning:**
- A bare 22-character token reads as spam in a chat. The name tells the recipient what it is.
- The token stays the whole credential, so product.md §8.2's "long and unguessable" still holds.
- A preview is a derivative like a keepsake, and reuses that renderer.

**Alternatives rejected:**
- **Slug only:** anyone who guesses an event name could open a revealed "anyone with the link"
  gallery. Breaks invariant 8 and criterion 27.
- **A short token beside the slug:** weaker for a shorter link, and §8.2 says the links are long.
- **The theme image in every gallery preview:** criterion 43 keeps it off a gallery link that
  grants no access.
- **A stored slug column:** a derived slug needs no migration, and an unread slug can't go stale.

**Consequences:**
- QR codes keep the bare token path. Printed signs and links shared before this change work.
- A gallery link shared before reveal may keep its plain preview in chat apps that cached it.
- Chat apps keep their own copy of a preview image. Rotating a link can't recall it.

## D29 — Keepsakes after expiry, a guest preview of the Full Set, and host-made Full Sets

**Status:** Accepted (2026-10-11). Built (architecture §7b; product.md §10.2, §10.2.2, §10.2.3,
invariant 14, criteria 94–97). Amends D20.

**Decision:**
- Guest keepsakes, of both families, work until the event is archived or its media is deleted,
  not only until hosted access expires. The guest theme image follows the same window.
- While capture is open and a session can still reach five, the guest's own keepsake picker shows
  "Your five" as a browser-only preview of the photos kept so far, with empty slots plain and
  Share and Save off. There is no other Full Set surface before five.
- The event's owner can make one guest session's Full Set keepsake from the Photos tab, chosen by
  session, built from the same five in the same order as the guest's.

**Reasoning:**
- Free events expire after 7 days. Their guests still had their own photos and originals on the
  page, but their keepsake actions vanished without explanation. Keepsakes are derivatives of
  photos the guest can already download, so they share that window.
- The owner asked for guests to see what their five together would look like. A preview inside
  the picker the guest already opened shows that without a card, count or prompt, so the
  allowance still isn't presented as a task.
- Hosts wanted to make a guest's Full Set themselves. Choosing a session, not photos, keeps the
  Full Set one guest's five in canonical order and reuses the existing eligibility rule.

**Alternatives rejected:**
- **A preview with "take more photos" copy, or a Full Set card before five:** it's an engagement
  nudge (product.md §4), and after capture closes it can never be completed.
- **Exporting a partial set:** a Full Set is five. The export builder refuses an empty slot.
- **Host picks any five photos:** a keepsake would mix guests' photos, against invariant 14's
  "never another guest's content".
- **Support access making host Full Sets:** a keepsake is a download of guest media, and those
  stay owner-only (D27).

**Consequences:**
- `isKeepsakeEventReachable` no longer refuses `expired`. Integration tests now expect a keepsake
  after expiry and refusal once archived or media-deleted.
- `buildFullSetPreviewInput` is DOM-only. `buildFullSetKeepsakeInput` refuses an empty slot.
- New owner-only route `GET /events/[eventId]/keepsake/[guestSessionId]/[styleId]`, with
  `listHostFullSets` and `makeHostFullSetKeepsake` in `lib/dal/keepsakes.ts`.
- `keepsakeResponse` moved to `lib/keepsakes/respond.ts`, shared by the guest and host routes.

## D30 — Support access may download originals and make guest Full Sets, logged

**Status:** Accepted (2026-10-11). Built (architecture §5b; product.md §5.1.3, §10.2.3, criteria
22, 91, 97, 98). Amends D27 (support had display derivatives only) and D29 (host Full Set was
owner-only).

**Decision:** An operator in support access can download originals, individually and with
"Download all", and make a guest's Full Set keepsake from the Photos tab. Each one is a
`support_actions` entry the host sees: every original, every ZIP part, and one keepsake entry
per guest per 30 minutes.

**Reasoning:**
- Operators set up and run events for hosts who aren't technical. Sending the host their photos,
  or a guest's Full Set, is part of that support, and making the host do it defeated the point.
- Invariant 13 holds: the action is permitted, but never silent. Logging happens before any URL
  is signed or any keepsake rendered, so a failed log write gives nothing.

**Alternatives rejected:**
- **Display copies only:** not what a host asking for "the photos" means.
- **A pre-signed original link in support's grid, logged on page load:** logs a view, not a
  download, and leaves a working URL nobody logged using. Support gets a same-origin route that
  logs and redirects.
- **One log entry per keepsake style tried:** the picker renders each style it shows, so this
  would flood the host's log with one action.

**Consequences:**
- Migration `20261011050000_support_downloads.sql`: three action keys, and
  `log_support_access` admits them. Already applied to the database local `.env.local` points at, which is production (project `lrheuifbgbplekxnljfv`), on 2026-10-11, without prior approval. It is additive and safe under older code.
- Google Drive export stays owner-only when it ships.
- The terms and privacy copy must say staff may download photos (product.md §5.1.3, §19).

## D31 — Occasions and looks: curated variety recommended by occasion, not an editor

**Status:** Accepted (2026-12-08). Built 2026-12-09 on `feat/pilot-feedback` (architecture §7i):
17 launch looks, the registry, the migration (local only, not applied to production) and the host
Look UI. The looks' design is a draft awaiting visual approval (design-direction.md → "Launch
looks: design pass"). Product: product.md §10.1 ("Occasion and look"),
§10.4, §10.5, §11.3, §15.3.1, criteria 99–104. Extends D19/D20 (theme and keepsake registry);
supersedes nothing.

**Decision:** The host picks the event's **occasion** (Wedding, Debut, Birthday, Christening &
dedication, Party, Corporate, Reunion & trips, Other) and one of FiveFrames' **looks**. A look is a closed, curated visual
treatment (type, texture or ornament, neutral backgrounds, how prominently the theme image is
used) that dresses keepsakes of both families and every signage format. The occasion only
orders the looks: its own come first, every other look is one tap away. Each occasion recommends
five looks, one of them its default, drawn from one shared pool of about 21 looks (a look may serve
several occasions). Other is a real occasion, and its default look is today's design. Launch is
phased: Wedding, Debut and Birthday ship with five looks, the other occasions with at least three
(about 14 looks), and every occasion reaches five in the first updates after launch.
The guest still picks only the style, in the event's look. Paid plans get every look; Free gets
each occasion's default look. The host keeps exactly one theme image, which some looks feature
prominently.

**Reasoning:**
- The ten keepsake styles and five signage formats share one typographic voice and one sign
  layout, so a wedding, a debut and a company offsite look the same. Hosts want outputs that
  feel made for their celebration.
- A look multiplies variety across the existing layouts (looks × five styles per family)
  instead of adding bespoke templates, so each new look costs a design pass, not ten templates.
- Debut and Christening & dedication are their own occasions: both are frequent Filipino
  celebrations whose look differs from a playful birthday or a party.
- A shared pool gives 40 recommendation slots (8 × 5) from about 21 designs, a little over half
  the work of designing per occasion.
- Recommending by occasion helps hosts choose without hiding anything from those whose event
  fits no category (an engagement party, a 50th anniversary).
- In the Philippines, signage built around the couple's prenup photo is expected. One theme
  image, used boldly by some looks, covers it without multiple image layers (§10.5).
- Other's default being today's design means live pilot events change nothing.

**Alternatives rejected:**
- **A design editor now:** out of scope for MVP (§10.5), and it undoes "an event with no
  customization must look finished". Deferred, not ruled out (§18 Post-MVP).
- **Separate keepsake style sets per occasion:** every style costs DOM/export parity work, and
  the set would multiply by the number of occasions.
- **Fewer looks (about 10 in total):** too little choice per occasion; the founders expect five
  per occasion (2026-12-08).
- **The occasion hides other occasions' looks:** hosts don't fit neatly into categories.
- **Occasion-specific guest copy or capture behavior:** the occasion is a design filter only.
- **Several theme images per event:** one photo, used prominently, is enough (founders'
  decision, 2026-12-08).

**Consequences:**
- Schema: `events.occasion` (closed set, default `other`) and a nullable `events.look` (null =
  the occasion's default). Forward migration only. Local `.env.local` points at production, so it
  is written but **not applied** without explicit approval.
- A client-safe look registry beside `lib/theme/accents.ts`: keys, labels, the occasions each look
  is recommended for, each occasion's default, and plan availability. Host-facing controls show
  labels, never keys.
- **Looks are parametric, not bespoke templates.** A look is a set of tokens (type pairing,
  texture or ornament, neutral palette, theme-image treatment) that every keepsake style and
  signage format reads. 21 looks of hand-built layouts would be about 315 separate compositions.
  Share font pairs across looks to keep the bundled font weight down.
- Templates take look tokens through the existing closed render inputs. Nothing host-entered
  reaches CSS or SVG. Each look's fonts are bundled TTFs (Satori and the outlined signage text both
  need them).
- Free gating where bytes are served: keepsake and signage routes check the look against
  `eventPlanFeatures(event)`, the same way as `isStyleAllowed` and `isSignageFormatAllowed`.
- Support access: `occasion` and `look` join `support_update_event`'s per-action allowlist and
  `lib/support/labels.ts`.
- Tests: DOM/export parity, `signage.test.ts` and the real-decoder QR tests run for every look.
  The QR plate stays unthemed in every look.
- Design work is the main cost. Launch with fewer occasions fully designed, and add looks later
  (§18 Post-MVP).

**Sourcing the looks (so they don't read as generic):**
- Today every output uses one display face (Fraunces 600) and one sans (Plus Jakarta Sans) on flat
  fills, and host previews use flat illustrations. That, more than layout, is why they look alike.
- A human designer sets each look's direction. Hand-drawn ornament (Filipiniana lace, botanicals,
  clouds) comes from a commissioned Filipino illustrator. Geometric patterns (confetti,
  banderitas, stripes) can be drawn in-house.
- Each look starts from a reference board of what Filipino hosts already choose (invitations,
  debut and wedding signage, local stationery), not from a generic template.
- Fonts and ornaments are licensed for generating images for customers. Open-licensed (OFL)
  fonts are bundled freely; marketplace fonts and packs need an app or extended licence, checked
  per asset. No AI-generated art (product.md §10.5).
- Host previews switch to licensed real photography of Filipino events.
- Before building all 21, 3–4 looks are rendered and shown to pilot hosts. A look ships only if
  hosts pick it.
- A look never filters or tints a guest's photo. Its character comes from type, texture,
  ornament and the theme-image treatment.

**Look definition files (the foundation for a later builder):**
- Each look is one versioned JSON file (`id`, `version`, `label`, `occasions`, `defaultFor`,
  `typography`, `palette`, `surface`, `ornaments`, `themeImage`, `accentUse`), validated in tests.
  Every keepsake style and signage format renders from it.
- Closed vocabulary only: fonts, textures and ornaments are names from bundled, licensed
  registries, and placements and treatments come from fixed lists. No raw CSS, no host-entered
  values, nothing that can reach the QR plate. Palette colours are look neutrals checked for
  contrast with every accent; the accent itself stays the host's.
- The validation suite renders every look × style × format, checks contrast, runs the signage
  layout model and QR decode, and fails the build on a broken look.
- Editing a look changes only what is generated afterwards, like any theme change (product.md
  §10.1). Exported keepsakes and downloaded signage are untouched.
- The files live in the repo and are reviewed like code. A later internal builder for FiveFrames
  designers edits the same files within the same validation, and doesn't conflict with
  product.md. A host-facing builder remains a product change (§18 Post-MVP).

## D32 — Join code: a short, limited shortcut to the capture link

**Status:** Accepted (2026-12-08). Built 2026-12-09 on `feat/pilot-feedback` (architecture §5
"Join code"); not deployed, migration not applied to production. Product: product.md §8.1 ("Join code"), §11.2, §11.3,
§13, §15.3.1, §16, §19, invariant 7, criteria 105–109. Narrows D28's "long and unguessable"
reasoning for one extra entry path; the capture and gallery links themselves are unchanged.

**Decision:** Every activated event has a six-character join code from an alphabet without
look-alikes (no 0/O, 1/I/L), shown as `K7Q-M4X`. A guest types it on a public join page and is sent
to the event's capture page. The code is tied to `event_token`: rotating the link mints a new code,
turning the link off clears it. It admits new guests only until the automatic capture close.
After that, it resolves only for a browser that already holds that event's guest-session cookie.
Wrong codes are limited per network, and every failure gets one generic answer.

**Reasoning:**
- Pilot guests with older phones couldn't scan the QR. A code can be printed beside every QR and
  read out by an MC, which is how Filipino events already run.
- Six characters are easy to type and say. With about 30 symbols that is ~729 million codes. The
  attempt limit, and codes going quiet at capture close, keep guessing a live code impractical.
- A code only grants what the capture link grants. A guessed code lets a stranger join, not see
  the gallery (invariant 8 holds).
- Closing the code at the final capture close shrinks its useful life from months to days. The
  cookie check keeps a code-joined guest's way back to their own photos (product.md §8.3).

**Alternatives rejected:**
- **8 characters:** safer, but harder to read out. The founders chose 6 (2026-12-08).
- **A shorter capture link to type instead:** the token is the credential, and D28 rejected
  shortening it.
- **Code valid for the whole hosting period:** months of exposure for no guest benefit.
- **A paid rate-limiting service:** new infrastructure. A small Postgres-backed limiter is enough.
- **Per-IP limit on every attempt:** a venue shares one IP. Only failures count.

**Consequences:**
- Schema: `events.join_code` (unique, nullable), set and cleared with `event_token` in the same
  statement or trigger, so activation, rotation and revocation can't leave a stale code. A
  backfill for activated events with a token. A failure-counter table keyed by a salted hash of the
  client IP (no raw IPs stored), pruned on a schedule. A Postgres function resolves a code and
  records a failure in one call. Forward migrations only. Local `.env.local` points at
  production, so they are written but not applied without explicit approval.
- New public route `/join` as a plain HTML form with a server action, so it works without
  client JavaScript on older browsers. It redirects to the existing capture link shape.
- Signage: the code and the join page's address become laid-out text in
  `lib/media/signage-layout.ts` on every format, outside the QR's quiet zone, with
  `signage.test.ts` and the real-decoder QR tests updated. Previews use a placeholder code, never a
  minted one.
- Host event page and Settings → Links show the code. Support access sees it like the link.
- Free shows the code (product.md §15.3.1).
- The concurrency rule applies: code minting under rotation needs an integration test against a
  real Postgres, not production.

## D33 — Occasion keepsakes and signage: the occasion decides the designs, the look dresses them

**Status:** Accepted (2026-12-09). Not built. Product: product.md §10, §10.1, §10.2, §10.2.1,
§10.2.2, §11.3, §18, criteria 44, 99, 102 amended, criteria 110–114. Amends D19/D20 (one
registry of five Single-photo and five Full Set styles shared by every event) and D31 ("every
style is available in every look").

**Decision:**
- **The occasion decides the designs.** Each occasion has its own:
  - five Single-photo keepsake styles;
  - five Full Set keepsake styles;
  - one design of each signage format.
- **The look comes after and dresses them:** typography, colour, texture, ornament,
  theme-image treatment.
- **One job each.**
  - A layout never picks colours, fonts or textures; only the look does.
  - A look never moves a photo or changes a shape; only the occasion does.
  - Style names are physical objects (Invitation, Ticket). Look names are moods (Classic,
    Confetti). No name is used for both.
- **No new choices for anyone.**
  - Hosts still pick an occasion and a look. Guests still pick one of five styles.
  - Occasion copy: "Sets the keepsake and sign designs for your kind of event."
  - Look copy: "Sets the style: type, colour and finish."
  - The Look page shows the occasion first, and its previews change when the occasion does.
- **Two anchors in every occasion:** **Print** (Single-photo) and **Signature** (Full Set).
  Each occasion designs only four new styles per family. Free is unchanged, because Free's
  styles are exactly these two.
- **Other keeps today's ten styles and signage, unchanged.** FiveFrames Original on Other stays
  byte-identical (criterion 101), so pilot events, all of which are Other, don't change.
- **All seven occasions in one build** (the user, 2026-12-09, replacing the earlier Phase 1 of
  Wedding, Debut and Birthday): 8 keepsake designs and 5 sign designs each, so 56 keepsakes and
  35 signs. An occasion whose designs haven't shipped would use Other's.
- **Review:** each occasion is approved by eye in its five recommended looks plus FiveFrames
  Original, on `/design-system`. Automated tests cover every look × occasion × style and format
  for rendering, legibility, contrast and QR decoding.

**Reasoning:**
- After reviewing the looks, the user wanted the keepsakes and signage themselves to vary by
  occasion: "the look can come after". Looks change the dressing, but every event laid photos
  out the same ten ways.
- Per occasion is about a third of the per-look effort, and matches how hosts think: a wedding
  keepsake and a birthday keepsake differ in kind; two wedding looks differ in style.
- Keeping the two anchors and the same two host choices keeps the model simple. The extra work
  is design, not new settings.
- Keepsakes are rendered on demand and never stored (D20), so an occasion change simply changes
  the next render. There's nothing to migrate.

**Rules that still hold:**
- **Keepsake inputs stay closed** (architecture §7b): name, date, hashtag, accent, look, theme
  image, photos, and the guest message only where a Single style shows one. A style picks
  layout, never new data. No guest name, links, counts or location.
- **Full Set rules are unchanged:** exactly five captures, in commit order, with the
  deterministic `coverCrop` crops, and never partial.
- **Signage:** every new sign is placed by `signage-layout.ts`. The QR plate is never themed, the
  quiet zone is untouched, and every look × occasion × format must decode in the real-decoder
  tests.
- **Style ids** become occasion-scoped (for example `wedding.arch`). Today's ids keep their
  names: `print` and `signature` everywhere, the rest under Other. Existing keepsake URLs keep
  working.
- **The plan gate** (`isStyleAllowed`) checks the style against the event's occasion *and* plan,
  on the server where bytes are served.

**Alternatives rejected:**
- **Unique per look:** the most variety, but ~160 designs to draw, test and keep consistent.
- **A shared pool, five picked per look:** feasible, but the user wanted designs tied to the
  occasion.
- **Five new styles per occasion, with no shared anchors:** more variety, but 25% more design
  work, and Free would need its own styles per occasion.

## D34 — Wedding collections, a host-picked sign design, and Christmas as an occasion

**Status:** Accepted (2026-12-09). Built and shipped (`main` at `669de4c`), extended to Birthday,
Christmas and Corporate, and locked as shipped by the user on 2026-12-10 ("the current designs
are good for now, lets lock in with the current choices"). Product: product.md §10, §10.1,
§10.2, §10.2.1, §10.2.2, §11.3, §15.3.1, §18, criteria 44, 54, 99, 102, 110, 112 amended,
criteria 115–122. Extends D33. Designs: design-direction.md → "Wedding collections (D34)".

**Context.** The user rejected D33's Wedding styles as generic ("it doesn't strike like it's for
a wedding"). Three premium prototype directions were made (Invitation suite, Romantic botanical,
Wedding editorial), and the user decided: "keep all wedding ones, host picks the sign, add
christmas" (2026-12-09). Wedding is expected to be the most-used occasion and Christmas the next,
especially in the Philippines.

**Decision:**

**a) Wedding keeps all three directions, as collections.**
- Wedding's styles are the two anchors (Print and Signature, D33) plus three **collections**:
  **Invitation suite**, **Romantic botanical** and **Wedding editorial**. Each collection has 4
  Single-photo and 2 Full Set styles, so Wedding offers 13 Single-photo and 7 Full Set styles.
- Wedding is the stated exception to D33's "five per family". Every other occasion keeps exactly
  five per family.
- The guest picker shows the anchor first, then each collection's styles grouped under the
  collection's name, in the event's look. A collection is a grouping in the picker only: not a
  host setting, not a filter on the event. The guest still picks only the style.
- Free still gets only the anchors (Print and Signature), as in D33.
- These replace D33's Wedding styles. The D33 Wedding ids (`wedding.arch`, `wedding.placecard`,
  `wedding.invitation`, `wedding.vellum`, `wedding.album`, `wedding.gallery`, `wedding.ribbon`,
  `wedding.archrow`) are **retired** and leave the registry. New ids must not reuse them.
  - Keepsakes are never persisted (D20), so nothing stored refers to them. Only a keepsake URL or
    a picker left open across the release could.
  - A retired id is refused like any id the gate doesn't know: the keepsake routes answer it as
    not found (`isStyleAllowed` returns false for an id that isn't in the registry, and
    `lib/dal/keepsakes.ts` returns `not_found`). There is no silent fallback to another style.
  - The guest picker opens on the preselected style each time (its choice is in-memory state), so
    reopening it after the release simply shows the new styles.

**b) The host picks the sign design where an occasion has more than one.**
- Wedding has three sign designs, one per collection: **Invitation**, **Botanical** and
  **Editorial**. The default is **Invitation**. Every other occasion keeps its one D33 sign design
  and shows no choice.
- It is a per-event host setting on the signage screen, stored on the server: a future migration
  adds an `events` column with a closed key set and a check constraint. An unset or unknown value
  reads as the occasion's default. It is a design choice, not part of the theme image or accent.
- Support access may change it, like the occasion and look, so it joins `support_update_event`'s
  allowlist and `lib/support/labels.ts`.
- It changes only the sign's form and ornament. The QR plate, quiet zone, join line and lockup
  rules (product.md §11.3) are unchanged, and every mark is placed by `signage-layout.ts` and
  checked by the signage tests, including real-decoder QR tests for every design × look × format.
- The look still dresses the sign. A sign-design choice made under Wedding has no effect if the
  occasion changes; the new occasion's design (or its default) applies.
- Free gets only the default sign design. The gate is where the bytes are served, beside
  `isSignageFormatAllowed`, never a UI-only hide.

**c) Christmas becomes an occasion.**
- Key `christmas`, label "Christmas", listed after Reunion & trips and before Other.
- It needs a forward migration extending `events_occasion_check`, its own D33-style keepsake
  styles (Print and Signature plus four of each family) and sign design, a default look and
  recommended looks.
- Context: in the Philippines the season runs from September to January. Family Noche Buena,
  company Christmas parties and reunions are common, and the parol is the defining motif.
- Its direction is being prototyped (three directions) and is the user's pending choice. Until
  its designs ship, Christmas uses Other's designs, like any occasion whose designs haven't
  shipped (D33).
- Christmas is not a capture or plan change. An occasion still never changes the capture flow,
  plan, price or frame count.

**Extended 2026-12-09, accepted 2026-12-10.** Birthday, Christmas and Corporate got three
collections each, ported from premium prototypes, with three host-picked sign designs, one per
collection. Birthday's and Corporate's collections replace their D33 styles and signs; this was
first built as provisional and the user accepted it on 2026-12-10. Unlike Wedding's, these
collections and sign designs carry their own palette, type and ornament: the look and the
accent don't change them, and over a theme image their signs use a neutral shade. Debut,
Christening & dedication, Party, Reunion & trips and Other keep their D33 designs, dressed by
the look.

**Reasoning:**
- Wedding is the core occasion. Three distinct premium directions give its guests a real choice
  between kinds of keepsake, and the user wanted to keep all of them.
- Grouping by collection keeps a 13-style picker readable. A host-chosen collection would add a
  setting and hide designs the guest might prefer, so the grouping stays presentational.
- A sign is printed once and placed at the venue, so it has to match the host's stationery. That
  is the host's decision, not the guest's.

**Alternatives rejected:**
- **Pick the best of the three and keep five per family:** a shorter picker, but it loses designs
  the user wants.
- **The host picks one Wedding collection for keepsakes too:** consistent with the sign, but it
  adds a host setting and narrows guest choice.
- **Christmas as a look on Party or Reunion:** a look can't change layout (D33), and Christmas
  needs its own objects (parol, gift tag, Noche Buena table).

## D35 — Looks retired; every occasion gets collections

**Status:** Deferred 2026-12-10 (user: current designs locked for now). Not built. Both parts
are deferred: retiring looks, and collections for the remaining occasions. The reasoning below is
kept for when it is picked up again. product.md was returned to the shipped behaviour (looks are
a host choice; criteria 100, 103, 104 restored; criteria 123–128 marked deferred). When
accepted, this decision's product.md changes were: §4 principle 10, §5.1.3, §10,
§10.1, §10.2, §10.2.1, §10.2.2, §10.4, §10.5, §11.1, §11.3, §13, §15.3, §15.3.1, §18, §19;
criteria 100, 103, 104 withdrawn, several amended, criteria 123–128. Partly supersedes D31 and
the "the look dresses them" parts of D33 and D34. Designs: design-direction.md → "Looks retired
(D35)" and "Remaining occasions (D35)".

**Context.** D34's collections (Wedding, then Birthday, Christmas and Corporate) each carry their
own palette, typography and ornament. A D31 look laid on top either clashes with that design or
adds a host choice that changes little. The user approved the collections ("I like how premium
they feel"), asked for the same treatment for the other occasions, and agreed that with them
"we don't really need the looks" (2026-12-09).

**Decision:**

**a) Looks are retired.**
- After this, the host's design choices are the **occasion**, the **sign design** (D34, now for
  every occasion), and the optional **theme image**, **accent color** and **hashtag**. Guests pick
  a style, grouped by collection. Nothing else restyles a design.
- **Accent stays**, for guest screens as today. Collections use their own palettes; a template
  uses the accent only where it explicitly opts in, always through accent registry keys and
  `accentCssVars`, never a raw or host-entered string.
- **Free** still gets only the anchors (Print, Signature) and the occasion's default sign design,
  gated where the bytes are served.
- **`events.look` stays in place, unused.** Dropping it would destroy data. Reads ignore it, and
  any later removal of the column is a separate decision.
- The host Look page and look picker are removed; the theme settings keep occasion, image,
  accent and hashtag. The `/design-system` Look filter is removed.
- **Safeguard replacing `effectiveLook` and Original parity:** Other/Original output stays pinned
  by a golden file until Other's own collections land, so an event on Other renders exactly as
  before whatever look is stored on it.
- **Sequencing:** looks are retired only after every occasion has its collections. Debut,
  Christening & dedication, Party, Reunion & trips and Other rely on looks for variety until then.
- **Consequences when built:** the CLAUDE.md gotcha "Looks (D31) resolve only through
  `effectiveLook`" must be rewritten (not edited now); support access's allowlist entry for
  `look` becomes moot and leaves `support_update_event` and `lib/support/labels.ts`, while
  `sign_design` stays; release-validation LOOK-* rows are superseded.

**b) The remaining occasions get collections.**
- Order: **Debut** (big in the Philippines), **Christening & dedication**, **Party**, **Reunion &
  trips**, then **Other** last, because Other needs designs that suit any event.
- Each gets the D34 shape: the anchors (Print, Signature) plus **3 collections**, each with 4
  Single-photo and 2 Full Set styles, and **3 sign designs** (one per collection) with a host
  pick and a default. Same premium bar as Wedding, Birthday, Christmas and Corporate.
- Designs are built directly into code and reviewed on `/design-system`. There is no separate
  prototype step, at the user's request.
- Every occasion therefore offers 13 Single-photo and 7 Full Set styles. D33's "five per family"
  no longer holds anywhere; D34's Wedding exception becomes the rule. Each occasion's D33
  designs are replaced when its collections land.

**Reasoning:**
- A collection is already a complete design; a second axis (the look) multiplied combinations to
  test and confused hosts ("wouldn't this confuse with looks?") without adding real variety.
- Fewer host choices: occasion and sign design are concrete; a look was abstract.
- Keeping the column avoids a destructive migration for no gain.

**Alternatives rejected:**
- **Keep looks as a finish over collections:** clashes with art-directed palettes and doubles
  the test matrix.
- **Turn each look into a collection:** looks are moods, not objects; they don't change layout,
  so they don't make distinct keepsakes.
- **Drop the `events.look` column now:** destroys data and needs a production migration for no
  user-visible benefit.

## D36 — Auth emails: Supabase sends through Resend SMTP; templates are React Email in the repo

**Status:** Accepted 2026-12-10 (user: "lets write the react email templates"). Built.
Operating steps: [runbooks/auth-emails.md](./runbooks/auth-emails.md).

**Context.** Auth emails (sign-up confirmation, password reset) came from Supabase's built-in
sender with its default template. That service sends only to the project's team members, at 2
emails an hour, and Supabase says it "is not meant for production use"
([auth-smtp](https://supabase.com/docs/guides/auth/auth-smtp)). A real host could not confirm an
account. The user wanted FiveFrames branding, `fiveframes.app` as the sender, templates kept in
the repo, and React Email.

**Decision:**
- **Supabase Auth keeps sending.** Resend is its custom SMTP server, set in the dashboard, with a
  sending-only API key for `fiveframes.app`. Email rate limit 100 an hour (a cap on abuse; only
  hosts receive auth emails).
- **Templates are React Email components in `emails/`**, exported by `pnpm email:export` to
  `supabase/templates/` (used by local Supabase through `config.toml`) and pasted into the
  production dashboard by the user when they change. `emails/_shared/emails.test.tsx` keeps the export,
  the config subjects and the links in step.
- **Links go to our `/auth/confirm` with `{{ .TokenHash }}`**, built from `{{ .SiteURL }}`, not
  Supabase's `{{ .ConfirmationURL }}`. The link shows `fiveframes.app`, and `verifyOtp` works in
  any browser, where a PKCE `code` only works in the browser that started the flow.
- Covered: Confirm sign up, Reset password, and the optional Password changed notification. The
  app triggers no other auth email.

**Reasoning:** sending stays independent of our deployment. A Send Email hook would put our app
on the sign-up path (Supabase allows it 5 seconds) for templates that change a few times a year.
The one manual step, pasting changed HTML into the dashboard, is rare.

**Alternatives rejected:**
- **Supabase Send Email hook → our route → Resend API:** no pasting, but every sign-up and reset
  then depends on our deployment and a 5-second limit. It also means verifying webhook
  signatures and building every link type ourselves. Revisit if auth emails ever need per-host
  data.
- **Sending auth emails ourselves with admin-generated links:** reimplements Supabase's token
  flow for no gain.
- **Pushing templates through the Management API from a script:** it changes production
  configuration, so it would be the user's to run anyway, and saves little over pasting.

**Consequences:** the hosted-access expiry warning (D18) still has no email channel. When it is
built, it is our own email: it would send through Resend's API from the app and reuse
`emails/`, which is not part of this decision.
