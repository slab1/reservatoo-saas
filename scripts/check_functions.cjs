const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://reewcfpjlnufktvahtii.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'MISSING_SUPABASE_ANON_KEY';
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
    console.log('Starting check...');
    const { data, error } = await supabase.rpc('exec_sql', { 
        sql_query: "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'push_subscriptions'" 
    });
    console.log(JSON.stringify(data, null, 2));
}
check();
