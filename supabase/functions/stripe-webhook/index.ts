import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";

if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is not configured");
}

const stripe = new Stripe(stripeSecretKey, {
  httpClient: Stripe.createFetchHttpClient(),
});

// Initialize Supabase with the service role key to bypass RLS
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") || "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
  { auth: { persistSession: false } }
);

// Helper to extract restaurant ID from metadata or lookup via reservation
const getRestaurantId = async (supabase: any, metadata: Record<string, any>) => {
  if (metadata?.restaurant_id) return metadata.restaurant_id;
  
  if (metadata?.reservation_id) {
    const { data, error } = await supabase
      .from("reservations")
      .select("restaurant_id")
      .eq("id", metadata.reservation_id)
      .single();
    
    if (data && !error) return data.restaurant_id;
    console.error(`Could not find restaurant for reservation ${metadata.reservation_id}:`, error);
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

      // Idempotency check - prevent duplicate processing of the same event
      const eventId = event.id;
      const eventType = event.type;
      
      // Check if this event has already been processed
      const { data: existingEvent, error: checkError } = await supabaseAdmin
        .from("stripe_processed_events")
        .select("event_id")
        .eq("event_id", eventId)
        .single();
      
      if (existingEvent && !checkError) {
        console.log(`Event ${eventId} already processed, skipping`);
        return new Response(JSON.stringify({ received: true, alreadyProcessed: true }), { 
          status: 200,
          headers: { "Content-Type": "application/json" } 
        });
      }

      // Handle different event types
      switch (event.type) {
        case "payment_intent.succeeded": {
          const paymentIntent = event.data.object as Stripe.PaymentIntent;
          console.log(`PaymentIntent succeeded: ${paymentIntent.id}`);
          
          // Record the successful payment in the database
          const metadata = paymentIntent.metadata || {};
          const entityType = metadata.entity_type === "special_event" ? "special_event" : "reservation";
          const reservationId = entityType === "reservation" ? metadata.reservation_id : null;
          const specialEventId = entityType === "special_event" ? metadata.special_event_id : null;
          const restaurantId = await getRestaurantId(supabaseAdmin, metadata);
          const amount = paymentIntent.amount;
          const currency = paymentIntent.currency;

          // Record payment in the payments table
          if (restaurantId) {
            await supabaseAdmin.from("payments").insert({
              provider_payment_intent_id: paymentIntent.id,
              restaurant_id: restaurantId,
              reservation_id: reservationId || null,
              special_event_id: specialEventId || null,
              user_id: metadata.customer_id || null,
              amount: amount / 100, // Convert from cents to dollars
              currency,
              status: "succeeded",
              provider: "stripe",
              description: metadata.entity_type === "special_event" ? "special_event" : "reservation",
              metadata: metadata,
              completed_at: new Date().toISOString()
            });
          }
          
          // Update the payment subject's status
          if (entityType === "special_event" && specialEventId) {
            await supabaseAdmin.from("special_events").update({
              status: "confirmed",
              payment_status: "deposit_paid",
              updated_at: new Date().toISOString()
            }).eq("id", specialEventId);
          } else if (reservationId) {
            await supabaseAdmin.from("reservations").update({
              status: "confirmed",
              payment_status: "paid",
              updated_at: new Date().toISOString()
            }).eq("id", reservationId);
          }
          break;
        }
          
        case "payment_intent.payment_failed": {
          const failedPayment = event.data.object as Stripe.PaymentIntent;
          console.log(`Payment failed: ${failedPayment.id}`);
          
          // Record the failed payment
          const metadata = failedPayment.metadata || {};
          const entityType = metadata.entity_type === "special_event" ? "special_event" : "reservation";
          const reservationId = entityType === "reservation" ? metadata.reservation_id : null;
          const specialEventId = entityType === "special_event" ? metadata.special_event_id : null;
          const restaurantId = await getRestaurantId(supabaseAdmin, metadata);
          
          // Record failed payment
          if (restaurantId) {
            await supabaseAdmin.from("payments").insert({
              provider_payment_intent_id: failedPayment.id,
              restaurant_id: restaurantId,
              reservation_id: reservationId || null,
              special_event_id: specialEventId || null,
              user_id: metadata.customer_id || null,
              amount: failedPayment.amount / 100,
              currency: failedPayment.currency,
              status: "failed",
              provider: "stripe",
              description: entityType === "special_event" ? "special_event" : "reservation",
              metadata: metadata,
              error_message: failedPayment.last_payment_error?.message || "Payment failed"
            });
          }
          
          // Update the payment subject if needed (payment_status only)
          if (entityType === "special_event" && specialEventId) {
            await supabaseAdmin.from("special_events").update({
              payment_status: "unpaid",
              updated_at: new Date().toISOString()
            }).eq("id", specialEventId);
          } else if (reservationId) {
            await supabaseAdmin.from("reservations").update({
              payment_status: "failed",
              updated_at: new Date().toISOString()
            }).eq("id", reservationId);
          }
          break;
        }
          
        case "charge.refunded": {
          const charge = event.data.object as Stripe.Charge;
          console.log(`Charge refunded: ${charge.id}`);
          
          // Record the refund in the transactions table
          const paymentIntentId = charge.payment_intent as string;
          
          // Get the payment intent to extract metadata
          const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
          const metadata = paymentIntent.metadata || {};
          const entityType = metadata.entity_type === "special_event" ? "special_event" : "reservation";
          const reservationId = entityType === "reservation" ? metadata.reservation_id : null;
          const specialEventId = entityType === "special_event" ? metadata.special_event_id : null;
          const restaurantId = await getRestaurantId(supabaseAdmin, metadata);
          
          if (restaurantId) {
            // Insert refund record into refunds table
            await supabaseAdmin.from("refunds").insert({
              payment_id: null, // Would need to look up the original payment record id
              reservation_id: reservationId || null,
              amount: charge.amount_refunded / 100,
              reason: "customer_request",
              status: "completed",
              provider_refund_id: charge.refunds?.data[0]?.id,
              description: "Refund processed via Stripe webhook",
              metadata: {
                ...metadata,
                original_charge_id: charge.id,
                payment_intent_id: paymentIntentId
              }
            });

            // Also update the original payment status if found
            await supabaseAdmin.from("payments").update({
              status: "refunded"
            }).eq("provider_payment_intent_id", paymentIntentId);
          }
          
          // Update the payment subject if needed
          if (entityType === "special_event" && specialEventId) {
            await supabaseAdmin.from("special_events").update({
              payment_status: "unpaid",
              updated_at: new Date().toISOString()
            }).eq("id", specialEventId);
          } else if (reservationId) {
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

      // Record the processed event for idempotency
      try {
        const metadata = event.data.object?.metadata || {};
        await supabaseAdmin.from("stripe_processed_events").insert({
          event_id: eventId,
          event_type: eventType,
          reservation_id: metadata.reservation_id || null,
          metadata: {
            ...metadata,
            processed_at: new Date().toISOString()
          }
        });
        console.log(`Event ${eventId} recorded as processed`);
      } catch (recordError) {
        console.error(`Failed to record processed event ${eventId}:`, recordError);
        // Don't fail the webhook response just because we couldn't record the event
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
