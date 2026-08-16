const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://reewcfpjlnufktvahtii.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'MISSING_SUPABASE_ANON_KEY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkRolesTable() {
    console.log('Checking roles table...');
    
    const { data, error } = await supabase
        .from('roles')
        .select('*');
        
    if (error) {
        console.error('Error fetching roles:', error.message);
    } else {
        console.log('Available roles:', data);
    }
}

checkRolesTable();
