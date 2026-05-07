const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://reewcfpjlnufktvahtii.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjA3NDE1NSwiZXhwIjoyMDU3NjUwMTU1fQ.5a8b8v8QJ2iVTpx9kZX8YQYAZXnD2qX1r6q6v6q6v6Q';

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyRLSFix() {
  const sql = `
    -- Fix RLS policy for reservations table
    DROP POLICY IF EXISTS "Users can insert their own reservations" ON public.reservations;
    
    CREATE POLICY "Users can insert their own reservations" ON public.reservations
        FOR INSERT WITH CHECK (
            auth.uid() IS NOT NULL AND auth.uid() = user_id
        );
  `;
  
  const { data, error } = await supabase.rpc('exec_sql', { sql });
  
  if (error) {
    console.error('Error applying RLS fix:', error);
  } else {
    console.log('RLS fix applied successfully:', data);
  }
}

applyRLSFix();
