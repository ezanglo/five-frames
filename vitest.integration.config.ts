import { defineConfig } from "vitest/config";
import path from "node:path";
import { sharedResolve } from "./vitest.config";
import { readEnvFile } from "./test/env-file";
import { integrationEnvProblem } from "./test/integration-guard";

const env = readEnvFile(path.resolve(import.meta.dirname, ".env.test.local"));
const problem = integrationEnvProblem(env);
if (problem) throw new Error(`Refusing to run integration tests: ${problem}`);

/**
 * Integration suites against the LOCAL Supabase in Docker (`supabase start`). Settings come only
 * from `.env.test.local` (see .env.test.example), never from `.env.local`, which is production.
 * The global setup refuses to start unless that env is local (test/integration-guard.ts).
 */
export default defineConfig({
  resolve: sharedResolve,
  test: {
    environment: "node",
    include: ["**/*.integration.test.ts"],
    exclude: ["**/node_modules/**", "**/.next/**"],
    env,
    globalSetup: ["./test/integration-global-setup.ts"],
    // A local database is fast, but auth admin calls and derivative processing are not instant;
    // vitest's 5 s default made full runs flaky (progress.md, "Other open items").
    testTimeout: 60_000,
    // The local stack's gateway returns sporadic "invalid response from the upstream server"
    // errors when every suite hits it at once; four files at a time keeps runs deterministic.
    maxWorkers: 4,
    hookTimeout: 120_000,
  },
});
