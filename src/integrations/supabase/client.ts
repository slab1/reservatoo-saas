
import { createClient } from '@supabase/supabase-js'
import { env } from '@/config/env'

// Check if required environment variables are available
if (!env.supabaseUrl || !env.supabaseAnonKey) {
  console.error('Required Supabase environment variables are missing!', { 
    url: env.supabaseUrl,
    key: env.supabaseAnonKey
  });
}

// Create a single supabase client for interacting with your database
export const supabase = createClient(
  env.supabaseUrl || '',  // Provide fallback empty string to prevent runtime errors
  env.supabaseAnonKey || '',  // Provide fallback empty string to prevent runtime errors
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      storage: typeof localStorage !== 'undefined' ? localStorage : undefined
    }
  }
);
