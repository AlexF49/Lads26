-- Multi-year support: tags every row with the Lads year it belongs to, so 2026, 2027,
-- 2028… share one database without seeing each other's data.
--
-- How it works
--   * Every table gets a `year` column. Existing rows become 2026.
--   * The site sends its year with every request (an `x-lads-year` header, set in
--     js/supabaseClient.js from the /<year>/ URL). public.request_year() reads it.
--   * New rows get that year automatically (column default), and the row-level security
--     policies only let a page read/write rows of its own year — so page code doesn't
--     need a year filter on every query.
--   * Writes without a year are refused (year is NOT NULL and defaults to the header).
--   * Reads without a year (only Supabase Realtime, which can't pass the header) see all
--     years; pages just use those events as a "something changed, reload" signal and
--     reload through the year-filtered API.
--   * photos stays readable across years — the gallery has its own year selector.
--   * Uniqueness that assumed a single event now includes the year: one course per day
--     per year, match numbers per day per year, one copy of each bonus type per year,
--     settings keys per year, and team ids per year (so 2027 can reuse 'europe' with
--     different colours or names).
--
-- Run once, whole file, in the Supabase SQL editor. It runs as one transaction: if any
-- statement fails, nothing is changed. Before changing anything it copies every table
-- into the backup_pre_multi_year schema (see the bottom of this file for how to restore).
--
-- Deploy js/supabaseClient.js (which sends the header) BEFORE running this, otherwise the
-- live site can still read but can't save anything until it's deployed.

begin;

-- ----------------------------------------------------------------------------
-- 0. Backup copy of every table
-- ----------------------------------------------------------------------------
create schema backup_pre_multi_year;

do $$
declare t text;
begin
  foreach t in array array[
    'teams', 'players', 'courses', 'holes', 'matches', 'match_players', 'scores', 'hammers',
    'drives', 'gruesomes', 'prediction_snapshots', 'hazards', 'competition_types',
    'competition_results', 'settings', 'corrections', 'expenses', 'photos'
  ] loop
    execute format('create table backup_pre_multi_year.%I as table public.%I', t, t);
  end loop;
end $$;

-- ----------------------------------------------------------------------------
-- 1. The year a request is for, from the x-lads-year header (null if not sent)
-- ----------------------------------------------------------------------------
create or replace function public.request_year() returns integer
language sql stable
as $$
  select nullif(nullif(current_setting('request.headers', true), '')::json->>'x-lads-year', '')::integer
$$;

-- ----------------------------------------------------------------------------
-- 2. A year column on every table; existing rows are 2026
-- ----------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'teams', 'players', 'courses', 'holes', 'matches', 'match_players', 'scores', 'hammers',
    'drives', 'gruesomes', 'prediction_snapshots', 'hazards', 'competition_types',
    'competition_results', 'settings', 'corrections', 'expenses'
  ] loop
    execute format('alter table public.%I add column year integer not null default 2026', t);
    execute format('alter table public.%I alter column year set default public.request_year()', t);
  end loop;
end $$;

-- photos already had a year column (default 2026)
alter table photos alter column year set default public.request_year();

-- ----------------------------------------------------------------------------
-- 3. Keys and uniqueness per year
-- ----------------------------------------------------------------------------

-- Teams are keyed by (year, id). Drop the foreign keys pointing at teams(id) first, then
-- re-point them at teams(year, id).
do $$
declare r record;
begin
  for r in
    select conrelid::regclass as tbl, conname
    from pg_constraint
    where contype = 'f' and confrelid = 'public.teams'::regclass
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table teams drop constraint teams_pkey;
alter table teams add primary key (year, id);
alter table players add foreign key (year, team_id) references teams (year, id);
alter table match_players add foreign key (year, team_id) references teams (year, id);
alter table prediction_snapshots add foreign key (year, team_id) references teams (year, id);

-- Settings keys ('active_day', 'rules_day1', …) are per year.
alter table settings drop constraint settings_pkey;
alter table settings add primary key (year, key);

