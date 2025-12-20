import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import Stripe from 'https://esm.sh/stripe@13.0.0'

// Deno global is available in Supabase Edge Functions
declare const Deno: any;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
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
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Initialize Stripe
    const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
      apiVersion: '2023-10-16',
    })

    // Parse request body
    const { amount, currency = 'usd', reservation_id, restaurant_id, description } = await req.json()

    // Validate required fields
    if (!amount || amount <= 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid amount' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (!reservation_id || !restaurant_id) {
      return new Response(
        JSON.stringify({ error: 'Reservation ID and Restaurant ID are required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Verify the reservation belongs to the user and is in the correct state
    const { data: reservation, error: reservationError } = await supabaseClient
      .from('reservations')
      .select('id, status, restaurant_id')
      .eq('id', reservation_id)
      .eq('customer_id', user.id)
      .single()

    if (reservationError || !reservation) {
      return new Response(
        JSON.stringify({ error: 'Reservation not found or access denied' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    if (reservation.status !== 'pending') {
      return new Response(
        JSON.stringify({ error: 'Reservation is not in a payable state' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Get payment settings for the restaurant
    const { data: paymentSettings, error: settingsError } = await supabaseClient
      .from('payment_settings')
      .select('*')
      .eq('restaurant_id', restaurant_id)
      .single()

    if (settingsError || !paymentSettings?.is_enabled) {
      return new Response(
        JSON.stringify({ error: 'Payments not enabled for this restaurant' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check minimum order amount
    if (paymentSettings.minimum_order_amount && amount < paymentSettings.minimum_order_amount) {
      return new Response(
        JSON.stringify({ error: `Minimum order amount is $${paymentSettings.minimum_order_amount}` }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Check maximum order amount
    if (paymentSettings.maximum_order_amount && amount > paymentSettings.maximum_order_amount) {
      return new Response(
        JSON.stringify({ error: `Maximum order amount is $${paymentSettings.maximum_order_amount}` }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Calculate deposit if required
    let paymentAmount = amount;
    let isDeposit = false;

    if (paymentSettings.requires_deposit) {
      if (paymentSettings.deposit_percentage > 0) {
        paymentAmount = Math.round(amount * (paymentSettings.deposit_percentage / 100) * 100) / 100;
      } else if (paymentSettings.deposit_amount > 0) {
        paymentAmount = Math.min(paymentSettings.deposit_amount, amount);
      }
      isDeposit = true;
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(paymentAmount * 100), // Convert to cents
      currency: currency,
        metadata: {
          reservation_id: reservation_id,
          restaurant_id: restaurant_id,
          customer_id: user.id,
          is_deposit: isDeposit.toString(),
          full_amount: amount.toString()
        },
      description: description || `Reservation payment - ${reservation_id.slice(0, 8)}`,
      automatic_payment_methods: {
        enabled: true,
      },
      setup_future_usage: 'off_session', // Allow saving cards
    });

    // Log the payment intent creation
    await supabaseClient
      .from('payment_logs')
      .insert({
        payment_id: paymentIntent.id,
        event_type: 'payment_intent_created',
        event_data: {
          amount: paymentAmount,
          currency,
          reservation_id,
          restaurant_id,
          is_deposit: isDeposit
        },
        ip_address: req.headers.get('CF-Connecting-IP') || req.headers.get('X-Forwarded-For'),
        user_agent: req.headers.get('User-Agent')
      });

    return new Response(
      JSON.stringify({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: paymentAmount,
        currency,
        isDeposit,
        fullAmount: amount
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error creating payment intent:', error);

    return new Response(
      JSON.stringify({ error: 'Failed to create payment intent' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})
