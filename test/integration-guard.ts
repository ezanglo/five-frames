/**
 * The integration suites write and delete real rows and objects, so they may only ever reach a
 * local, disposable database. Production is Supabase project `lrheuifbgbplekxnljfv`, and the only
 * local file that knows its credentials is `.env.local`, which these suites never read.
 *
 * This check refuses to start unless the Supabase URL is a loopback address and no setting mentions
 * the production project. It is a pure function so its own test can prove it refuses production.
 */
export const PRODUCTION_PROJECT_REF = "lrheuifbgbplekxnljfv";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]", "::1"]);

export function integrationEnvProblem(env: Record<string, string | undefined>): string | null {
  for (const [key, value] of Object.entries(env)) {
    if (value?.includes(PRODUCTION_PROJECT_REF)) {
      return `${key} refers to the production project ${PRODUCTION_PROJECT_REF}`;
    }
    // Supabase service keys of the legacy JWT form carry the project ref inside the payload.
    if (value && /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(value)) {
      try {
        const payload = Buffer.from(value.split(".")[1], "base64url").toString("utf-8");
        if (payload.includes(PRODUCTION_PROJECT_REF)) {
          return `${key} is a key for the production project ${PRODUCTION_PROJECT_REF}`;
        }
      } catch {
        // Not a decodable JWT; the plain-text check above already ran.
      }
    }
  }

  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return "NEXT_PUBLIC_SUPABASE_URL is not set (copy .env.test.example to .env.test.local)";
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return `NEXT_PUBLIC_SUPABASE_URL is not a URL: ${url}`;
  }
  if (!LOOPBACK_HOSTS.has(host)) {
    return `NEXT_PUBLIC_SUPABASE_URL must point at a local Supabase (127.0.0.1), not ${host}`;
  }

  const r2Endpoint = env.R2_ENDPOINT;
  if (r2Endpoint) {
    const storageHost = new URL(r2Endpoint).hostname;
    if (!LOOPBACK_HOSTS.has(storageHost)) {
      return `R2_ENDPOINT must point at local storage, not ${storageHost}`;
    }
  } else if (env.R2_ACCOUNT_ID) {
    return "R2_ACCOUNT_ID is set without a local R2_ENDPOINT: that is a real Cloudflare bucket";
  }
  return null;
}
