import { afterEach, describe, expect, it, vi } from "vitest";
import { clientIpFrom, guestCookieHashes, joinClientKey } from "./client-key";

describe("join limiter network key", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is a keyed hash of the IP, never the IP itself", () => {
    vi.stubEnv("GUEST_SESSION_SECRET", "test-secret");
    const key = joinClientKey("203.0.113.7");
    expect(key).not.toContain("203.0.113.7");
    expect(key).toBe(joinClientKey("203.0.113.7"));
    expect(key).not.toBe(joinClientKey("203.0.113.8"));
    vi.stubEnv("GUEST_SESSION_SECRET", "other-secret");
    expect(joinClientKey("203.0.113.7")).not.toBe(key);
  });

  it("takes the platform's client IP, and lumps unknown clients together", () => {
    expect(clientIpFrom(new Headers({ "x-real-ip": "198.51.100.2", "x-forwarded-for": "10.0.0.1" }))).toBe("198.51.100.2");
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "198.51.100.3, 10.0.0.1" }))).toBe("198.51.100.3");
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });

  it("passes on only well-formed guest cookie hashes", () => {
    expect(guestCookieHashes(["ff_gs_0123456789abcdef", "ff_gs_short", "sb-auth", "ff_gs_0123456789ABCDEF"])).toEqual([
      "0123456789abcdef",
    ]);
  });
});
