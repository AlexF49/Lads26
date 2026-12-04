-- FSB Tours Traitors game: each person's role (Traitor / Faithful, or not yet given) and
-- whether they've been murdered, on /eh27/traitors.html. No row = no role yet, alive.
-- Run once in the Supabase SQL editor, after sql/eh27_food_choices.sql (which created
-- eh27_people).

create table eh27_traitors (
  person text primary key references eh27_people (name) on update cascade on delete cascade,
  role text check (role in ('traitor', 'faithful')),
  murdered boolean not null default false,
  updated_at timestamptz default now()
);

alter table eh27_traitors enable row level security;
create policy "public read" on eh27_traitors for select using (true);
create policy "public write insert" on eh27_traitors for insert with check (true);
create policy "public write update" on eh27_traitors for update using (true);
create policy "public write delete" on eh27_traitors for delete using (true);

-- Live updates: everyone's page refreshes when a role or alive/murdered changes.
alter publication supabase_realtime add table eh27_traitors;
