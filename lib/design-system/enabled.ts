/**
 * Whether the design system page (`/design-system`, design-direction.md → "Design system page")
 * is served. It is a reviewing tool, never a product surface: on in local dev and on Vercel
 * preview deployments, off in production and in any other build (a local `next start` included).
 */
export function designSystemEnabled(
  env: { NODE_ENV?: string; VERCEL_ENV?: string } = process.env,
): boolean {
  if (env.VERCEL_ENV === "production") return false;
  if (env.VERCEL_ENV === "preview") return true;
  return env.NODE_ENV === "development";
}
