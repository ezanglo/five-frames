import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServiceClient } from "@/lib/supabase/service-client";
import {
  changeEventSettings,
  createDraftEvent,
  getEventForHost,
  InvalidSignDesignError,
  SignDesignNotOnPlanError,
  updateEventConfig,
} from "@/lib/dal/events";
import { getSignageDownload, getSignagePreview } from "@/lib/dal/signage";
import { grantOperator } from "@/lib/dal/operators";
import { generateLinkToken } from "@/lib/auth/link-tokens";
import type { EventRow } from "@/lib/db/types";
import { SIGN_DESIGN_KEYS } from "@/lib/media/signage-occasions";

/**
 * The host-picked sign design (D34) against the local Postgres (architecture §11): the column and
 * its check, save → reload on the owner and support paths (support's change is logged), and the
 * Free gate both where it is saved and where signage bytes are made.
 */

const supabase = createServiceClient();
const suffix = crypto.randomUUID();
const ORIGIN = "https://www.fiveframes.app";
let hostId: string;
let operatorId: string;

async function createUser(label: string): Promise<string> {
  const { data, error } = await supabase.auth.admin.createUser({
    email: `sign-${label}-${suffix}@example.test`,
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
  const event = await createDraftEvent(hostId, `Signs ${crypto.randomUUID()}`);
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

describe("sign_design column", () => {
  it("a new event has none (the occasion's default); the database refuses an unknown key", async () => {
    const event = await createDraftEvent(hostId, "Plain");
    expect(event.sign_design).toBeNull();
    const bad = await supabase.from("events").update({ sign_design: "gothic" }).eq("id", event.id);
    expect(bad.error?.code).toBe("23514");
  });

  it("accepts every key the app offers (the constraint and SIGN_DESIGN_KEYS agree)", async () => {
    const event = await createDraftEvent(hostId, "Every key");
    for (const key of SIGN_DESIGN_KEYS) {
      const { error } = await supabase.from("events").update({ sign_design: key }).eq("id", event.id);
      expect(error, key).toBeNull();
    }
  });
});

describe("saving a sign design", () => {
  it("the owner saves it, it survives a reload, null clears it, an unknown key is refused", async () => {
    const event = await patch((await createDraftEvent(hostId, "Wedding")).id, { plan: "intimate", occasion: "wedding" });
    await updateEventConfig(hostId, event.id, { signDesign: "botanical" });
    expect((await getEventForHost(hostId, event.id))!.sign_design).toBe("botanical");
    await updateEventConfig(hostId, event.id, { signDesign: null });
    expect((await getEventForHost(hostId, event.id))!.sign_design).toBeNull();
    await expect(updateEventConfig(hostId, event.id, { signDesign: "gothic" })).rejects.toBeInstanceOf(InvalidSignDesignError);
  });

  it("support access saves through support_update_event and the change is logged (D27)", async () => {
    const event = await patch((await createDraftEvent(hostId, "Support sign")).id, { plan: "intimate", occasion: "wedding" });
    const saved = await changeEventSettings(operatorId, event.id, { signDesign: "editorial" });
    expect(saved!.sign_design).toBe("editorial");
    expect((await getEventForHost(hostId, event.id))!.sign_design).toBe("editorial");
    const { data } = await supabase.from("support_actions").select().eq("event_id", event.id);
    expect(data).toHaveLength(1);
    expect(data![0].action).toBe("settings_changed");
    expect(data![0].new_value).toEqual({ sign_design: "editorial" });
    expect(data![0].old_value).toEqual({ sign_design: null });
  });

  it("a Free event can't save one, on either path", async () => {
    const event = await patch((await createDraftEvent(hostId, "Free sign")).id, { plan: "free", occasion: "wedding" });
    await expect(updateEventConfig(hostId, event.id, { signDesign: "botanical" })).rejects.toBeInstanceOf(SignDesignNotOnPlanError);
    await expect(changeEventSettings(operatorId, event.id, { signDesign: "botanical" })).rejects.toBeInstanceOf(SignDesignNotOnPlanError);
    expect((await getEventForHost(hostId, event.id))!.sign_design).toBeNull();
  });
});

describe("signage is drawn in the picked design, gated where it is made", () => {
  it("a paid Wedding's download changes with its saved design", async () => {
    const event = await activated({ plan: "intimate", occasion: "wedding" });
    const plain = (await getSignageDownload(hostId, event.id, "poster", ORIGIN))!.svg;
    await updateEventConfig(hostId, event.id, { signDesign: "botanical" });
    const botanical = (await getSignageDownload(hostId, event.id, "poster", ORIGIN))!.svg;
    expect(botanical).not.toBe(plain);
    // The preview override draws the unsaved design; "" previews the default.
    expect(await getSignagePreview(hostId, event.id, "poster", ORIGIN, { signDesign: "" })).not.toBe(
      await getSignagePreview(hostId, event.id, "poster", ORIGIN, { signDesign: "editorial" }),
    );
  });

  it("a Free event never gets bytes in a picked design, stored or previewed", async () => {
    // A design stored before Free was chosen (or written around the DAL).
    const free = await activated({ plan: "free", occasion: "wedding", sign_design: "editorial" });
    const stored = (await getSignageDownload(hostId, free.id, "digital", ORIGIN))!.svg;
    await patch(free.id, { sign_design: null });
    const fallback = (await getSignageDownload(hostId, free.id, "digital", ORIGIN))!.svg;
    expect(stored).toBe(fallback);
    const preview = await getSignagePreview(hostId, free.id, "digital", ORIGIN, { signDesign: "editorial" });
    expect(preview).toBe(await getSignagePreview(hostId, free.id, "digital", ORIGIN, {}));
  });
});
