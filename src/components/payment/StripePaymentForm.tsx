import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { CreditCard, Lock, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { PaymentMethod, StripePaymentIntent } from '@/api/types';
import type { Database } from '@/integrations/supabase/types';

type PaymentInsert = Database['public']['Tables']['payments']['Insert'];

interface StripePaymentFormProps {
  amount: number;
  currency?: string;
  reservationId?: string;
  specialEventId?: string;
  restaurantId: string;
  description?: string;
  onPaymentSuccess?: (paymentData: any) => void;
  onPaymentError?: (error: any) => void;
  /** Charge succeeded but the DB confirmation (payments insert / subject status
   *  update) failed. The parent must NOT offer a new charge — only a retry of
   *  the confirmation, which does not create a new payment intent. */
  onPaymentConfirmationError?: (paymentData: any, error: any) => void;
  /** Server reported no payment is required ($0 deposit) — skip payment. */
  onRequiresNoPayment?: () => void;
  /** Server-computed intent amount (cents) + currency, for display. */
  onIntentCreated?: (intentData: { amount: number; currency: string }) => void;
  allowSaveCard?: boolean;
}

export function StripePaymentForm({
  amount,
  currency = 'usd',
  reservationId,
  specialEventId,
  restaurantId,
  description,
  onPaymentSuccess,
  onPaymentError,
  onPaymentConfirmationError,
  onRequiresNoPayment,
  onIntentCreated,
  allowSaveCard = true
}: StripePaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();

  const [isProcessing, setIsProcessing] = useState(false);
  // Refs: in-flight submit lock prevents a double-fire (double-charge) when a
  // rapid second click lands before the state update disables the button.
  const submitInFlightRef = useRef(false);
  const [saveCard, setSaveCard] = useState(false);
  const [billingDetails, setBillingDetails] = useState({
    name: '',
    email: '',
    phone_number: '',
    address: {
      line1: '',
      line2: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'US'
    }
  });

  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [savedCards, setSavedCards] = useState<PaymentMethod[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  // Server-computed amount (cents) + currency once the intent is created
  // (contract #1) — the displayed amount must match what the server charges.
  const [serverAmountCents, setServerAmountCents] = useState<number | null>(null);
  const [serverCurrency, setServerCurrency] = useState<string | null>(null);
  // L5: savedCards read at insert time must be the CURRENT state, not the stale
  // closure captured when savePaymentMethod was created.
  const savedCardsRef = useRef<PaymentMethod[]>([]);

  useEffect(() => {
    savedCardsRef.current = savedCards;
  }, [savedCards]);

  // Load saved payment methods
  useEffect(() => {
    if (allowSaveCard) {
      loadSavedCards();
    }
  }, [allowSaveCard]);

  const loadSavedCards = async () => {
    try {
      // L4: no user → skip the query entirely (a .eq('user_id', undefined)
      // filter would silently match nothing / error).
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;

      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('user_id', user.id)
        .eq('provider', 'stripe')
        .order('is_default', { ascending: false });

      if (error) throw error;
      setSavedCards((data || []) as any);
    } catch (error) {
      console.error('Error loading saved cards:', error);
    }
  };

  const createPaymentIntent = useCallback(async () => {
    try {
      // Call Supabase function to create payment intent. Pass the bound subject
      // (reservation OR special event) — never both.
      const body: Record<string, unknown> = {
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        restaurant_id: restaurantId,
      };
      if (specialEventId) {
        body.special_event_id = specialEventId;
      } else if (reservationId) {
        body.reservation_id = reservationId;
      }

      const { data, error } = await supabase.functions.invoke('create-payment-intent', {
        body,
      });

      if (error) throw error;

      // Contract #2: $0 deposit — the server says no payment is required.
      // Skip payment entirely; the parent confirms the booking directly.
      if (data?.requiresPayment === false) {
        onRequiresNoPayment?.();
        return;
      }

      if (data?.clientSecret) {
        setClientSecret(data.clientSecret);
        // Contract #1: the server computes the real amount (cents). Display it
        // once known so the user sees exactly what will be charged.
        if (typeof data.amount === 'number') {
          setServerAmountCents(data.amount);
          setServerCurrency(data.currency || currency);
          onIntentCreated?.({ amount: data.amount, currency: data.currency || currency });
        }
      } else {
        throw new Error('No client secret received');
      }
    } catch (error) {
      // E007 (409): the edge function reports this subject already has a
      // succeeded payment — route to confirmation instead of a second charge.
      let errorCode: string | undefined;
      try {
        const ctx = (error as any)?.context;
        if (ctx && typeof ctx.json === 'function') {
          const body = await ctx.json();
          errorCode = body?.code;
        }
      } catch {
        /* response body not readable — fall through to generic error */
      }
      if (errorCode === 'E007') {
        onRequiresNoPayment?.();
        return;
      }
      console.error('Error creating payment intent:', error);
      toast.error('Failed to initialize payment. Please try again.');
      onPaymentError?.(error);
    }
  }, [amount, currency, reservationId, specialEventId, restaurantId, onPaymentError, onRequiresNoPayment, onIntentCreated]);

  // Create payment intent when component mounts
  useEffect(() => {
    createPaymentIntent();
  }, [createPaymentIntent]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      toast.error('Stripe not initialized');
      return;
    }

    if (!clientSecret) {
      toast.error('Payment not ready. Please try again.');
      return;
    }

    // Guard: never start a second charge while one is in flight.
    if (submitInFlightRef.current) {
      return;
    }

    submitInFlightRef.current = true;
    setIsProcessing(true);

    try {
      let paymentMethod;

      if (selectedCardId) {
        // Use saved card
        const selectedCard = savedCards.find(card => card.id === selectedCardId);
        if (!selectedCard) {
          throw new Error('Selected card not found');
        }

        // Create payment method from saved card
        paymentMethod = { id: selectedCard.provider_payment_method_id };
      } else {
        // Use new card details
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
          throw new Error('Card element not found');
        }

        const { error, paymentMethod: newPaymentMethod } = await stripe.createPaymentMethod({
          type: 'card',
          card: cardElement,
          billing_details: {
            name: billingDetails.name,
            email: billingDetails.email,
            phone: billingDetails.phone_number,
            address: {
              line1: billingDetails.address.line1,
              line2: billingDetails.address.line2,
              city: billingDetails.address.city,
              state: billingDetails.address.state,
              postal_code: billingDetails.address.postal_code,
              country: billingDetails.address.country
            }
          }
        });

        if (error) {
          throw error;
        }

        paymentMethod = newPaymentMethod;
      }

      // Confirm payment
      const { error: confirmError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
        payment_method: paymentMethod.id,
        setup_future_usage: saveCard && !selectedCardId ? 'off_session' : undefined,
        receipt_email: billingDetails.email
      });

      if (confirmError) {
        throw confirmError;
      }

      if (paymentIntent?.status === 'succeeded') {
        // Save payment method if requested
        if (saveCard && !selectedCardId && paymentMethod.id) {
          await savePaymentMethod(paymentMethod);
        }

        const paymentData = {
          paymentIntent,
          amount,
          currency,
          reservationId,
          specialEventId
        };

        // C1(a): the charge succeeded, but the DB confirmation (payments insert
        // + subject status update) may still fail. On failure we must NOT fire
        // success — the booking is not confirmed — and we must NOT offer a new
        // charge. The user retries confirmation only, which never creates a new
        // payment intent.
        try {
          await recordPayment(paymentIntent);
        } catch (error) {
          console.error('Payment succeeded but confirmation failed:', error);
          toast.error('Your payment was successful, but we couldn\'t update your booking. Please retry confirmation — you will not be charged again.');
          onPaymentConfirmationError?.(paymentData, error);
          return;
        }

        // L1: the parent fires the single success toast once confirmation
        // succeeds — no success toast here.
        onPaymentSuccess?.(paymentData);
      } else {
        throw new Error('Payment failed');
      }

    } catch (error: any) {
      console.error('Payment error:', error);
      toast.error(error.message || 'Payment failed. Please try again.');
      onPaymentError?.(error);
    } finally {
      submitInFlightRef.current = false;
      setIsProcessing(false);
    }
  };

  const savePaymentMethod = async (paymentMethod: any) => {
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) return;

      const { error } = await supabase
        .from('payment_methods')
        .insert({
          user_id: user.id,
          type: 'card',
          provider: 'stripe',
          provider_payment_method_id: paymentMethod.id,
          last4: paymentMethod.card?.last4,
          brand: paymentMethod.card?.brand,
          expiry_month: paymentMethod.card?.exp_month,
          expiry_year: paymentMethod.card?.exp_year,
          billing_details: paymentMethod.billing_details,
          is_default: savedCardsRef.current.length === 0 // First card is default (L5: current state, not stale closure)
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error saving payment method:', error);
    }
  };

  const recordPayment = async (paymentIntent: any) => {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) throw new Error('Not authenticated');

    // 1. Record the payment — bound to the special event OR the reservation.
    const paymentBody: PaymentInsert = {
      user_id: user.id,
      restaurant_id: restaurantId,
      amount: amount,
      currency: currency,
      status: 'succeeded',
      provider: 'stripe',
      provider_payment_intent_id: paymentIntent.id,
      provider_charge_id: paymentIntent.charges?.data?.[0]?.id,
      description: description,
      completed_at: new Date().toISOString()
    };
    if (specialEventId) {
      paymentBody.special_event_id = specialEventId;
    } else if (reservationId) {
      paymentBody.reservation_id = reservationId;
    }

    const { error: paymentError } = await supabase
      .from('payments')
      .insert([paymentBody]);

    if (paymentError) throw paymentError;

    // 2. Update the payment subject's status. Failures here MUST surface (C1(a)):
    // the charge already succeeded, so the caller needs the retry-confirmation
    // path — never a silent swallow that lets the UI claim success.
    if (specialEventId) {
      const { error: eventError } = await supabase
        .from('special_events')
        .update({ status: 'confirmed', payment_status: 'deposit_paid' } as never)
        .eq('id', specialEventId)
        .eq('status', 'pending');

      if (eventError) throw eventError;
    } else if (reservationId) {
      const { error: reservationError } = await supabase
        .from('reservations')
        .update({ status: 'confirmed', payment_status: 'paid' })
        .eq('id', reservationId)
        .eq('status', 'pending');

      if (reservationError) throw reservationError;
    }
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: '16px',
        color: '#424770',
        '::placeholder': {
          color: '#aab7c4',
        },
      },
      invalid: {
        color: '#9e2146',
      },
    },
    hidePostalCode: true
  };

  // C2: once the intent exists, display the SERVER-computed amount (cents) —
  // the client's flat estimate may differ from what the server charges.
  const displayAmount = serverAmountCents != null ? serverAmountCents / 100 : amount;
  const displayCurrency = serverCurrency || currency;

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Payment Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Saved Cards */}
          {allowSaveCard && savedCards.length > 0 && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Saved Cards</Label>
              <div className="space-y-2">
                {savedCards.map((card) => (
                  <div
                    key={card.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedCardId === card.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => setSelectedCardId(card.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <CreditCard className="h-4 w-4" />
                        <span className="text-sm">
                          •••• •••• •••• {card.last4}
                        </span>
                        <span className="text-xs text-muted-foreground capitalize">
                          {card.brand}
                        </span>
                        {card.is_default && (
                          <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">
                            Default
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {card.expiry_month}/{card.expiry_year}
                      </span>
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedCardId(null)}
                  className="w-full"
                >
                  Use New Card
                </Button>
              </div>
            </div>
          )}

          {/* New Card Form */}
          {!selectedCardId && (
            <>
              {/* Billing Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Cardholder Name</Label>
                  <Input
                    id="name"
                    placeholder="John Doe"
                    value={billingDetails.name}
                    onChange={(e) => setBillingDetails(prev => ({
                      ...prev,
                      name: e.target.value
                    }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    value={billingDetails.email}
                    onChange={(e) => setBillingDetails(prev => ({
                      ...prev,
                      email: e.target.value
                    }))}
                    required
                  />
                </div>
              </div>

              {/* Card Element */}
              <div className="space-y-2">
                <Label>Card Information</Label>
                <div className="p-3 border rounded-md bg-white">
                  <CardElement options={cardElementOptions} />
                </div>
              </div>

              {/* Address */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="address">Address Line 1</Label>
                  <Input
                    id="address"
                    placeholder="123 Main St"
                    value={billingDetails.address.line1}
                    onChange={(e) => setBillingDetails(prev => ({
                      ...prev,
                      address: { ...prev.address, line1: e.target.value }
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    placeholder="New York"
                    value={billingDetails.address.city}
                    onChange={(e) => setBillingDetails(prev => ({
                      ...prev,
                      address: { ...prev.address, city: e.target.value }
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    placeholder="NY"
                    value={billingDetails.address.state}
                    onChange={(e) => setBillingDetails(prev => ({
                      ...prev,
                      address: { ...prev.address, state: e.target.value }
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input
                    id="zip"
                    placeholder="10001"
                    value={billingDetails.address.postal_code}
                    onChange={(e) => setBillingDetails(prev => ({
                      ...prev,
                      address: { ...prev.address, postal_code: e.target.value }
                    }))}
                  />
                </div>
              </div>

              {/* Save Card Option */}
              {allowSaveCard && (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="saveCard"
                    checked={saveCard}
                    onCheckedChange={(checked) => setSaveCard(checked === true)}
                  />
                  <Label htmlFor="saveCard" className="text-sm">
                    Save this card for future payments
                  </Label>
                </div>
              )}
            </>
          )}

          {/* Payment Summary */}
          <div className="bg-muted p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="font-medium">Total Amount</span>
              <span className="text-lg font-bold">
                ${displayAmount.toFixed(2)} {displayCurrency.toUpperCase()}
              </span>
            </div>
            {description && (
              <p className="text-sm text-muted-foreground mt-1">{description}</p>
            )}
          </div>

          {/* Security Notice */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield className="h-4 w-4" />
            <span>Your payment information is secure and encrypted</span>
            <Lock className="h-4 w-4 ml-auto" />
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={!stripe || isProcessing || !clientSecret}
            className="w-full"
            size="lg"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Processing Payment...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4 mr-2" />
                Pay ${displayAmount.toFixed(2)}
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
