-- EH27 food menu: one row per night with the adults' and kids' meals and who's cooking.
-- Editable live from /eh27/food.html by anyone with the link (same no-login model as the
-- rest of the site). Not year-scoped — EH27 tables sit outside the Lads per-year setup.
--
-- Run once in the Supabase SQL editor. It also fills in the 7 nights of the trip.

create table eh27_food_nights (
  day date primary key,
  note text,          -- e.g. 'Eating out' — shown prominently on the night's card
  adults text,
  kids text,
  chefs text,
  updated_at timestamptz default now()
);

alter table eh27_food_nights enable row level security;
create policy "public read" on eh27_food_nights for select using (true);
create policy "public write insert" on eh27_food_nights for insert with check (true);
create policy "public write update" on eh27_food_nights for update using (true);
create policy "public write delete" on eh27_food_nights for delete using (true);

-- Live updates: everyone's food page refreshes when someone else edits it.
alter publication supabase_realtime add table eh27_food_nights;

-- The 7 nights, Saturday 31 July to Friday 6 August 2027. Alex cooks every home-cooked
-- night, paired with one other; Monday is a different option and Wednesday is a night out.
insert into eh27_food_nights (day, note, chefs) values
  ('2027-07-31', null,               'Alex & Christina'),
  ('2027-08-01', null,               'Alex & Nick'),
  ('2027-08-02', 'Different option', null),
  ('2027-08-03', null,               'Alex & Karen'),
  ('2027-08-04', 'Eating out',       null),
  ('2027-08-05', null,               'Alex & Conrad'),
  ('2027-08-06', null,               'Alex & Chloe');
