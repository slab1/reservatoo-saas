
import { createClient } from '@supabase/supabase-js'
import { env } from '@/config/env'

// Create a single supabase client for interacting with your database
export const supabase = createClient(
  env.supabaseUrl,
  env.supabaseAnonKey,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      storage: typeof localStorage !== 'undefined' ? localStorage : undefined
    }
  }
);
