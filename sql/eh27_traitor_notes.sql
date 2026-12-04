-- FSB Tours Traitors: notes about each person, added by anyone on
-- /eh27/traitor.html?name=… (opened by tapping a name on the Traitors page).
-- Run once in the Supabase SQL editor, after sql/eh27_traitors.sql.

create table eh27_traitor_notes (
  id uuid primary key default gen_random_uuid(),
  person text not null references eh27_people (name) on update cascade on delete cascade,
  note text not null check (length(trim(note)) between 1 and 1000),
  author text check (author is null or length(trim(author)) between 1 and 40),
  created_at timestamptz default now()
);

create index eh27_traitor_notes_person_idx on eh27_traitor_notes (person, created_at);

alter table eh27_traitor_notes enable row level security;
create policy "public read" on eh27_traitor_notes for select using (true);
create policy "public write insert" on eh27_traitor_notes for insert with check (true);
create policy "public write delete" on eh27_traitor_notes for delete using (true);

-- Live updates: notes appear on everyone's screen as they're added.
alter publication supabase_realtime add table eh27_traitor_notes;
