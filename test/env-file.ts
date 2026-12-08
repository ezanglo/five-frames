import { existsSync, readFileSync } from "node:fs";

/** Minimal KEY=value reader for the test env files (no interpolation, no multi-line values). */
export function readEnvFile(envPath: string): Record<string, string> {
  if (!existsSync(envPath)) return {};
  const env: Record<string, string> = {};
  for (const line of readFileSync(envPath, "utf-8").split("\n")) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) env[match[1].trim()] = match[2].trim().replace(/^"(.*)"$/, "$1");
  }
  return env;
}
