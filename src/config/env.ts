/**
 * Environment configuration
 * Provides type-safe access to environment variables
 */
import { logger } from '@/utils/logger';

function extractProjectId(supabaseUrl: string): string {
  try {
    const hostname = new URL(supabaseUrl).hostname;
    return hostname.endsWith('.supabase.co') ? hostname.replace('.supabase.co', '') : '';
  } catch {
    return '';
  }
}

// Environment variables with fallbacks
export const env = {
  // API credentials and endpoints
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey:
   import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 
   import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  supabaseProjectId:
   import.meta.env.VITE_SUPABASE_PROJECT_ID ||
   extractProjectId(import.meta.env.VITE_SUPABASE_URL || ''),
  
  // App configuration
  appName: import.meta.env.VITE_APP_NAME || 'Reservatoo',
  defaultReservationDeposit: Number(import.meta.env.VITE_DEFAULT_RESERVATION_DEPOSIT || 10),
  maxPartySize: Number(import.meta.env.VITE_MAX_PARTY_SIZE || 20),
  appUrl: import.meta.env.VITE_APP_URL || 'http://localhost:8080',
};

// Validation function to ensure required env vars are set
export function validateEnv(): boolean {
  const requiredVars = [
    'supabaseUrl',
    'supabaseAnonKey',
  ];
  
  const missingVars = requiredVars.filter(varName => {
    const value = env[varName as keyof typeof env];
    return !value || typeof value === 'string' && value.length === 0;
  });
  
  if (missingVars.length > 0) {
    logger.error(`Missing or invalid environment variables: ${missingVars.join(', ')}`);
    logger.error('Please set these environment variables in your deployment configuration.');
    logger.error('For development, create a .env file in the project root with the variables from .env.example');
    return false;
  }
  
  return true;
}

// Check environment variables and provide appropriate feedback
const envValidation = validateEnv();
if (envValidation) {
  logger.log('✅ Environment configuration loaded successfully');
} else {
  // Only warn in development to prevent breaking the app
  if (import.meta.env.PROD) {
    logger.error('⚠️ Production environment has configuration issues');
    logger.error('Using fallback Supabase configuration - some features may not work correctly');
  } else {
    logger.warn('⚠️ Development environment using fallback configuration');
    logger.warn('For optimal development experience, copy .env.example to .env');
  }
}
