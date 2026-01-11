import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.31.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  httpClient: Stripe.createFetchHttpClient(),
});

const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Generic error codes - no internal details exposed
const ERROR_CODES = {
  INVALID_REQUEST: { code: 'C001', message: 'Invalid request' },
  PROCESSING_FAILED: { code: 'C002', message: 'Payment processing failed' },
} as const;

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
      status: 204,
    });
  }
  
  try {
    const { paymentIntentId } = await req.json();
    
    if (!paymentIntentId) {
      console.error("Missing paymentIntentId in request");
      return new Response(
        JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
        { 
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400 
        }
      );
    }
    
    // Retrieve the payment intent
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    
    // Only return safe, non-sensitive information
    return new Response(
      JSON.stringify({ 
        success: paymentIntent.status === 'succeeded',
        paymentIntent: {
          id: paymentIntent.id,
          status: paymentIntent.status,
          amount: paymentIntent.amount / 100, // Convert from cents
          // Only include reservation_id from metadata, nothing else
          reservationId: paymentIntent.metadata?.reservation_id
        }
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error completing payment:", error);
    
    return new Response(
      JSON.stringify({ error: ERROR_CODES.PROCESSING_FAILED.message, errorCode: ERROR_CODES.PROCESSING_FAILED.code }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});