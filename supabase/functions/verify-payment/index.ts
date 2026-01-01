
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders, status: 204 });
  }
  
  try {
    const { paymentId, provider = "stripe" } = await req.json();
    
    if (!paymentId) {
      throw new Error("Payment ID is required");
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
        metadata: paymentIntent.metadata,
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
        metadata: { type: "demo_payment" },
        reference: paymentId,
      };
      
      // In a real implementation, we would do something like:
      /*
      const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY") || "";
      const response = await fetch(`https://api.paystack.co/transaction/verify/${paymentId}`, {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        }
      });
      
      const paystackResponse = await response.json();
      if (paystackResponse.status) {
        const data = paystackResponse.data;
        paymentDetails = {
          id: data.reference,
          status: data.status === "success" ? "succeeded" : data.status,
          amount: data.amount / 100,
          currency: data.currency,
          metadata: data.metadata,
          reference: data.reference,
        };
      } else {
        throw new Error(paystackResponse.message || "Failed to verify Paystack payment");
      }
      */
    } else {
      throw new Error("Unsupported payment provider");
    }
    
    // Update payment status in database if needed
    // This is just for demonstration purposes
    
    return new Response(JSON.stringify({ 
      payment: paymentDetails,
      success: paymentDetails.status === "succeeded" || paymentDetails.status === "success",
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
    
  } catch (error) {
    console.error("Error verifying payment:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
