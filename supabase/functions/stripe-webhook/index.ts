
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Stripe } from "https://esm.sh/stripe@14.9.0?target=deno";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
  httpClient: Stripe.createFetchHttpClient(),
});

// Get the Stripe webhook signing secret from the environment
const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";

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
        return new Response(`Webhook Error: ${err.message}`, { status: 400 });
      }

      // Handle different event types
      switch (event.type) {
        case "payment_intent.succeeded":
          const paymentIntent = event.data.object;
          console.log(`PaymentIntent succeeded: ${paymentIntent.id}`);
          // Update database, send email, etc.
          break;
          
        case "payment_intent.payment_failed":
          const failedPayment = event.data.object;
          console.log(`Payment failed: ${failedPayment.id}`);
          // Handle failed payment
          break;
          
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
    return new Response(`Webhook Error: ${error.message}`, { status: 500 });
  }
});
