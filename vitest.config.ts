import { defineConfig } from "vitest/config";
import path from "node:path";

/**
 * Unit tests only. They read no env file: `.env.local` is production (progress.md), and nothing
 * here may reach a database or bucket. Integration suites run through vitest.integration.config.ts
 * (`pnpm test:integration`) against a local Supabase.
 */
export const sharedResolve = {
  alias: {
    "@": path.resolve(import.meta.dirname, "."),
    // Next.js swaps this to a no-op outside its own bundler; tests run under Vite,
    // which has no equivalent, so alias it away rather than pull it into every test.
    "server-only": path.resolve(import.meta.dirname, "test/server-only-shim.ts"),
  },
};

export default defineConfig({
  resolve: sharedResolve,
  test: {
    environment: "node",
    exclude: ["**/node_modules/**", "**/.next/**", "**/*.integration.test.ts"],
  },
});
