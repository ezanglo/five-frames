import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServiceClient } from "@/lib/supabase/service-client";
import { createDraftEvent, getEventForHost, revokeEventToken, rotateEventToken, setEventPlan } from "@/lib/dal/events";
import { activateFreeEvent } from "@/lib/dal/payments";
import { pruneJoinAttemptFailures, resolveJoinCode } from "@/lib/dal/join-code";
import { grantOperator } from "@/lib/dal/operators";
import { generateLinkToken } from "@/lib/auth/link-tokens";
import { formatJoinCode, isWellFormedJoinCode } from "@/lib/join-code/code";
import { cookieNameForEventToken, GUEST_SESSION_COOKIE_PREFIX } from "@/lib/auth/guest-session-token";
import type { EventRow } from "@/lib/db/types";

/**
 * Join code (decision D32, product.md §8.1, criteria 105–109) against the local Postgres
 * (architecture §11). The code is owned by a trigger tied to `event_token`, and the limiter and
 * the "closed for good" rule live in `resolve_join_code()`, so these run against the real
 * functions, including concurrent rotations and concurrent failures.
 */

const supabase = createServiceClient();
const suffix = crypto.randomUUID();
let hostId: string;
let operatorId: string;

const clientKey = () => `test-${crypto.randomUUID()}`;
const cookieHash = (token: string) => cookieNameForEventToken(token).slice(GUEST_SESSION_COOKIE_PREFIX.length);

async function createUser(label: string): Promise<string> {
  const { data, error } = await supabase.auth.admin.createUser({
    email: `join-${label}-${suffix}@example.test`,
    password: crypto.randomUUID(),
    email_confirm: true,
  });
  if (error) throw error;
  return data.user.id;
}

/** An activated event with a live capture link and open capture, as activation leaves it. */
async function activatedEvent(patch: Partial<EventRow> = {}): Promise<EventRow> {
  const event = await createDraftEvent(hostId, `Join test ${crypto.randomUUID()}`);
  const now = Date.now();
  const { data, error } = await supabase
    .from("events")
    .update({
      activated_at: new Date(now).toISOString(),
      event_token: generateLinkToken(),
      gallery_token: generateLinkToken(),
      capture_opened_at: new Date(now).toISOString(),
      safety_net_closes_at: new Date(now + 60 * 60 * 1000).toISOString(),
      hosted_until: new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString(),
      ...patch,
    })
    .eq("id", event.id)
    .select()
    .single();
  if (error) throw error;
  return data as EventRow;
}

async function reload(eventId: string): Promise<EventRow> {
  const event = await getEventForHost(hostId, eventId);
  if (!event) throw new Error("event vanished");
  return event;
}

beforeAll(async () => {
  hostId = await createUser("host");
  operatorId = await createUser("operator");
  await grantOperator(operatorId);
});

afterAll(async () => {
  await supabase.from("operators").delete().eq("user_id", operatorId);
  if (hostId) await supabase.auth.admin.deleteUser(hostId);
  if (operatorId) await supabase.auth.admin.deleteUser(operatorId);
});

