const { createClient } = require('@supabase/supabase-js');
const supabaseUrl = 'https://reewcfpjlnufktvahtii.supabase.co';
// Using the service role key to inspect and fix RLS
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'MISSING_SUPABASE_SERVICE_ROLE_KEY';
const supabase = createClient(supabaseUrl, serviceRoleKey);

async function inspectPolicies() {
    console.log('--- Inspecting API Security Policies ---');
    
    const query = `
        SELECT tablename, policyname, permissive, roles, cmd, qual, with_check 
        FROM pg_policies 
        WHERE tablename IN ('api_keys', 'api_usage_logs');
    `;
    
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: query });
    
    if (error) {
        console.error('Error inspecting policies:', error.message);
    } else {
        console.log('Policies found:', JSON.stringify(data, null, 2));
    }
}

inspectPolicies();
