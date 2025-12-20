import React, { ReactNode, useState, useEffect } from 'react';

// Conditionally load Stripe components to avoid import errors
let StripeProvider: any = null;
let Elements: any = null;
let loadStripe: any = null;
let stripeLoaded = false;

const loadStripeComponents = async () => {
  if (stripeLoaded) return;

  try {
    // Try to import Stripe components - will fail if not installed
    const [stripeModule, stripeReactModule] = await Promise.all([
      import('@stripe/stripe-js'),
      import('@stripe/react-stripe-js')
    ]);

    loadStripe = stripeModule.loadStripe;
    StripeProvider = stripeReactModule.Elements;
    Elements = stripeReactModule.Elements;
    stripeLoaded = true;
  } catch (error) {
    // Stripe not available, provide fallback
    console.warn('Stripe dependencies not installed. Payment features will be disabled.');
    stripeLoaded = true; // Don't try again
  }
};

interface PaymentProviderProps {
  children: ReactNode;
  stripePublishableKey?: string;
}

export function PaymentProvider({ children, stripePublishableKey }: PaymentProviderProps) {
  // If Stripe is not available, render children without Stripe context
  if (!StripeProvider || !loadStripe || !stripePublishableKey) {
    return <>{children}</>;
  }

  // Load Stripe with publishable key
  const stripePromise = loadStripe(stripePublishableKey);

  return (
    <StripeProvider stripe={stripePromise}>
      {children}
    </StripeProvider>
  );
}

// Export Stripe components conditionally
export { Elements };
