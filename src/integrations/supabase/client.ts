import { createClient } from '@supabase/supabase-js'
import { env } from '@/config/env'

// Defensive: fallback to empty string and trim only if defined
const supabaseUrl = (env.supabaseUrl || '').trim();
const supabaseAnonKey = (env.supabaseAnonKey || '').trim();

if (!supabaseUrl || !supabaseAnonKey) {
  // Mask the anon key for logs
  const maskedKey = supabaseAnonKey ? supabaseAnonKey.slice(0, 4) + '...' : 'Missing';
  console.error('Required Supabase environment variables are missing!', { 
    url: supabaseUrl ? 'Defined' : 'Missing',
    key: maskedKey
  });
  throw new Error('Supabase URL or Anon Key is missing or invalid. Check your environment variables.');
}

// Validate URL format
try {
  new URL(supabaseUrl);
} catch {
  console.error('Supabase URL is not a valid URL:', supabaseUrl);
  throw new Error('Supabase URL is not a valid URL.');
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
    },
    global: {
      headers: {
        'x-application-name': env.appName
      }
    }
  }
);

// Handle storage bucket errors more gracefully
export const createBucketIfNotExists = async (bucketName: string, isPublic = true) => {
  try {
    const { data: existingBuckets } = await supabase.storage.listBuckets();
    const bucketExists = existingBuckets?.some(bucket => bucket.name === bucketName);
    
    if (!bucketExists) {
      const { data, error } = await supabase.storage.createBucket(bucketName, {
        public: isPublic
      });
      
      if (error) {
        console.warn(`Unable to create storage bucket '${bucketName}':`, error.message);
        return false;
      }
      
      console.log(`Storage bucket '${bucketName}' created successfully`);
      return true;
    }
    
    console.log(`Storage bucket '${bucketName}' already exists`);
    return true;
  } catch (err) {
    console.error(`Error handling storage bucket '${bucketName}':`, err);
    return false;
  }
};