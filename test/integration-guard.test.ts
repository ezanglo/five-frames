import { describe, expect, it } from "vitest";
import { integrationEnvProblem, PRODUCTION_PROJECT_REF } from "./integration-guard";

const local = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_SECRET_KEY: "sb_secret_local",
  R2_ENDPOINT: "http://127.0.0.1:54321/storage/v1/s3",
  R2_ACCOUNT_ID: "local",
};

function jwtFor(ref: string): string {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${part({ alg: "HS256" })}.${part({ ref, role: "service_role" })}.sig`;
}

describe("integration-test production guard", () => {
  it("accepts the local Supabase", () => {
    expect(integrationEnvProblem(local)).toBeNull();
  });

  it("refuses the production project URL", () => {
    expect(
      integrationEnvProblem({ ...local, NEXT_PUBLIC_SUPABASE_URL: `https://${PRODUCTION_PROJECT_REF}.supabase.co` }),
    ).toMatch(/production/);
  });

  it("refuses a production service key even with a local URL", () => {
    expect(integrationEnvProblem({ ...local, SUPABASE_SECRET_KEY: jwtFor(PRODUCTION_PROJECT_REF) })).toMatch(
      /production/,
    );
  });

  it("refuses any remote Supabase host", () => {
    expect(integrationEnvProblem({ ...local, NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co" })).toMatch(
      /local Supabase/,
    );
  });

  it("refuses a missing URL", () => {
    expect(integrationEnvProblem({})).toMatch(/not set/);
  });

  it("refuses a real Cloudflare bucket", () => {
    expect(integrationEnvProblem({ ...local, R2_ENDPOINT: undefined })).toMatch(/real Cloudflare/);
    expect(integrationEnvProblem({ ...local, R2_ENDPOINT: "https://x.r2.cloudflarestorage.com" })).toMatch(
      /local storage/,
    );
  });
});
