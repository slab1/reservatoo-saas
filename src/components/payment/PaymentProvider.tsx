import React, { ReactNode } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';

// Default test publishable key - in production this should be in .env
const DEFAULT_STRIPE_KEY = 'pk_test_51PXXXXXXXXXXXX'; // Placeholder test key
const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || DEFAULT_STRIPE_KEY;
const stripePromise = loadStripe(stripeKey);

interface PaymentProviderProps {
  children: ReactNode;
}

export function PaymentProvider({ children }: PaymentProviderProps) {
  return (
    <Elements stripe={stripePromise}>
      {children}
    </Elements>
  );
}
