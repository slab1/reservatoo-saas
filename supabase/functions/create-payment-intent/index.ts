import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@13.0.0'

// Deno global is available in Supabase Edge Functions
declare const Deno: any;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Generic error codes for client responses (no internal details exposed)
const ERROR_CODES = {
  UNAUTHORIZED: { code: 'E001', message: 'Authentication required' },
  INVALID_REQUEST: { code: 'E002', message: 'Invalid request parameters' },
  RESOURCE_NOT_FOUND: { code: 'E003', message: 'Resource not found' },
  PAYMENT_NOT_AVAILABLE: { code: 'E004', message: 'Payment not available' },
  AMOUNT_OUT_OF_RANGE: { code: 'E005', message: 'Amount out of acceptable range' },
  PROCESSING_ERROR: { code: 'E006', message: 'Payment processing failed' },
  PAYMENT_ALREADY_COMPLETED: { code: 'E007', message: 'Payment already completed' },
} as const;

// Currencies the server will accept for charges. Client-provided currency is
// ignored: the server default (payment_settings.currency) wins.
const ALLOWED_CURRENCIES = ['usd'] as const;

const sanitizeCurrency = (value: string | undefined): string => {
  const normalized = (value || 'usd').toLowerCase();
  return (ALLOWED_CURRENCIES as readonly string[]).includes(normalized) ? normalized : 'usd';
};

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Get the current user
    const {
      data: { user },
    } = await supabaseClient.auth.getUser()

    if (!user) {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.UNAUTHORIZED.message, errorCode: ERROR_CODES.UNAUTHORIZED.code }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Service-role client for idempotency checks and audit logging (bypasses RLS)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Initialize Stripe
    const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeSecretKey) {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.PROCESSING_ERROR.message, errorCode: ERROR_CODES.PROCESSING_ERROR.code }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2023-10-16',
    })

    // Parse request body
    let body: { reservation_id?: string; special_event_id?: string; restaurant_id?: string; currency?: string }
    try {
      body = await req.json()
    } catch {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }
    const { reservation_id, special_event_id, restaurant_id, currency: clientCurrency } = body

    // Validate required fields
    if ((!reservation_id && !special_event_id) || !restaurant_id) {
      console.error('Missing required fields: reservation_id/special_event_id or restaurant_id');
      return new Response(
        JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // The payment subject: either a reservation or a special event.
    // We resolve it first, then compute the amount server-side below.
    let subject: any = null;
    let subjectType: 'reservation' | 'special_event' = 'reservation';
    if (special_event_id) {
      subjectType = 'special_event';
    }

    if (subjectType === 'reservation') {
      // Verify the reservation belongs to the user and is in the correct state
      // Also fetch guest_count and restaurant details for price calculation
      const { data: reservation, error: reservationError } = await supabaseClient
        .from('reservations')
        .select('id, status, restaurant_id, guest_count, special_requests')
        .eq('id', reservation_id)
        .eq('user_id', user.id)
        .single()

      if (reservationError || !reservation) {
        console.error('Reservation not found or access denied:', reservationError);
        return new Response(
          JSON.stringify({ error: ERROR_CODES.RESOURCE_NOT_FOUND.message, errorCode: ERROR_CODES.RESOURCE_NOT_FOUND.code }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }

      if (reservation.status !== 'pending') {
        console.error('Reservation not in payable state:', reservation.status);
        return new Response(
          JSON.stringify({ error: ERROR_CODES.PAYMENT_NOT_AVAILABLE.message, errorCode: ERROR_CODES.PAYMENT_NOT_AVAILABLE.code }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }
      subject = reservation;
    } else {
      // Special event: verify ownership + restaurant and user-assigned price.
      const { data: event, error: eventError } = await supabaseClient
        .from('special_events')
        .select('id, restaurant_id, user_id, status, payment_status, guest_count, quote_estimate, deposit_amount')
        .eq('id', special_event_id)
        .eq('user_id', user.id)
        .single()

      if (eventError || !event) {
        console.error('Special event not found or access denied:', eventError);
        return new Response(
          JSON.stringify({ error: ERROR_CODES.RESOURCE_NOT_FOUND.message, errorCode: ERROR_CODES.RESOURCE_NOT_FOUND.code }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }

      if (event.status !== 'pending') {
        console.error('Special event not in payable state:', event.status);
        return new Response(
          JSON.stringify({ error: ERROR_CODES.PAYMENT_NOT_AVAILABLE.message, errorCode: ERROR_CODES.PAYMENT_NOT_AVAILABLE.code }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }

      // A $0 deposit means no payment is required: return success so the
      // client confirms the booking directly without a charge.
      const deposit = parseFloat(event.deposit_amount);
      if (!(deposit > 0)) {
        console.log('Special event has no deposit required, skipping payment:', special_event_id);
        return new Response(
          JSON.stringify({
            requiresPayment: false,
            amount: 0,
            currency: sanitizeCurrency(clientCurrency),
            isDeposit: false,
            fullAmount: 0,
            specialEventId: special_event_id,
          }),
          {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }
      subject = event;
    }

    // Idempotency: reject creating a new intent when a SUCCEEDED payment already
    // exists for the same subject (reservation or special event). The client
    // routes to confirmation instead of charging again.
    const subjectId = subjectType === 'special_event' ? special_event_id : reservation_id;
    const subjectColumn = subjectType === 'special_event' ? 'special_event_id' : 'reservation_id';
    const { data: existingPayment, error: existingPaymentError } = await supabaseAdmin
      .from('payments')
      .select('id')
      .eq('status', 'succeeded')
      .eq(subjectColumn, subjectId)
      .limit(1)
      .maybeSingle();

    if (existingPaymentError) {
      // Fail open on check errors (log only) so a schema hiccup never blocks
      // legitimate payments; the webhook's unique constraint is the backstop.
      console.error('Failed to check for existing payment:', existingPaymentError);
    } else if (existingPayment) {
      console.log('Payment already completed for subject, rejecting new intent:', subjectId);
      return new Response(
        JSON.stringify({ error: ERROR_CODES.PAYMENT_ALREADY_COMPLETED.message, errorCode: ERROR_CODES.PAYMENT_ALREADY_COMPLETED.code }),
        {
          status: 409,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get payment settings for the restaurant (includes pricing)
    const { data: paymentSettings, error: settingsError } = await supabaseClient
      .from('payment_settings')
      .select('*')
      .eq('restaurant_id', restaurant_id)
      .single()

    if (settingsError || !paymentSettings?.is_enabled) {
      console.error('Payments not enabled for restaurant:', settingsError);
      return new Response(
        JSON.stringify({ error: ERROR_CODES.PAYMENT_NOT_AVAILABLE.message, errorCode: ERROR_CODES.PAYMENT_NOT_AVAILABLE.code }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Server-side currency authority: ignore the client-provided currency and
    // use the restaurant's configured default (fallback 'usd').
    const currency = sanitizeCurrency(paymentSettings.currency);
    if (clientCurrency && clientCurrency.toLowerCase() !== currency) {
      console.warn(`Ignoring client currency '${clientCurrency}', using server default '${currency}'`);
    }

    // SERVER-SIDE PRICE CALCULATION - Never trust client-provided amounts
    // Calculate the required payment amount based on the payment subject
    const guestCount = subject.guest_count || 1;
    
    let calculatedAmount: number;
    if (subjectType === 'special_event') {
      // Special events carry a user-assigned deposit_amount (set at request time).
      // This is the amount that must be paid; it is the deposit for the event.
      calculatedAmount = parseFloat(subject.deposit_amount);
    } else {
      // Use deposit_amount as base price per person, or default to minimum_order_amount
      const pricePerPerson = paymentSettings.deposit_amount || paymentSettings.minimum_order_amount || 25;
      calculatedAmount = guestCount * pricePerPerson;

      // Apply minimum order amount
      if (paymentSettings.minimum_order_amount && calculatedAmount < paymentSettings.minimum_order_amount) {
        calculatedAmount = paymentSettings.minimum_order_amount;
      }

      // Apply maximum order amount
      if (paymentSettings.maximum_order_amount && calculatedAmount > paymentSettings.maximum_order_amount) {
        calculatedAmount = paymentSettings.maximum_order_amount;
      }
    }

    // Calculate deposit if required
    let paymentAmount = calculatedAmount;
    let isDeposit = false;

    if (subjectType === 'special_event') {
      // A special event deposit is a deposit by definition.
      isDeposit = true;
    } else if (paymentSettings.requires_deposit) {
      if (paymentSettings.deposit_percentage > 0) {
        paymentAmount = Math.round(calculatedAmount * (paymentSettings.deposit_percentage / 100) * 100) / 100;
      } else if (paymentSettings.deposit_amount > 0) {
        paymentAmount = Math.min(paymentSettings.deposit_amount, calculatedAmount);
      }
      isDeposit = true;
    }

    // Ensure amount is positive and reasonable. A $0 amount means no payment is
    // required: return success so the client can confirm the booking directly.
    if (paymentAmount <= 0) {
      console.log('Calculated amount is 0, skipping payment:', subjectId);
      return new Response(
        JSON.stringify({
          requiresPayment: false,
          amount: 0,
          currency,
          isDeposit: false,
          fullAmount: calculatedAmount,
          ...(subjectType === 'special_event'
            ? { specialEventId: special_event_id }
            : { reservationId: reservation_id }),
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Create Stripe payment intent with SERVER-CALCULATED amount
    const metadata: Record<string, string> = {
      entity_type: subjectType,
      restaurant_id: restaurant_id,
      customer_id: user.id, // kept as metadata key for Stripe, mapped to user_id on DB insert
      is_deposit: isDeposit.toString(),
      full_amount: calculatedAmount.toString(),
      guest_count: guestCount.toString()
    };
    if (subjectType === 'special_event') {
      metadata.special_event_id = special_event_id;
    } else {
      metadata.reservation_id = reservation_id;
    }

    const amountCents = Math.round(paymentAmount * 100); // Convert to cents
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: currency,
      metadata,
      description: `${subjectType === 'special_event' ? 'Special event' : 'Reservation'} payment - ${subjectId.slice(0, 8)}`,
      automatic_payment_methods: {
        enabled: true,
      },
      setup_future_usage: 'off_session',
    });

    // Log the payment intent creation (service role client). payment_logs.payment_id
    // is a UUID FK to payments.id — the Stripe PI id (pi_xxx) cannot go there, so
    // it is stored inside event_data instead.
    const { error: logError } = await supabaseAdmin
      .from('payment_logs')
      .insert({
        event_type: 'payment_intent_created',
        event_data: {
          payment_intent_id: paymentIntent.id,
          amount: paymentAmount,
          amount_cents: amountCents,
          currency,
          reservation_id: subjectType === 'reservation' ? reservation_id : null,
          special_event_id: subjectType === 'special_event' ? special_event_id : null,
          restaurant_id,
          is_deposit: isDeposit,
          guest_count: guestCount
        },
        ip_address: req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For'),
        user_agent: req.headers.get('User-Agent')
      });

    if (logError) {
      // The intent was already created; a failed audit log must not fail the response.
      console.error('Failed to log payment intent creation:', logError);
    }

    return new Response(
      JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: amountCents,
        currency,
        isDeposit,
        fullAmount: calculatedAmount
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error creating payment intent:', error);

    return new Response(
      JSON.stringify({ error: ERROR_CODES.PROCESSING_ERROR.message, errorCode: ERROR_CODES.PROCESSING_ERROR.code }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})