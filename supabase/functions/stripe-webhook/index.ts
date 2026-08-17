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

// payments.user_id is NOT NULL. Resolve the paying user from the intent
// metadata (customer_id, set by create-payment-intent) or, as a fallback,
// from the payment subject row (special_events.user_id / reservations.user_id).
const resolveUserId = async (supabase: any, metadata: Record<string, any>): Promise<string | null> => {
  if (metadata?.customer_id) return metadata.customer_id;

  const entityType = metadata?.entity_type === "special_event" ? "special_event" : "reservation";
  if (entityType === "special_event" && metadata?.special_event_id) {
    const { data, error } = await supabase
      .from("special_events")
      .select("user_id")
      .eq("id", metadata.special_event_id)
      .maybeSingle();
    if (data?.user_id && !error) return data.user_id;
    console.error(`Could not resolve user for special event ${metadata.special_event_id}:`, error);
  } else if (metadata?.reservation_id) {
    const { data, error } = await supabase
      .from("reservations")
      .select("user_id")
      .eq("id", metadata.reservation_id)
      .maybeSingle();
    if (data?.user_id && !error) return data.user_id;
    console.error(`Could not resolve user for reservation ${metadata.reservation_id}:`, error);
  }
  return null;
};

// PostgREST/Postgres error code 23505 = unique_violation. Used to detect
// duplicate inserts: already-recorded payments (provider_payment_intent_id
// UNIQUE) and already-processed webhook events (event_id PRIMARY KEY).
const isUniqueViolation = (error: any): boolean => {
  return !!error && (error.code === "23505" || /duplicate key value violates unique constraint/i.test(error.message || ""));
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

      // Idempotency - reserve the event id BEFORE processing so a crash cannot
      // cause reprocessing. A PK violation on insert means the event was already
      // processed (or is being processed) - skip it.
      const eventId = event.id;
      const eventType = event.type;
      const eventMetadata = event.data.object?.metadata || {};

      try {
        await supabaseAdmin.from("stripe_processed_events").insert({
          event_id: eventId,
          event_type: eventType,
          reservation_id: eventMetadata.reservation_id || null,
          metadata: {
            ...eventMetadata,
            processed_at: new Date().toISOString()
          }
        });
        console.log(`Event ${eventId} reserved for processing`);
      } catch (reserveError) {
        if (isUniqueViolation(reserveError)) {
          console.log(`Event ${eventId} already processed, skipping`);
          return new Response(JSON.stringify({ received: true, alreadyProcessed: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
        // Non-unique failure: log and continue processing (best effort), matching
        // the previous behavior of not failing the webhook on record failure.
        console.error(`Failed to reserve event ${eventId}:`, reserveError);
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
          let paymentRecordId: string | null = null;
          if (restaurantId) {
            const userId = await resolveUserId(supabaseAdmin, metadata);
            if (!userId) {
              // payments.user_id is NOT NULL - never insert a NULL user.
              console.warn(`Skipping payment insert for ${paymentIntent.id}: could not resolve user_id`);
            } else {
              const { data: insertedPayment, error: insertError } = await supabaseAdmin
                .from("payments")
                .insert({
                  provider_payment_intent_id: paymentIntent.id,
                  restaurant_id: restaurantId,
                  reservation_id: reservationId || null,
                  special_event_id: specialEventId || null,
                  user_id: userId,
                  amount: amount / 100, // Convert from cents to dollars
                  currency,
                  status: "succeeded",
                  provider: "stripe",
                  description: metadata.entity_type === "special_event" ? "special_event" : "reservation",
                  metadata: metadata,
                  completed_at: new Date().toISOString()
                })
                .select("id")
                .single();

              if (insertError) {
                if (isUniqueViolation(insertError)) {
                  // Race with the client's recordPayment insert (provider_payment_intent_id
                  // is UNIQUE): the payment is already recorded - treat as success.
                  console.log(`Payment ${paymentIntent.id} already recorded, skipping insert`);
                  const { data: existingPayment } = await supabaseAdmin
                    .from("payments")
                    .select("id")
                    .eq("provider_payment_intent_id", paymentIntent.id)
                    .maybeSingle();
                  paymentRecordId = existingPayment?.id || null;
                } else {
                  console.error(`Failed to record payment ${paymentIntent.id}:`, insertError);
                }
              } else {
                paymentRecordId = insertedPayment?.id || null;
              }
            }
          }

          // Audit log entry on success. payment_logs.payment_id is a UUID FK to
          // payments.id - use the payments row id, not the Stripe PI id.
          if (paymentRecordId) {
            const { error: logError } = await supabaseAdmin.from("payment_logs").insert({
              payment_id: paymentRecordId,
              event_type: "payment_intent.succeeded",
              event_data: {
                payment_intent_id: paymentIntent.id,
                amount: amount / 100,
                currency,
                reservation_id: reservationId,
                special_event_id: specialEventId,
                restaurant_id: restaurantId,
              }
            });
            if (logError) console.error(`Failed to write payment log for ${paymentIntent.id}:`, logError);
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
            const userId = await resolveUserId(supabaseAdmin, metadata);
            if (!userId) {
              // payments.user_id is NOT NULL - never insert a NULL user.
              console.warn(`Skipping failed-payment insert for ${failedPayment.id}: could not resolve user_id`);
            } else {
              const { error: insertError } = await supabaseAdmin.from("payments").insert({
                provider_payment_intent_id: failedPayment.id,
                restaurant_id: restaurantId,
                reservation_id: reservationId || null,
                special_event_id: specialEventId || null,
                user_id: userId,
                amount: failedPayment.amount / 100,
                currency: failedPayment.currency,
                status: "failed",
                provider: "stripe",
                description: entityType === "special_event" ? "special_event" : "reservation",
                metadata: metadata,
                failure_reason: failedPayment.last_payment_error?.message || "Payment failed"
              });
              if (insertError) {
                if (isUniqueViolation(insertError)) {
                  console.log(`Failed payment ${failedPayment.id} already recorded, skipping insert`);
                } else {
                  console.error(`Failed to record payment ${failedPayment.id}:`, insertError);
                }
              }
            }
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
            // Look up the original payment record so the refund links to it
            // (refunds.payment_id is a UUID FK; RLS requires the match).
            const { data: paymentRecord } = await supabaseAdmin
              .from("payments")
              .select("id")
              .eq("provider_payment_intent_id", paymentIntentId)
              .maybeSingle();

            // Insert refund record into refunds table
            const { error: refundError } = await supabaseAdmin.from("refunds").insert({
              payment_id: paymentRecord?.id || null,
              reservation_id: reservationId || null,
              amount: charge.amount_refunded / 100,
              reason: "customer_request",
              status: "succeeded", // refunds.status CHECK allows pending/processing/succeeded/failed/cancelled
              provider_refund_id: charge.refunds?.data[0]?.id,
              description: "Refund processed via Stripe webhook",
              metadata: {
                ...metadata,
                original_charge_id: charge.id,
                payment_intent_id: paymentIntentId
              }
            });
            if (refundError) {
              console.error(`Failed to record refund for ${paymentIntentId}:`, refundError);
            }

            // Also update the original payment status if found
            const { error: updateError } = await supabaseAdmin.from("payments").update({
              status: "refunded"
            }).eq("provider_payment_intent_id", paymentIntentId);
            if (updateError) console.error(`Failed to mark payment ${paymentIntentId} as refunded:`, updateError);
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
