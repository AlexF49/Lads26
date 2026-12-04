-- FSB Tours special food requests: items people want added to each day's shop, on
-- /eh27/requests.html. One row per item, on the day of the shop it should go in; "Move all
-- items to next day" just changes the day. Days are the trip's days from eh27_food_nights.
-- Run once in the Supabase SQL editor.

create table eh27_shop_requests (
  id uuid primary key default gen_random_uuid(),
  day date not null references eh27_food_nights (day) on update cascade on delete cascade,
  item text not null check (length(trim(item)) between 1 and 200),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index eh27_shop_requests_day_idx on eh27_shop_requests (day, created_at);

alter table eh27_shop_requests enable row level security;
create policy "public read" on eh27_shop_requests for select using (true);
create policy "public write insert" on eh27_shop_requests for insert with check (true);
create policy "public write update" on eh27_shop_requests for update using (true);
create policy "public write delete" on eh27_shop_requests for delete using (true);

-- Live updates: everyone's list refreshes when someone adds, moves or removes an item.
alter publication supabase_realtime add table eh27_shop_requests;
