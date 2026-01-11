import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  httpClient: Stripe.createFetchHttpClient(),
});

// Get the Stripe webhook signing secret from the environment
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";

// Initialize Supabase with the service role key to bypass RLS
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") || "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
  { auth: { persistSession: false } }
);

// Helper to extract restaurant ID from metadata
const getRestaurantIdFromMetadata = (metadata: Record<string, unknown>) => {
  if (metadata?.restaurant_id) return metadata.restaurant_id;
  if (metadata?.reservation_id) {
    // In a real implementation, you would look up the restaurant ID from the reservation ID
    return "restaurant-lookup-needed";
  }
  return null;
};

serve(async (req) => {
  try {
    if (req.method === "POST") {
      const body = await req.text();
      const signature = req.headers.get("stripe-signature");

      if (!signature) {
        return new Response("No signature provided", { status: 400 });
      }

      // Verify the webhook signature
      let event;
      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      } catch (err) {
        console.error(`Webhook signature verification failed: ${err}`);
        const errMessage = err instanceof Error ? err.message : 'Unknown error';
        return new Response(`Webhook Error: ${errMessage}`, { status: 400 });
      }

      // Handle different event types
      switch (event.type) {
        case "payment_intent.succeeded": {
          const paymentIntent = event.data.object as Stripe.PaymentIntent;
          console.log(`PaymentIntent succeeded: ${paymentIntent.id}`);
          
          // Record the successful payment in the database
          const metadata = paymentIntent.metadata || {};
          const restaurantId = getRestaurantIdFromMetadata(metadata);
          const reservationId = metadata.reservation_id;
          const amount = paymentIntent.amount;
          const currency = paymentIntent.currency;

          // Record payment in the payments table
          if (restaurantId) {
            await supabaseAdmin.from("payments").insert({
              provider_payment_intent_id: paymentIntent.id,
              restaurant_id: restaurantId,
              reservation_id: reservationId || null,
              customer_id: metadata.customer_id || null,
              amount: amount / 100, // Convert from cents to dollars
              currency,
              status: "completed",
              provider: "stripe",
              description: metadata.type || "reservation",
              metadata: metadata
            });
          }
          
          // If this is for a reservation, update the reservation status
          if (reservationId) {
            await supabaseAdmin.from("reservations").update({
              status: "confirmed",
              payment_status: "paid",
              updated_at: new Date().toISOString()
            }).eq("id", reservationId);
          }
          break;
        }
          
        case "payment_intent.payment_failed": {
          const failedPayment = event.data.object;
          console.log(`Payment failed: ${failedPayment.id}`);
          
          // Record the failed payment
          const metadata = failedPayment.metadata || {};
          const restaurantId = getRestaurantIdFromMetadata(metadata);
          const reservationId = metadata.reservation_id;
          
          // Record failed payment
          if (restaurantId) {
            await supabaseAdmin.from("payments").insert({
              payment_intent_id: failedPayment.id,
              restaurant_id: restaurantId,
              reservation_id: reservationId || null,
              amount: failedPayment.amount / 100,
              currency: failedPayment.currency,
              status: "failed",
              type: metadata.type || "reservation",
              metadata: metadata,
              error_message: failedPayment.last_payment_error?.message || "Payment failed"
            });
          }
          
          // Update reservation if needed
          if (reservationId) {
            await supabaseAdmin.from("reservations").update({
              payment_status: "failed",
              updated_at: new Date().toISOString()
            }).eq("id", reservationId);
          }
          break;
        }
          
        case "charge.refunded": {
          const charge = event.data.object;
          console.log(`Charge refunded: ${charge.id}`);
          
          // Record the refund in the transactions table
          const paymentIntentId = charge.payment_intent;
          
          // Get the payment intent to extract metadata
          const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
          const metadata = paymentIntent.metadata || {};
          const restaurantId = getRestaurantIdFromMetadata(metadata);
          const reservationId = metadata.reservation_id;
          
          if (restaurantId) {
            // Insert refund record into refunds table
            await supabaseAdmin.from("refunds").insert({
              payment_id: null, // Would need to look up the original payment
              reservation_id: reservationId || null,
              amount: charge.amount_refunded / 100,
              reason: "customer_request",
              status: "completed",
              provider_refund_id: charge.refunds.data[0]?.id,
              description: "Refund processed via Stripe webhook",
              metadata: {
                ...metadata,
                original_charge_id: charge.id,
                payment_intent_id: paymentIntentId
              }
            });
          }
          
          // Update reservation if needed
          if (reservationId) {
            await supabaseAdmin.from("reservations").update({
              payment_status: "refunded",
              updated_at: new Date().toISOString()
            }).eq("id", reservationId);
          }
          break;
        }
        
        // Add more event types as needed
        
        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      // Return a 200 response to acknowledge receipt of the event
      return new Response(JSON.stringify({ received: true }), { 
        status: 200,
        headers: { "Content-Type": "application/json" } 
      });
    } else {
      return new Response("Method not allowed", { status: 405 });
    }
  } catch (error) {
    console.error(`Error processing webhook: ${error}`);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(`Webhook Error: ${errorMessage}`, { status: 500 });
  }
});
