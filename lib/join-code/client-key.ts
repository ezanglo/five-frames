import "server-only";

import { createHmac } from "node:crypto";
import { GUEST_SESSION_COOKIE_PREFIX } from "@/lib/auth/guest-session-token";

/**
 * The join page's failure limit is per network (D32). The database stores only this keyed hash of
 * the client IP, never the IP itself. The key reuses the guest-session secret with its own label,
 * so no new secret is needed and the hash can't be recomputed from a database dump alone.
 */
export function joinClientKey(ip: string): string {
  const secret = process.env.GUEST_SESSION_SECRET;
  if (!secret) throw new Error("GUEST_SESSION_SECRET is not set");
  return createHmac("sha256", secret).update(`join-limit:${ip}`).digest("base64url");
}

/**
 * The client's IP as the platform reports it. On Vercel, `x-real-ip` and the first
 * `x-forwarded-for` entry are set by the edge, not the client. Anything else shares one bucket,
 * which only makes the limit stricter.
 */
export function clientIpFrom(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

/** The hash part of each guest-session cookie name (`ff_gs_<hash>`), for the closed-for-good rule. */
export function guestCookieHashes(cookieNames: string[]): string[] {
  return cookieNames
    .filter((name) => name.startsWith(GUEST_SESSION_COOKIE_PREFIX))
    .map((name) => name.slice(GUEST_SESSION_COOKIE_PREFIX.length))
    .filter((hash) => /^[0-9a-f]{16}$/.test(hash));
}
