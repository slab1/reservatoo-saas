import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.31.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  httpClient: Stripe.createFetchHttpClient(),
});

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ERROR_CODES = {
  UNAUTHORIZED: { code: 'C000', message: 'Unauthorized' },
  INVALID_REQUEST: { code: 'C001', message: 'Invalid request' },
  PROCESSING_FAILED: { code: 'C002', message: 'Payment processing failed' },
} as const;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 405 }
    );
  }
  
  try {
    // Auth guard
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.UNAUTHORIZED.message, errorCode: ERROR_CODES.UNAUTHORIZED.code }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_ANON_KEY") || "",
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.UNAUTHORIZED.message, errorCode: ERROR_CODES.UNAUTHORIZED.code }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 401 }
      );
    }

    let body: { paymentIntentId?: string };
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    const { paymentIntentId } = body;
    
    if (!paymentIntentId) {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    let paymentIntent;
    try {
      paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    } catch (err) {
      // A missing/invalid payment intent id is a client error; provider or
      // network failures are server errors.
      const stripeErr = err as { type?: string; code?: string };
      if (stripeErr?.type === "StripeInvalidRequestError" || stripeErr?.code === "resource_missing") {
        return new Response(
          JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
        );
      }
      throw err;
    }

    // Verify payment belongs to authenticated user via service role
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
      { auth: { persistSession: false } }
    );

    const { data: payment } = await supabaseAdmin
      .from("payments")
      .select("user_id")
      .eq("provider_payment_intent_id", paymentIntentId)
      .single();

    if (payment && payment.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: ERROR_CODES.UNAUTHORIZED.message, errorCode: ERROR_CODES.UNAUTHORIZED.code }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 403 }
      );
    }
    
    return new Response(
      JSON.stringify({ 
        success: paymentIntent.status === 'succeeded',
        paymentIntent: {
          id: paymentIntent.id,
          status: paymentIntent.status,
          amount: paymentIntent.amount / 100,
          reservationId: paymentIntent.metadata?.reservation_id
        }
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    console.error("Error completing payment:", error);
    return new Response(
      JSON.stringify({ error: ERROR_CODES.PROCESSING_FAILED.message, errorCode: ERROR_CODES.PROCESSING_FAILED.code }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
