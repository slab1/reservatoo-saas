const { createClient } = require('@supabase/supabase-js');


const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://reewcfpjlnufktvahtii.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'MISSING_SUPABASE_ANON_KEY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
    console.log('Testing connection to Supabase...');
    try {
        const { data, error } = await supabase.from('profiles').select('id, email').limit(1);
        if (error) {
            console.error('Connection error:', error.message);
            if (error.message.includes('fetch failed')) {
                console.error('Network error: Is the Supabase project reachable?');
            }
        } else {
            console.log('Connection successful! Found profiles:', data.length);
        }
    } catch (e) {
        console.error('Unexpected error:', e.message);
    }
}

testConnection();
