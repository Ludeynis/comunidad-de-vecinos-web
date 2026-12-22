import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://thcmfmvnbmozgvabaizy.supabase.co';
const supabaseKey = 'sb_publishable_Zq6uoyucc-sqtD_21_gXgQ_BJOzkWlt';

export const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    },
});
