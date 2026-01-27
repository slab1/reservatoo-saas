const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://reewcfpjlnufktvahtii.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0MjA3NDE1NSwiZXhwIjoyMDU3NjUwMTU1fQ.3YQzB5P2Qv7t7y8x9z0A1B2C3D4E5F6G7H8I9J0K1L2M3N4O5P6Q7R8S9T0U1V2W3X4Y5Z6';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkUserRole(userId) {
    console.log(`Checking role for user: ${userId}`);
    
    // Check user_roles table directly
    const { data: userRoleData, error: userRoleError } = await supabase
        .from('user_roles')
        .select('role, role_id')
        .eq('user_id', userId)
        .single();
    
    console.log('user_roles table result:', userRoleData, userRoleError);
    
    // Check profiles table
    const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
    
    console.log('profiles table result:', profileData, profileError);
    
    // Check if function exists
    const { data: funcData, error: funcError } = await supabase
        .rpc('get_user_highest_role', { _user_id: userId });
    
    console.log('get_user_highest_role function result:', funcData, funcError);
    
    // Check all roles for this user
    const { data: allRoles, error: allRolesError } = await supabase
        .from('user_roles')
        .select('*')
        .eq('user_id', userId);
    
    console.log('All roles for user:', allRoles, allRolesError);
}

// Test with a specific user ID - you can change this to your superadmin user ID
const testUserId = '00000000-0000-0000-0000-000000000000'; // Replace with actual superadmin ID
checkUserRole(testUserId);