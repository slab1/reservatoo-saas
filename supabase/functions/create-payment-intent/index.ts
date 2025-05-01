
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
    const { amount, currency = "usd", metadata = {}, provider = "stripe" } = await req.json();
    
    // Initialize Supabase admin client to bypass RLS
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
      { auth: { persistSession: false } }
    );
    
    let paymentDetails;
    
    // Process with Stripe
    if (provider === "stripe") {
      const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
        httpClient: Stripe.createFetchHttpClient(),
      });
      
      // Create a payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        metadata,
        automatic_payment_methods: {
          enabled: true,
        },
      });
      
      paymentDetails = {
        paymentIntentId: paymentIntent.id,
        clientSecret: paymentIntent.client_secret,
        url: `https://dashboard.stripe.com/test/payments/${paymentIntent.id}`,
      };
    } 
    // Process with Paystack
    else if (provider === "paystack") {
      // For demo purposes only, simulate a Paystack response
      // In a real implementation, we would call the Paystack API here
      
      const paystackTxRef = `PAYSTACK-${Date.now()}`;
      
      paymentDetails = {
        paymentIntentId: paystackTxRef, 
        reference: paystackTxRef,
        accessCode: "demo_access_code",
        url: `https://checkout.paystack.com/demo_access_code`,
      };
      
      // In a real implementation, we would do something like:
      /*
      const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY") || "";
      const response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          amount: amount * 100, // Paystack also uses smallest currency unit
          email: metadata.email || "customer@example.com",
          reference: `DEMO-${Date.now()}`,
          metadata
        })
      });
      
      const paystackResponse = await response.json();
      paymentDetails = {
        paymentIntentId: paystackResponse.data.reference,
        reference: paystackResponse.data.reference,
        accessCode: paystackResponse.data.access_code,
        url: paystackResponse.data.authorization_url,
      };
      */
    } else {
      throw new Error("Unsupported payment provider");
    }
    
    // Record this transaction in the database
    if (metadata.type === "demo_payment" || metadata.type === "memo_payment") {
      // For demo/memo payments, record them in a demo_transactions table
      // This is just for demonstration purposes
      
      // In a real implementation, we would do something like:
      /*
      await supabaseAdmin.from("demo_transactions").insert({
        payment_id: paymentDetails.paymentIntentId,
        amount,
        currency,
        provider,
        metadata,
        created_at: new Date().toISOString(),
        status: "pending"
      });
      */
    }
    
    return new Response(JSON.stringify(paymentDetails), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
    
  } catch (error) {
    console.error("Error creating payment intent:", error);
    
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
