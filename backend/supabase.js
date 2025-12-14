import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://qztqwcljjamckjbmuhxx.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF6dHF3Y2xqamFtY2tqYm11aHh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU3MjE2NjUsImV4cCI6MjA4MTI5NzY2NX0.5rhKwp-ZUB_3aPixUgQsMp2_SJJcxz0ocLirPl3ywX8';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