-- Single-event unique constraints gain the year. Looked up by their columns rather than
-- by name, in case a constraint was ever renamed.
do $$
declare
  target record;
  r record;
begin
  for target in
    select * from (values
      ('courses', array['day']),
      ('matches', array['day', 'match_number']),
      ('competition_types', array['name'])
    ) as v(tbl, cols)
  loop
    for r in
      select c.conname
      from pg_constraint c
      where c.contype = 'u'
        and c.conrelid = format('public.%I', target.tbl)::regclass
        and (select array_agg(a.attname::text order by a.attname)
             from pg_attribute a
             where a.attrelid = c.conrelid and a.attnum = any (c.conkey))
          = (select array_agg(x order by x) from unnest(target.cols) as x)
    loop
      execute format('alter table public.%I drop constraint %I', target.tbl, r.conname);
    end loop;

    execute format(
      'alter table public.%I add unique (year, %s)',
      target.tbl,
      (select string_agg(quote_ident(x), ', ') from unnest(target.cols) as x)
    );
  end loop;
end $$;

-- The rest are already per year, because they're keyed on per-year rows (a player, a
-- match, a course, a bonus type): scores (player_id, day, hole), hammers, drives,
-- gruesomes, match_players, holes, hazards, competition_results.

-- ----------------------------------------------------------------------------
-- 4. Row-level security: each existing policy keeps its table + action, but is now
--    limited to the request's year. (Which actions are allowed per table is unchanged —
--    e.g. scores still can't be deleted from the app.)
-- ----------------------------------------------------------------------------
do $$
declare p record;
begin
  for p in
    select tablename, policyname, cmd
    from pg_policies
    where schemaname = 'public'
      and tablename = any (array[
        'teams', 'players', 'courses', 'holes', 'matches', 'match_players', 'scores', 'hammers',
        'drives', 'gruesomes', 'prediction_snapshots', 'hazards', 'competition_types',
        'competition_results', 'settings', 'corrections', 'expenses', 'photos'
      ])
  loop
    if p.cmd = 'SELECT' then
      if p.tablename <> 'photos' then
        execute format(
          'alter policy %I on public.%I using (public.request_year() is null or year = public.request_year())',
          p.policyname, p.tablename);
      end if;
    elsif p.cmd = 'INSERT' then
      execute format('alter policy %I on public.%I with check (year = public.request_year())',
        p.policyname, p.tablename);
    elsif p.cmd = 'UPDATE' then
      execute format(
        'alter policy %I on public.%I using (year = public.request_year()) with check (year = public.request_year())',
        p.policyname, p.tablename);
    elsif p.cmd = 'DELETE' then
      execute format('alter policy %I on public.%I using (year = public.request_year())',
        p.policyname, p.tablename);
    else
      raise exception 'Unexpected % policy % on % — review before migrating', p.cmd, p.policyname, p.tablename;
    end if;
  end loop;
end $$;

commit;

-- ----------------------------------------------------------------------------
-- Check: every row should now be 2026, and match the backup row counts.
-- ----------------------------------------------------------------------------
select t.name as table_name,
       (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', t.name), false, true, '')))[1]::text::int as rows_now,
       (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from backup_pre_multi_year.%I', t.name), false, true, '')))[1]::text::int as rows_backup,
       (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I where year = 2026', t.name), false, true, '')))[1]::text::int as rows_2026
from unnest(array[
  'teams', 'players', 'courses', 'holes', 'matches', 'match_players', 'scores', 'hammers',
  'drives', 'gruesomes', 'prediction_snapshots', 'hazards', 'competition_types',
  'competition_results', 'settings', 'corrections', 'expenses', 'photos'
]) as t(name);

-- ----------------------------------------------------------------------------
-- Once everything is confirmed working, the backup can be removed with:
--   drop schema backup_pre_multi_year cascade;
-- (Restoring from it would mean re-creating the old tables; ask before doing that.)
-- ----------------------------------------------------------------------------
