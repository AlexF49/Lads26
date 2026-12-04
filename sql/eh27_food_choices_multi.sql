-- FSB Tours dinner choices: let each person tick more than one option per night
-- (e.g. Option 1 and Option 2), on /eh27/food-day.html.
--
-- Replaces the single `choice` column with a `choices` list. Existing choices are kept
-- (each becomes a one-item list). Still one row per person per night; no row = their
-- default (adults Option 1, children the kids' meal); an empty list = nothing that night.
--
-- Run once in the Supabase SQL editor, after sql/eh27_food_choices.sql. Runs as one
-- transaction: if anything fails, nothing changes.

begin;

alter table eh27_food_choices add column choices text[];
update eh27_food_choices set choices = array[choice];
alter table eh27_food_choices alter column choices set not null;
alter table eh27_food_choices alter column choices set default '{}';
alter table eh27_food_choices add constraint eh27_food_choices_valid
  check (choices <@ array['option1', 'option2', 'kids']::text[]);
alter table eh27_food_choices drop column choice;

commit;
