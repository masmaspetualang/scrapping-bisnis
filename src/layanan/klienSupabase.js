import { createClient } from '@supabase/supabase-js';

// URL proyek Supabase dan Kunci Publik Anon
const urlProyek = 'https://irsrsixteduqdapchlbi.supabase.co';
const kunciAnon = 'sb_publishable_pXsffM5bHazhD3VCNuc2KA_mD98wVwr';

// Menginisialisasi klien Supabase
export const klienSupabase = createClient(urlProyek, kunciAnon);
