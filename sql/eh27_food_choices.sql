-- EH27 food choices: who's on the trip, and what each person wants for dinner each night
-- (Option 1, Option 2 or the kids' meal), chosen on /eh27/food-day.html.
--
-- Also splits each night's adults' dinner into Option 1 / Option 2 ("Sea Bream or Tuna"
-- becomes "Sea Bream" + "Tuna"), since people now choose between them.
--
-- Run once in the Supabase SQL editor, after sql/eh27_food.sql and
-- sql/eh27_food_details.sql. Runs as one transaction: if anything fails, nothing changes.

begin;

-- ----------------------------------------------------------------------------
-- 1. Option 1 / Option 2 instead of a single "adults" text
-- ----------------------------------------------------------------------------
alter table eh27_food_nights add column option1 text;
alter table eh27_food_nights add column option2 text;

update eh27_food_nights
set option1 = trim(split_part(adults, ' or ', 1)),
    option2 = nullif(trim(split_part(adults, ' or ', 2)), '')
where adults is not null;

alter table eh27_food_nights drop column adults;

-- ----------------------------------------------------------------------------
-- 2. Who's on the trip (from EH27/People.docx). sort_order keeps the file's order.
-- ----------------------------------------------------------------------------
create table eh27_people (
  name text primary key,
  is_child boolean not null default false,
  sort_order integer not null
);

insert into eh27_people (name, is_child, sort_order) values
  ('Karen', false, 1),
  ('Nick', false, 2),
  ('Dylan', true, 3),
  ('Gryff', true, 4),
  ('Alex', false, 5),
  ('Christina', false, 6),
  ('Leonie', true, 7),
  ('Max', true, 8),
  ('Conrad', false, 9),
  ('Chloe', false, 10),
  ('Oscar', true, 11),
  ('Olive', true, 12);

-- ----------------------------------------------------------------------------
-- 3. Each person's dinner choice per night. No row = their default (adults Option 1,
--    children the kids' meal), so only changes from the default need saving.
-- ----------------------------------------------------------------------------
create table eh27_food_choices (
  day date not null references eh27_food_nights (day) on delete cascade,
  person text not null references eh27_people (name) on update cascade on delete cascade,
  choice text not null check (choice in ('option1', 'option2', 'kids')),
  updated_at timestamptz default now(),
  primary key (day, person)
);

alter table eh27_people enable row level security;
create policy "public read" on eh27_people for select using (true);

alter table eh27_food_choices enable row level security;
create policy "public read" on eh27_food_choices for select using (true);
create policy "public write insert" on eh27_food_choices for insert with check (true);
create policy "public write update" on eh27_food_choices for update using (true);
create policy "public write delete" on eh27_food_choices for delete using (true);

-- Live updates: everyone's choices page refreshes when someone changes a choice.
alter publication supabase_realtime add table eh27_food_choices;

commit;
