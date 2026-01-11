import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Generic error codes - no internal details exposed
const ERROR_CODES = {
  INVALID_REQUEST: { code: 'V001', message: 'Invalid request' },
  VERIFICATION_FAILED: { code: 'V002', message: 'Payment verification failed' },
  PROVIDER_ERROR: { code: 'V003', message: 'Unable to verify payment' },
} as const;

serve(async (req) => {
  // Handle preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }
  
  try {
    const { paymentId, provider = "stripe" } = await req.json();
    
    if (!paymentId) {
      console.error("Missing paymentId in request");
      return new Response(
        JSON.stringify({ error: ERROR_CODES.INVALID_REQUEST.message, errorCode: ERROR_CODES.INVALID_REQUEST.code }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    // Initialize Supabase admin client to bypass RLS
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
      { auth: { persistSession: false } }
    );
    
    let paymentDetails;
    
    // Verify with Stripe
    if (provider === "stripe") {
      const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
        httpClient: Stripe.createFetchHttpClient(),
      });
      
      // Get payment intent details
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentId);
      
      paymentDetails = {
        id: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount / 100, // Convert from cents
        currency: paymentIntent.currency,
        // Only include safe metadata fields
        reservationId: paymentIntent.metadata?.reservation_id,
      };
    }
    // Verify with Paystack
    else if (provider === "paystack") {
      // For demo purposes only, simulate a Paystack response
      // In a real implementation, we would verify with the Paystack API
      
      paymentDetails = {
        id: paymentId,
        status: "success",
        amount: 1000, // Demo amount
        currency: "ngn",
        reference: paymentId,
      };
    } else {
      console.error("Unsupported provider:", provider);
      return new Response(
        JSON.stringify({ error: ERROR_CODES.PROVIDER_ERROR.message, errorCode: ERROR_CODES.PROVIDER_ERROR.code }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
      );
    }
    
    return new Response(JSON.stringify({ 
      payment: paymentDetails,
      success: paymentDetails.status === "succeeded" || paymentDetails.status === "success",
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
    
  } catch (error) {
    console.error("Error verifying payment:", error);
    
    return new Response(
      JSON.stringify({ error: ERROR_CODES.VERIFICATION_FAILED.message, errorCode: ERROR_CODES.VERIFICATION_FAILED.code }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});