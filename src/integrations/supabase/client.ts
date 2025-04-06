
import { createClient } from '@supabase/supabase-js'
import { env } from '@/config/env'

// Ensure URLs are properly formatted - trim any whitespace
const supabaseUrl = env.supabaseUrl.trim();
const supabaseAnonKey = env.supabaseAnonKey.trim();

// Check if required environment variables are available
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Required Supabase environment variables are missing!', { 
    url: supabaseUrl,
    key: supabaseAnonKey ? '[REDACTED]' : undefined
  });
}

// Create a single supabase client for interacting with your database
export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      storage: typeof localStorage !== 'undefined' ? localStorage : undefined
    }
  }
);
