-- Christmas becomes an occasion (decision D34 c; product.md §10.1, criterion 99).
--
-- Only the closed set in `events_occasion_check` changes. An occasion still never changes the
-- capture flow, plan, price or frame count: it orders the looks and picks the keepsake and sign
-- designs (D31, D33). Existing rows are untouched.

alter table public.events
  drop constraint events_occasion_check,
  add constraint events_occasion_check check (occasion in (
    'wedding', 'debut', 'birthday', 'christening', 'party', 'corporate', 'reunion', 'christmas', 'other'
  ));
