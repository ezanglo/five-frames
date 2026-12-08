import { PRODUCTION_PROJECT_REF } from "./integration-guard";

/**
 * Second line of defence: the config already refused a non-local `.env.test.local`. This refuses
 * a shell that itself exported production settings, which would reach any key the file leaves out.
 */
export default function setup() {
  for (const [key, value] of Object.entries(process.env)) {
    if (value?.includes(PRODUCTION_PROJECT_REF)) {
      throw new Error(`Refusing to run integration tests: shell variable ${key} refers to production`);
    }
  }
}
