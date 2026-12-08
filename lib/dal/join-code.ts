import "server-only";

import { createServiceClient } from "@/lib/supabase/service-client";

/**
 * The join code's one lookup (decision D32, product.md §8.1). `resolve_join_code()` checks the
 * network's failure limit, resolves the code, applies the "closed for good" rule and counts a
 * failure in one database call, so the limit can't be skipped by calling the lookup alone.
 *
 * A code is only a shortcut to the capture link: success returns the event token and nothing
 * else, and the caller sends the guest to the ordinary capture page, which runs every check the
 * link does. A wrong, old, expired and closed-for-good code are one outcome, `not_found`, so
 * nothing downstream can tell them apart (criterion 109).
 */
export type JoinCodeResolution =
  | { outcome: "ok"; eventToken: string }
  | { outcome: "not_found" }
  | { outcome: "paused" };

export async function resolveJoinCode(
  typed: string,
  clientKey: string,
  /** The hash part of every `ff_gs_<hash>` guest cookie this browser sent. */
  sessionCookieHashes: string[],
): Promise<JoinCodeResolution> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("resolve_join_code", {
    p_code: typed.slice(0, 64),
    p_client_key: clientKey,
    p_session_cookie_hashes: sessionCookieHashes.slice(0, 50),
  });
  if (error) throw error;
  const row = (data as { outcome: string; event_token: string | null }[] | null)?.[0];
  if (row?.outcome === "ok" && row.event_token) return { outcome: "ok", eventToken: row.event_token };
  if (row?.outcome === "paused") return { outcome: "paused" };
  return { outcome: "not_found" };
}

/** Old failure counters, removed by the lifecycle cron. Returns how many were removed. */
export async function pruneJoinAttemptFailures(): Promise<number> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("prune_join_attempt_failures");
  if (error) throw error;
  return (data as number | null) ?? 0;
}
