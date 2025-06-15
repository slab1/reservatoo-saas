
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
    return false;
  }
  
  return true;
}

// Validate environment variables on app load
if (!validateEnv()) {
  throw new Error('Missing required environment variables. Check console for details.');
}
