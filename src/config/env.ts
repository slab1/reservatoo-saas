
/**
 * Environment configuration
 * Provides type-safe access to environment variables
 */

// Environment variables with defaults
export const env = {
  // API credentials and endpoints
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string || 'https://reewcfpjlnufktvahtii.supabase.co',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJlZXdjZnBqbG51Zmt0dmFodGlpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDIwNzQxNTUsImV4cCI6MjA1NzY1MDE1NX0.nr7hXeKEvsVSi0qvQjb1_0SZz8Lx0JyHRbwTdcrVCcY',
  
  // App configuration
  appName: import.meta.env.VITE_APP_NAME || 'Reservatoo',
  defaultReservationDeposit: Number(import.meta.env.VITE_DEFAULT_RESERVATION_DEPOSIT || 10),
  maxPartySize: Number(import.meta.env.VITE_MAX_PARTY_SIZE || 20),
  appUrl: import.meta.env.VITE_APP_URL || 'http://localhost:5173',
};

// Validation function to ensure required env vars are set
export function validateEnv(): boolean {
  const requiredVars = [
    'supabaseUrl',
    'supabaseAnonKey',
  ];
  
  const missingVars = requiredVars.filter(varName => {
    const value = env[varName as keyof typeof env];
    return !value || value.includes('placeholder');
  });
  
  if (missingVars.length > 0) {
    console.error(`Missing or invalid environment variables: ${missingVars.join(', ')}`);
    console.error('Please set these environment variables in your deployment configuration.');
    console.error('For development, you can create a .env file in the project root with:');
    console.error('VITE_SUPABASE_URL=your_supabase_url');
    console.error('VITE_SUPABASE_ANON_KEY=your_supabase_anon_key');
    return false;
  }
  
  return true;
}

// Check environment variables but don't throw in development
const envValidation = validateEnv();
if (!envValidation) {
  // Only warn in development to prevent breaking the app
  if (import.meta.env.PROD) {
    console.error('⚠️ Production environment has missing configuration');
    console.error('Using fallback Supabase configuration - some features may not work correctly');
  } else {
    console.warn('⚠️ Running in development mode with missing environment variables');
    console.warn('Using fallback Supabase configuration for development');
  }
}
