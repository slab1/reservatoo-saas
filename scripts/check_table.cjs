const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://reewcfpjlnufktvahtii.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'MISSING_SUPABASE_SERVICE_ROLE_KEY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTableStructure() {
    console.log('Checking user_roles table structure...');
    
    // Try to get one row or just the columns
    const { data, error } = await supabase
        .from('user_roles')
        .select('*')
        .limit(1);
        
    if (error) {
        console.error('Error fetching user_roles:', error.message);
    } else {
        console.log('Successfully fetched user_roles:', data);
    }
}

checkTableStructure();
