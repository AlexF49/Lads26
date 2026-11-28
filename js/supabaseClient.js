import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { YEAR } from './year.js';

// Every request carries the page's year. The database reads it (public.request_year(),
// see sql/migrate_multi_year.sql) to fill in the year on new rows and to limit what this
// page can read and write to that year — so queries here don't need a year filter.
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: { headers: { 'x-lads-year': String(YEAR) } },
});