describe("join code lifecycle (criteria 105, 107)", () => {
  it("a Draft has no code; activation mints a six-character code with no look-alikes", async () => {
    const draft = await createDraftEvent(hostId, `Free ${crypto.randomUUID()}`);
    expect(draft.join_code).toBeNull();

    expect((await setEventPlan(hostId, draft.id, "free"))?.plan).toBe("free");
    const result = await activateFreeEvent(hostId, draft.id);
    expect(result.outcome).toBe("activated");
    const activated = await reload(draft.id);
    expect(activated.event_token).not.toBeNull();
    expect(isWellFormedJoinCode(activated.join_code!)).toBe(true);
    expect(activated.join_code).not.toMatch(/[01OIL]/);
  });

  it("rotating the link mints a new code and the old one stops working; turning it off clears it", async () => {
    const event = await activatedEvent();
    const first = event.join_code!;
    expect((await resolveJoinCode(first, clientKey(), [])).outcome).toBe("ok");

    const rotated = await rotateEventToken(hostId, event.id);
    expect(rotated!.event_token).not.toBe(event.event_token);
    expect(isWellFormedJoinCode(rotated!.join_code!)).toBe(true);
    expect(rotated!.join_code).not.toBe(first);
    expect(await resolveJoinCode(first, clientKey(), [])).toEqual({ outcome: "not_found" });
    expect(await resolveJoinCode(rotated!.join_code!, clientKey(), [])).toEqual({
      outcome: "ok",
      eventToken: rotated!.event_token,
    });

    const revoked = await revokeEventToken(hostId, event.id);
    expect(revoked!.event_token).toBeNull();
    expect(revoked!.join_code).toBeNull();
    expect((await resolveJoinCode(rotated!.join_code!, clientKey(), [])).outcome).toBe("not_found");

    const reissued = await rotateEventToken(hostId, event.id);
    expect(isWellFormedJoinCode(reissued!.join_code!)).toBe(true);
    expect(reissued!.join_code).not.toBe(rotated!.join_code);
  });

  it("support access rotating the link changes the code too", async () => {
    const event = await activatedEvent();
    const rotated = await rotateEventToken(operatorId, event.id);
    expect(rotated!.event_token).not.toBe(event.event_token);
    expect(rotated!.join_code).not.toBe(event.join_code);
    expect(isWellFormedJoinCode(rotated!.join_code!)).toBe(true);
  });

  it("a settings change by support leaves the code alone", async () => {
    const event = await activatedEvent();
    const { error } = await supabase.rpc("support_update_event", {
      p_operator_id: operatorId,
      p_event_id: event.id,
      p_action: "settings_changed",
      p_patch: { name: "Renamed by support" },
    });
    expect(error).toBeNull();
    expect((await reload(event.id)).join_code).toBe(event.join_code);
  });

  it("nothing but a token change can set or clear the code", async () => {
    const event = await activatedEvent();
    await supabase.from("events").update({ join_code: "ABCDEF" }).eq("id", event.id);
    expect((await reload(event.id)).join_code).toBe(event.join_code);
    await supabase.from("events").update({ join_code: null }).eq("id", event.id);
    expect((await reload(event.id)).join_code).toBe(event.join_code);
  });

  it("concurrent rotations leave exactly the code that belongs to the final token", async () => {
    const event = await activatedEvent();
    const results = await Promise.all(Array.from({ length: 20 }, () => rotateEventToken(hostId, event.id)));
    const codes = results.map((r) => r!.join_code!);
    expect(new Set(codes).size).toBe(codes.length);
    const final = await reload(event.id);
    expect(codes).toContain(final.join_code);
    expect(await resolveJoinCode(final.join_code!, clientKey(), [])).toEqual({ outcome: "ok", eventToken: final.event_token });
    for (const stale of codes.filter((c) => c !== final.join_code)) {
      expect((await resolveJoinCode(stale, clientKey(), [])).outcome).toBe("not_found");
    }
  });

  it("many activated events never share a code", async () => {
    const events = await Promise.all(Array.from({ length: 25 }, () => activatedEvent()));
    const codes = events.map((e) => e.join_code!);
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe("join page resolution (criteria 106, 108)", () => {
  it("ignores case, spaces and dashes, and leads to the capture link — never the gallery", async () => {
    const event = await activatedEvent();
    const grouped = formatJoinCode(event.join_code!);
    for (const typed of [grouped, grouped.toLowerCase(), ` ${grouped.replace("-", " ")} `, event.join_code!.split("").join(" ")]) {
      const result = await resolveJoinCode(typed, clientKey(), []);
      expect(result).toEqual({ outcome: "ok", eventToken: event.event_token });
      expect(JSON.stringify(result)).not.toContain(event.gallery_token!);
    }
  });

  it("while the host has merely closed capture, the code still leads to the event's calm closed page", async () => {
    const event = await activatedEvent({ capture_closed_at: new Date().toISOString() });
    expect((await resolveJoinCode(event.join_code!, clientKey(), [])).outcome).toBe("ok");
  });

  it("after capture closes for good, only the phone the guest joined with gets back in", async () => {
    const past = new Date(Date.now() - 60_000).toISOString();
    const event = await activatedEvent({ safety_net_closes_at: past });
    const code = event.join_code!;

    expect((await resolveJoinCode(code, clientKey(), [])).outcome).toBe("not_found");
    expect((await resolveJoinCode(code, clientKey(), ["0123456789abcdef"])).outcome).toBe("not_found");
    expect(await resolveJoinCode(code, clientKey(), ["0123456789abcdef", cookieHash(event.event_token!)])).toEqual({
      outcome: "ok",
      eventToken: event.event_token,
    });
    // The SQL recomputes the same cookie name the app sets.
    expect(cookieHash(event.event_token!)).toBe(
      createHash("sha256").update(event.event_token!).digest("hex").slice(0, 16),
    );
  });

  it("an expired, media-deleted or never-activated event's code works for nobody", async () => {
    const expired = await activatedEvent({ hosted_until: new Date(Date.now() - 1000).toISOString() });
    expect((await resolveJoinCode(expired.join_code!, clientKey(), [])).outcome).toBe("not_found");

    const deleted = await activatedEvent({ media_deleted_at: new Date().toISOString() });
    expect((await resolveJoinCode(deleted.join_code!, clientKey(), [cookieHash(deleted.event_token!)])).outcome).toBe(
      "not_found",
    );

    // A token without activation can't happen through the app; the code still refuses it.
    const draft = await createDraftEvent(hostId, `Draft ${crypto.randomUUID()}`);
    const { data } = await supabase
      .from("events")
      .update({ event_token: generateLinkToken() })
      .eq("id", draft.id)
      .select()
      .single();
    expect((await resolveJoinCode((data as EventRow).join_code!, clientKey(), [])).outcome).toBe("not_found");
  });

  it("wrong, malformed and placeholder codes all get the same answer", async () => {
    for (const typed of ["", "ZZZZZZ", "K7Q-M4", "•••-•••", "'; drop table events; --", "x".repeat(500)]) {
      expect(await resolveJoinCode(typed, clientKey(), [])).toEqual({ outcome: "not_found" });
    }
  });
});

describe("failure limit per network (criterion 109)", () => {
  it("pauses one network after 40 wrong codes, even for the right code, and only that network", async () => {
    const event = await activatedEvent();
    const key = clientKey();
    for (let i = 0; i < 40; i++) {
      expect((await resolveJoinCode("ZZZZZZ", key, [])).outcome).toBe("not_found");
    }
    expect((await resolveJoinCode("ZZZZZZ", key, [])).outcome).toBe("paused");
    expect((await resolveJoinCode(event.join_code!, key, [])).outcome).toBe("paused");
    expect((await resolveJoinCode(event.join_code!, clientKey(), [])).outcome).toBe("ok");
  });

  it("a venue typing the right code on one network is never paused", async () => {
    const event = await activatedEvent();
    const venue = clientKey();
    const results = await Promise.all(
      Array.from({ length: 120 }, () => resolveJoinCode(event.join_code!.toLowerCase(), venue, [])),
    );
    expect(results.every((r) => r.outcome === "ok")).toBe(true);
    const { data } = await supabase.from("join_attempt_failures").select().eq("client_key", venue);
    expect(data).toEqual([]);
  });

  it("concurrent wrong codes are all counted: the counter can't be raced past the limit", async () => {
    const key = clientKey();
    await Promise.all(Array.from({ length: 40 }, () => resolveJoinCode("ZZZZZZ", key, [])));
    const { data } = await supabase.from("join_attempt_failures").select("failures").eq("client_key", key).single();
    expect(data!.failures).toBe(40);
    expect((await resolveJoinCode("ZZZZZZ", key, [])).outcome).toBe("paused");
  });

  it("a pause ends when the window does, and old counters are pruned", async () => {
    const key = clientKey();
    await supabase.from("join_attempt_failures").insert({
      client_key: key,
      window_started_at: new Date(Date.now() - 11 * 60 * 1000).toISOString(),
      failures: 40,
    });
    expect((await resolveJoinCode("ZZZZZZ", key, [])).outcome).toBe("not_found");
    const { data } = await supabase.from("join_attempt_failures").select("failures").eq("client_key", key).single();
    expect(data!.failures).toBe(1);

    const stale = clientKey();
    await supabase.from("join_attempt_failures").insert({
      client_key: stale,
      window_started_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      failures: 3,
    });
    expect(await pruneJoinAttemptFailures()).toBeGreaterThanOrEqual(1);
    const { data: after } = await supabase.from("join_attempt_failures").select().eq("client_key", stale);
    expect(after).toEqual([]);
  });

  it("refuses to run without a network key", async () => {
    await expect(resolveJoinCode("ZZZZZZ", "", [])).rejects.toBeTruthy();
  });
});
