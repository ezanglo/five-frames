-- The host-picked sign design (decision D34 b; product.md §11.3, §15.3.1, criteria 117–119).
--
-- * `events.sign_design`: the sign design the host picked for an occasion that has more than one
--   (Wedding: invitation, botanical, editorial), or null = the occasion's default. A closed key
--   set; the app resolves it per occasion and plan where the bytes are served (a Free event is
--   always drawn in the default, and a value that doesn't belong to the event's occasion reads as
--   that occasion's default). It changes only the sign's form, never the QR plate.
--
-- Support access (D27): the column joins `support_update_event`'s `settings_changed` allowlist,
-- so an operator's change is logged like any other setting. The function is otherwise unchanged.

alter table public.events
  add column sign_design text
    constraint events_sign_design_check check (sign_design is null or sign_design in (
      'invitation', 'botanical', 'editorial'
    ));

create or replace function public.support_update_event(
  p_operator_id uuid,
  p_event_id uuid,
  p_action text,
  p_patch jsonb
)
returns setof public.events
language plpgsql
set search_path = ''
as $$
declare
  v_allowed text[];
  v_event public.events;
  v_next public.events;
  v_old jsonb;
  v_new jsonb;
  v_old_values jsonb := '{}'::jsonb;
  v_new_values jsonb := '{}'::jsonb;
  v_key text;
begin
  v_allowed := case p_action
    when 'settings_changed' then array[
      'name', 'event_date', 'timezone', 'host_message', 'reveal_mode', 'reveal_at', 'visibility',
      'gallery_layout', 'gallery_time_sections', 'sharing_enabled', 'hashtag', 'accent_color',
      'occasion', 'look', 'sign_design']
    when 'gallery_revealed' then array['reveal_mode', 'reveal_at']
    when 'capture_opened' then array['capture_opened_at', 'capture_closed_at', 'safety_net_closes_at']
    when 'capture_closed' then array['capture_closed_at']
    when 'capture_link_rotated' then array['event_token']
    when 'capture_link_turned_off' then array['event_token']
    when 'gallery_link_rotated' then array['gallery_token']
    when 'gallery_link_turned_off' then array['gallery_token']
    when 'theme_image_changed' then array['theme_image_path']
    when 'theme_image_removed' then array['theme_image_path']
  end;
  if v_allowed is null then
    raise exception 'unknown_action' using errcode = 'P0007';
  end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_patch) k where k <> all (v_allowed)) then
    raise exception 'column_not_allowed' using errcode = 'P0007';
  end if;

  v_event := public.support_lock_event(p_operator_id, p_event_id);
  if v_event.id is null then
    return;
  end if;

  v_next := jsonb_populate_record(v_event, p_patch);

  -- Every column any action may set; the rest of the row is written back unchanged.
  update public.events
  set name = v_next.name,
      event_date = v_next.event_date,
      timezone = v_next.timezone,
      host_message = v_next.host_message,
      reveal_mode = v_next.reveal_mode,
      reveal_at = v_next.reveal_at,
      visibility = v_next.visibility,
      gallery_layout = v_next.gallery_layout,
      gallery_time_sections = v_next.gallery_time_sections,
      sharing_enabled = v_next.sharing_enabled,
      hashtag = v_next.hashtag,
      accent_color = v_next.accent_color,
      occasion = v_next.occasion,
      look = v_next.look,
      sign_design = v_next.sign_design,
      capture_opened_at = v_next.capture_opened_at,
      capture_closed_at = v_next.capture_closed_at,
      safety_net_closes_at = v_next.safety_net_closes_at,
      event_token = v_next.event_token,
      gallery_token = v_next.gallery_token,
      theme_image_path = v_next.theme_image_path
  where id = p_event_id
  returning * into v_next;

  -- The entry records only what actually changed. Link tokens are credentials, so the log
  -- records whether a link existed, never the token itself.
  v_old := to_jsonb(v_event);
  v_new := to_jsonb(v_next);
  for v_key in select jsonb_object_keys(p_patch) loop
    if v_old -> v_key is distinct from v_new -> v_key then
      if v_key in ('event_token', 'gallery_token') then
        v_old_values := v_old_values || jsonb_build_object(v_key, v_old ->> v_key is not null);
        v_new_values := v_new_values || jsonb_build_object(v_key, v_new ->> v_key is not null);
      else
        v_old_values := v_old_values || jsonb_build_object(v_key, v_old -> v_key);
        v_new_values := v_new_values || jsonb_build_object(v_key, v_new -> v_key);
      end if;
    end if;
  end loop;

  -- A rotation changes the token but not whether one exists; it is still a change.
  if v_old_values <> '{}'::jsonb or p_action in ('capture_link_rotated', 'gallery_link_rotated') then
    insert into public.support_actions (event_id, operator_id, action, old_value, new_value)
    values (p_event_id, p_operator_id, p_action, v_old_values, v_new_values);
  end if;

  return next v_next;
end;
$$;
