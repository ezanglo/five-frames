-- Join code (decision D32, product.md §8.1 "Join code", criteria 105–109).
--
-- Additive and safe under the code currently deployed: older code never reads `join_code`, never
-- calls these functions, and the trigger only fills a column nothing else writes.
--
--   * `events.join_code` — six characters from an alphabet without look-alikes (no 0/O, 1/I/L),
--     stored ungrouped (`K7QM4X`) and shown grouped (`K7Q-M4X`). It is owned by a trigger and
--     follows `event_token`: a new token mints a new code, a cleared token clears it, and any
--     other write to the column is undone. Activation, rotation, revocation, refunds and support
--     access all write `event_token` through different paths; tying the code to the column means
--     none of them can leave a stale code.
--   * `join_attempt_failures` — wrong codes per network, keyed by an HMAC of the client IP that
--     the app computes (no raw IPs stored). Only failures count, so a venue sharing one IP and
--     typing the right code is never paused.
--   * `resolve_join_code()` — the limiter check, the lookup and the failure count in one call.
--   * `prune_join_attempt_failures()` — called by the lifecycle cron.

-- 8 digits (2–9) and 23 letters (A–Z without I, L, O): 31 symbols, ~887 million codes.
create function public.join_code_alphabet()
returns text
language sql
immutable
set search_path = ''
as $$ select '23456789ABCDEFGHJKMNPQRSTUVWXYZ' $$;

-- A fresh code nobody holds. Each symbol comes from one CSPRNG byte (gen_random_uuid uses the
-- server's strong random source; byte 0 of a v4 UUID is fully random), with rejection sampling
-- so every symbol is equally likely. The existence check avoids collisions with committed rows;
-- the unique index catches the vanishingly rare concurrent one, and that statement fails and can
-- be retried rather than two events sharing a code.
create function public.generate_join_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := public.join_code_alphabet();
  v_code text;
  v_byte int;
begin
  loop
    v_code := '';
    for i in 1..6 loop
      loop
        v_byte := get_byte(uuid_send(gen_random_uuid()), 0);
        exit when v_byte < 248; -- 248 = 31 × 8, the largest multiple of 31 below 256
      end loop;
      v_code := v_code || substr(v_alphabet, (v_byte % 31) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.events e where e.join_code = v_code);
  end loop;
  return v_code;
end;
$$;

alter table public.events
  add column join_code text
    constraint events_join_code_format check (join_code ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$');

create unique index events_join_code_key on public.events (join_code);

create function public.events_sync_join_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.join_code := case when new.event_token is null then null else public.generate_join_code() end;
  elsif new.event_token is distinct from old.event_token then
    new.join_code := case when new.event_token is null then null else public.generate_join_code() end;
  else
    -- Nothing but a token change may set or clear the code.
    new.join_code := old.join_code;
  end if;
  return new;
end;
$$;

create trigger events_sync_join_code
  before insert or update on public.events
  for each row execute function public.events_sync_join_code();

-- Backfill: every event that has a capture link gets its code. The trigger only reacts to a token
-- change, so this disables it for the one statement.
alter table public.events disable trigger events_sync_join_code;
update public.events
set join_code = public.generate_join_code()
where event_token is not null and join_code is null;
alter table public.events enable trigger events_sync_join_code;

create table public.join_attempt_failures (
  client_key text primary key,
  window_started_at timestamptz not null,
  failures integer not null check (failures >= 0)
);

alter table public.join_attempt_failures enable row level security;
revoke all on public.join_attempt_failures from anon, authenticated;

-- Limits live here, next to the counter, so the app can't drift from them: at most 40 wrong
-- codes per network per 10 minutes. A whole venue of guests typing the right code costs nothing,
-- and even a crowd of typos rarely reaches 40 in ten minutes; a guesser gets ~5,800 tries a day
-- per network against ~887 million codes, and a code admits new guests only until capture closes
-- for good.
create function public.resolve_join_code(
  p_code text,
  p_client_key text,
  p_session_cookie_hashes text[]
)
returns table (outcome text, event_token text)
language plpgsql
set search_path = ''
as $$
declare
  v_window constant interval := interval '10 minutes';
  v_limit constant integer := 40;
  v_code text;
  v_event public.events;
  v_failures integer;
  v_final_closed boolean;
begin
  if p_client_key is null or length(p_client_key) = 0 then
    raise exception 'client_key_required' using errcode = 'P0008';
  end if;

  select f.failures into v_failures
  from public.join_attempt_failures f
  where f.client_key = p_client_key
    and f.window_started_at > now() - v_window;
  if coalesce(v_failures, 0) >= v_limit then
    return query select 'paused'::text, null::text;
    return;
  end if;

  -- Case, spaces and dashes don't matter (product.md §8.1).
  v_code := upper(regexp_replace(coalesce(p_code, ''), '[\s\-–—]', '', 'g'));

  if v_code ~ '^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$' then
    select * into v_event
    from public.events e
    where e.join_code = v_code
      and e.event_token is not null
      and e.activated_at is not null
      and e.media_deleted_at is null;
  end if;

  if v_event.id is not null then
    -- Closed for good: the automatic close has passed, or hosted access has ended. A host's own
    -- close is not final, and the code still leads to the same calm "closed" page as the link.
    v_final_closed :=
      (v_event.safety_net_closes_at is not null and v_event.safety_net_closes_at <= now())
      or (v_event.hosted_until is not null and v_event.hosted_until <= now());

    -- After that, only a browser already holding this event's guest cookie may use the code. The
    -- cookie's name is `ff_gs_` + the first 16 hex characters of sha256(event_token)
    -- (lib/auth/guest-session-token.ts); only someone who already had the link can produce it.
    if not v_final_closed
       or substr(encode(sha256(convert_to(v_event.event_token, 'UTF8')), 'hex'), 1, 16)
          = any (coalesce(p_session_cookie_hashes, array[]::text[])) then
      return query select 'ok'::text, v_event.event_token;
      return;
    end if;
  end if;

  insert into public.join_attempt_failures as f (client_key, window_started_at, failures)
  values (p_client_key, now(), 1)
  on conflict (client_key) do update
    set failures = case when f.window_started_at > now() - v_window then f.failures + 1 else 1 end,
        window_started_at = case when f.window_started_at > now() - v_window then f.window_started_at else now() end;

  return query select 'not_found'::text, null::text;
end;
$$;

create function public.prune_join_attempt_failures()
returns integer
language sql
set search_path = ''
as $$
  with deleted as (
    delete from public.join_attempt_failures f
    where f.window_started_at < now() - interval '1 day'
    returning 1
  )
  select count(*)::integer from deleted;
$$;

revoke execute on function public.resolve_join_code(text, text, text[]) from public, anon, authenticated;
revoke execute on function public.prune_join_attempt_failures() from public, anon, authenticated;
revoke execute on function public.generate_join_code() from public, anon, authenticated;
grant execute on function public.resolve_join_code(text, text, text[]) to service_role;
grant execute on function public.prune_join_attempt_failures() to service_role;
grant execute on function public.generate_join_code() to service_role;
revoke execute on function public.events_sync_join_code() from public, anon, authenticated;
