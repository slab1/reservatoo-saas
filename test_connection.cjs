const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from .env file explicitly
const envPath = path.resolve(process.cwd(), '.env');
dotenv.config({ path: envPath });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY';

if (!supabaseUrl || !supabaseKey) {
    console.error('Error: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY not found');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
    console.log('Testing Supabase connection with Anon Key...');
    console.log('URL:', supabaseUrl);
    
    // Try a simple query that doesn't rely on RPC first
    const { data, error } = await supabase.from('profiles').select('id').limit(1);
    
    if (error) {
        console.error('Connection test failed:', error.message);
        if (error.message.includes('apiKey')) {
            console.error('The API key provided in .env seems to be rejected by Supabase.');
        }
    } else {
        console.log('Connection successful! Service role key is working.');
        console.log('Sample profile ID:', data[0]?.id);
    }
}

testConnection();
