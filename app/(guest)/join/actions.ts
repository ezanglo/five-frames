"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { resolveJoinCode } from "@/lib/dal/join-code";
import { clientIpFrom, guestCookieHashes, joinClientKey } from "@/lib/join-code/client-key";
import { formatJoinCodeInput } from "@/lib/join-code/code";

/**
 * The join page's one action (D32). A plain form post, so it works without client JavaScript.
 * Success goes to the bare capture path, exactly where the QR leads: the capture page then runs
 * every check the link does (capture open, capacity, the guest's own session). Failure goes back
 * to /join with the typed code kept and one of two calm messages, never anything that says
 * whether an event exists.
 */
export async function joinWithCode(formData: FormData): Promise<void> {
  const raw = formData.get("code");
  const typed = typeof raw === "string" ? raw : "";

  const headerList = await headers();
  const cookieStore = await cookies();
  const result = await resolveJoinCode(
    typed,
    joinClientKey(clientIpFrom(headerList)),
    guestCookieHashes(cookieStore.getAll().map((c) => c.name)),
  );

  if (result.outcome === "ok") {
    redirect(`/e/${encodeURIComponent(result.eventToken)}`);
  }
  const kept = formatJoinCodeInput(typed);
  redirect(`/join?${new URLSearchParams({ r: result.outcome === "paused" ? "paused" : "no", ...(kept ? { c: kept } : {}) })}`);
}
