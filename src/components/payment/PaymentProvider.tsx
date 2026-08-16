import React, { ReactNode } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import { logger } from '@/utils/logger';

// Stripe publishable key from environment variables
const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

// Only attempt to load Stripe if we have a valid key
const isKeyValid = stripeKey && stripeKey.startsWith('pk_');
const stripePromise = isKeyValid ? loadStripe(stripeKey) : null;

if (!stripeKey && import.meta.env.DEV) {
  logger.warn(
    'VITE_STRIPE_PUBLISHABLE_KEY is not set. Payment features will be disabled. ' +
    'Add it to your .env file.'
  );
}

interface PaymentProviderProps {
  children: ReactNode;
}

export function PaymentProvider({ children }: PaymentProviderProps) {
  if (!stripePromise) {
    return <>{children}</>;
  }

  return (
    <Elements stripe={stripePromise}>
      {children}
    </Elements>
  );
}
