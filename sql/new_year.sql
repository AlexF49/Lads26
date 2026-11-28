-- Sets up a new Lads year by copying the previous year's setup. Needs
-- sql/migrate_multi_year.sql to have been run first.
--
-- Copies: teams, players (team, handicaps, seed, nickname, bio, fun facts, photo, stats),
-- courses and holes, bonus types and their points, and settings (rules text etc.), with
-- active_day reset to 1.
-- Doesn't copy anything that happens during the event: matches, scores, hammers, drives,
-- gruesomes, bonus results, predictions, hazards, corrections, expenses, photos.
--
-- Usage, in the Supabase SQL editor (example: 2027 from 2026):
--   select public.copy_year_setup(2026, 2027);
-- Then set the year's `ready: true` in js/years.js and deploy.
-- After that, edit the new year's players/handicaps/courses/rules from its own Admin and
-- Rules pages as normal — changes there only affect that year.

create or replace function public.copy_year_setup(from_year integer, to_year integer)
returns table (copied text, row_count bigint)
language plpgsql
as $$
begin
  if exists (select 1 from public.players where year = to_year) then
    raise exception 'Year % already has players — refusing to copy over it', to_year;
  end if;

  insert into public.teams (year, id, name, color_hex, flag_emoji)
  select to_year, id, name, color_hex, flag_emoji from public.teams where year = from_year;

  insert into public.players (year, name, team_id, handicap, handicap_day1, handicap_day2, handicap_day3,
                              seed, nickname, bio, bio_updated, fun_facts, photo_url, stats)
  select to_year, name, team_id, handicap, handicap_day1, handicap_day2, handicap_day3,
         seed, nickname, bio, false, fun_facts, photo_url, stats
  from public.players where year = from_year;

  insert into public.courses (year, day, name, par_total, start_hole)
  select to_year, day, name, par_total, start_hole from public.courses where year = from_year;

  insert into public.holes (year, course_id, hole_number, par, stroke_index, yardage_white, yardage_yellow, yardage_red)
  select to_year, new_c.id, h.hole_number, h.par, h.stroke_index, h.yardage_white, h.yardage_yellow, h.yardage_red
  from public.holes h
  join public.courses old_c on old_c.id = h.course_id and old_c.year = from_year
  join public.courses new_c on new_c.year = to_year and new_c.day = old_c.day;

  insert into public.competition_types (year, name, points, points_day1, points_day2, points_day3,
                                        applies_day, sort_order, counts_toward_bonus, is_automated)
  select to_year, name, points, points_day1, points_day2, points_day3,
         applies_day, sort_order, counts_toward_bonus, is_automated
  from public.competition_types where year = from_year;

  insert into public.settings (year, key, value)
  select to_year, key, case when key = 'active_day' then '1' else value end
  from public.settings where year = from_year;

  return query
    select 'teams', count(*) from public.teams where year = to_year
    union all select 'players', count(*) from public.players where year = to_year
    union all select 'courses', count(*) from public.courses where year = to_year
    union all select 'holes', count(*) from public.holes where year = to_year
    union all select 'competition_types', count(*) from public.competition_types where year = to_year
    union all select 'settings', count(*) from public.settings where year = to_year;
end;
$$;

-- Only callable from the SQL editor, not from the website.
revoke execute on function public.copy_year_setup(integer, integer) from public, anon, authenticated;
