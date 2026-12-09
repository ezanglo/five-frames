-- Sign designs for Birthday, Christmas and Corporate (decision D34; Phase 6).
--
-- `events.sign_design` gains the nine new closed keys, three per occasion: Birthday
-- (patisserie, balloon, milestone), Christmas (parol, evergreen, nochebuena) and Corporate
-- (gala, conference, report). The list matches `SIGN_DESIGN_KEYS` in
-- `lib/media/signage-occasions.ts`. Nothing else changes: the app still resolves the stored key
-- per occasion and plan where the bytes are served, and `support_update_event` already allows
-- the column.

alter table public.events drop constraint events_sign_design_check;

alter table public.events
  add constraint events_sign_design_check check (sign_design is null or sign_design in (
    'invitation', 'botanical', 'editorial',
    'patisserie', 'balloon', 'milestone',
    'parol', 'evergreen', 'nochebuena',
    'gala', 'conference', 'report'
  ));
