-- EH27 itinerary: lets events be put in order within a day (dragged up/down, or onto
-- another day) on /eh27/itinerary.html. Existing events keep the order they were added in.
-- Run once in the Supabase SQL editor, after sql/eh27_itinerary.sql.

alter table eh27_itinerary_events add column sort_order integer;

update eh27_itinerary_events as e
set sort_order = o.position
from (
  select id, row_number() over (partition by day order by created_at) - 1 as position
  from eh27_itinerary_events
) as o
where e.id = o.id;

-- New events are given the next number by the page; 0 is only a fallback.
alter table eh27_itinerary_events alter column sort_order set default 0;
alter table eh27_itinerary_events alter column sort_order set not null;
