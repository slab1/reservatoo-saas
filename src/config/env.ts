
/**
 * Environment configuration
 * Provides type-safe access to environment variables
 */

// Environment variables with defaults
export const env = {
  // API credentials and endpoints
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  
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
  
  const missingVars = requiredVars.filter(varName => !env[varName as keyof typeof env]);
  
  if (missingVars.length > 0) {
    console.error(`Missing required environment variables: ${missingVars.join(', ')}`);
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
  // Only throw in production to prevent development from breaking
  if (import.meta.env.PROD) {
    throw new Error('Missing required environment variables. Check console for details.');
  } else {
    console.warn('⚠️ Running in development mode with missing environment variables');
    console.warn('Some features may not work correctly until environment variables are set');
  }
}
