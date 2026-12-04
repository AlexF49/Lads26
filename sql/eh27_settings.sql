-- FSB Tours editable bits of page text, keyed by name — e.g. 'food_lunch_note', the
-- lunch provisions note at the top of /eh27/food.html. Editable by anyone on the site.
-- Run once in the Supabase SQL editor.

create table eh27_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz default now()
);

alter table eh27_settings enable row level security;
create policy "public read" on eh27_settings for select using (true);
create policy "public write insert" on eh27_settings for insert with check (true);
create policy "public write update" on eh27_settings for update using (true);

-- Live updates: the text changes on everyone's screen when edited.
alter publication supabase_realtime add table eh27_settings;

insert into eh27_settings (key, value) values
  ('food_lunch_note', 'Every lunch is a spread of salad, bread, cheese, cured meats and so on, with one main added on top — that day''s main is shown below.');
