// FBS Tours' own Supabase client: same project as the Lads site, but without the Lads
// x-lads-year header — FBS Tours' eh27_* tables aren't split by year.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../js/config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
