import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServiceClient } from "@/lib/supabase/service-client";
import {
  changeEventSettings,
  createDraftEvent,
  getEventForHost,
  InvalidLookError,
  LookNotOnPlanError,
  updateEventConfig,
} from "@/lib/dal/events";
import { getSignageDownload, getSignagePreview } from "@/lib/dal/signage";
import { grantOperator } from "@/lib/dal/operators";
import { generateLinkToken } from "@/lib/auth/link-tokens";
import type { EventRow } from "@/lib/db/types";

/**
 * Occasions and looks (decision D31; product.md §10.1, criteria 99–104) against the local
 * Postgres (architecture §11): the columns and their checks, saving through the owner and support
 * paths (support's change is logged), and the Free gate both where a look is saved and where
 * signage bytes are made.
 */

const supabase = createServiceClient();
const suffix = crypto.randomUUID();
const ORIGIN = "https://www.fiveframes.app";
let hostId: string;
let operatorId: string;

async function createUser(label: string): Promise<string> {
  const { data, error } = await supabase.auth.admin.createUser({
    email: `looks-${label}-${suffix}@example.test`,
    password: crypto.randomUUID(),
    email_confirm: true,
  });
  if (error) throw error;
  return data.user.id;
}

async function patch(eventId: string, values: Partial<EventRow>): Promise<EventRow> {
  const { data, error } = await supabase.from("events").update(values).eq("id", eventId).select().single();
  if (error) throw error;
  return data as EventRow;
}

async function activated(values: Partial<EventRow> = {}): Promise<EventRow> {
  const event = await createDraftEvent(hostId, `Looks ${crypto.randomUUID()}`);
  const now = Date.now();
  return patch(event.id, {
    activated_at: new Date(now).toISOString(),
    event_token: generateLinkToken(),
    gallery_token: generateLinkToken(),
    hosted_until: new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString(),
    ...values,
  });
}

beforeAll(async () => {
  hostId = await createUser("host");
  operatorId = await createUser("operator");
  await grantOperator(operatorId);
});

afterAll(async () => {
  await supabase.from("events").delete().eq("host_id", hostId);
  await supabase.from("operators").delete().eq("user_id", operatorId);
  await supabase.auth.admin.deleteUser(hostId);
  await supabase.auth.admin.deleteUser(operatorId);
});

describe("occasion and look columns", () => {
  it("a new event is Other with no look: it renders as FiveFrames Original (criteria 99, 101)", async () => {
    const event = await createDraftEvent(hostId, "Plain");
    expect(event.occasion).toBe("other");
    expect(event.look).toBeNull();
  });

  it("the database refuses an unknown occasion and a malformed look key", async () => {
    const event = await createDraftEvent(hostId, "Checks");
    const bad = await supabase.from("events").update({ occasion: "prom" }).eq("id", event.id);
    expect(bad.error?.code).toBe("23514");
    const malformed = await supabase.from("events").update({ look: "Classic; drop" }).eq("id", event.id);
    expect(malformed.error?.code).toBe("23514");
  });
});

describe("saving occasion and look", () => {
  it("the owner saves both; null follows the occasion; an unknown look is refused", async () => {
    const event = await createDraftEvent(hostId, "Wedding");
    const saved = await updateEventConfig(hostId, event.id, { occasion: "wedding", look: "romance" });
    expect([saved!.occasion, saved!.look]).toEqual(["wedding", "romance"]);
    // Changing the occasion keeps a picked look (criterion 100).
    const moved = await updateEventConfig(hostId, event.id, { occasion: "debut" });
    expect([moved!.occasion, moved!.look]).toEqual(["debut", "romance"]);
    const followed = await updateEventConfig(hostId, event.id, { look: null });
    expect(followed!.look).toBeNull();
    await expect(updateEventConfig(hostId, event.id, { look: "neon" })).rejects.toBeInstanceOf(InvalidLookError);
  });

  it("support access saves through support_update_event and the change is logged (D27)", async () => {
    const event = await createDraftEvent(hostId, "Support look");
    const saved = await changeEventSettings(operatorId, event.id, { occasion: "corporate", look: "boardroom" });
    expect([saved!.occasion, saved!.look]).toEqual(["corporate", "boardroom"]);
    const { data } = await supabase.from("support_actions").select().eq("event_id", event.id);
    expect(data).toHaveLength(1);
    expect(data![0].action).toBe("settings_changed");
    expect(data![0].new_value).toEqual({ occasion: "corporate", look: "boardroom" });
    expect(data![0].old_value).toEqual({ occasion: "other", look: null });
  });

  it("a Free event can save only an occasion's default look, on either path (criterion 104)", async () => {
    const event = await patch((await createDraftEvent(hostId, "Free look")).id, { plan: "free" });
    await expect(updateEventConfig(hostId, event.id, { look: "romance" })).rejects.toBeInstanceOf(LookNotOnPlanError);
    await expect(changeEventSettings(operatorId, event.id, { look: "romance" })).rejects.toBeInstanceOf(LookNotOnPlanError);
    expect((await getEventForHost(hostId, event.id))!.look).toBeNull();
    // Another occasion's default is a Free look (product.md §15.3.1).
    const saved = await updateEventConfig(hostId, event.id, { occasion: "wedding", look: "confetti" });
    expect(saved!.look).toBe("confetti");
  });
});

// Christening: its sign design has no drawn ornament of its own, so the look's edge ornament is
// the visible marker of the look. (Wedding's, Birthday's, Christmas's and Corporate's designs
// replace the look's ornament with their own, D34.)
describe("signage is drawn in the event's look, gated where it is made", () => {
  it("a paid event's signage uses its look; a look-less event draws no ornament", async () => {
    const paid = await activated({ plan: "intimate", occasion: "christening", look: null });
    const soft = await getSignageDownload(hostId, paid.id, "poster", ORIGIN);
    expect(soft!.svg).toContain("ff-orn-scallop-border");
    const plain = await activated({ plan: "intimate" });
    expect((await getSignageDownload(hostId, plain.id, "poster", ORIGIN))!.svg).not.toContain("ff-orn-");
  });

  it("a Free event never gets bytes in a non-default look, stored or previewed (criterion 104)", async () => {
    // A look stored before Free was chosen (or written around the DAL).
    const free = await activated({ plan: "free", occasion: "christening", look: "romance" });
    const download = await getSignageDownload(hostId, free.id, "digital", ORIGIN);
    expect(download!.svg).toContain("ff-orn-scallop-border"); // Christening's default, Soft
    expect(download!.svg).not.toContain("ff-orn-keyline"); // never Romance
    const draft = await patch((await createDraftEvent(hostId, "Free preview")).id, { plan: "free", occasion: "christening" });
    const preview = await getSignagePreview(hostId, draft.id, "digital", ORIGIN, { look: "romance" });
    expect(preview).toContain("ff-orn-scallop-border");
    expect(preview).not.toContain("ff-orn-keyline");
  });
});
