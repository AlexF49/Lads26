-- EH27 (a separate holiday from the Lads golf years): the itinerary — a block per day,
-- each with a list of events. Editable live from /eh27/itinerary.html by anyone with the
-- link — same no-login model as the Lads pages.
--
-- EH27 tables are prefixed eh27_ and are NOT year-scoped: they're outside the Lads
-- per-year setup in migrate_multi_year.sql, and the EH27 pages don't send a year.
--
-- Run once in the Supabase SQL editor.

create table eh27_itinerary_days (
  day date primary key,
  created_at timestamptz default now()
);

create table eh27_itinerary_events (
  id uuid primary key default gen_random_uuid(),
  -- Changing a day's date carries its events with it; removing a day removes its events.
  day date not null references eh27_itinerary_days (day) on update cascade on delete cascade,
  title text not null,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index eh27_itinerary_events_day_idx on eh27_itinerary_events (day, created_at);

alter table eh27_itinerary_days enable row level security;
create policy "public read" on eh27_itinerary_days for select using (true);
create policy "public write insert" on eh27_itinerary_days for insert with check (true);
create policy "public write update" on eh27_itinerary_days for update using (true);
create policy "public write delete" on eh27_itinerary_days for delete using (true);

alter table eh27_itinerary_events enable row level security;
create policy "public read" on eh27_itinerary_events for select using (true);
create policy "public write insert" on eh27_itinerary_events for insert with check (true);
create policy "public write update" on eh27_itinerary_events for update using (true);
create policy "public write delete" on eh27_itinerary_events for delete using (true);

-- Live updates: everyone's itinerary page refreshes when someone else edits it.
alter publication supabase_realtime add table eh27_itinerary_days;
alter publication supabase_realtime add table eh27_itinerary_events;
