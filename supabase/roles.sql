-- LOCAL ONLY. The Supabase CLI runs this before the migrations on `supabase start` and
-- `supabase db reset` (local). It never runs against a hosted project.
--
-- The production project was created under Supabase's earlier defaults, where every table,
-- sequence and function a migration creates in `public` is granted to the API roles, and the
-- migrations then revoke what each object must not allow (append-only logs, functions refused to
-- anon/authenticated). Newer local stacks grant nothing, so the same migrations produce a
-- database where even the service role can't read `events`. Restoring the old defaults here makes
-- the local database match production's privileges instead of changing production's.
alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to anon, authenticated, service_role;
