import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { paymentApi } from "../payment";

/**
 * Restaurant payment operations
 */
export const restaurantPaymentApi = {
  // Process a reservation payment
  processReservationPayment: async (
    reservationId: string,
    amount: number,
    currency: string = "usd"
  ) => {
    try {
      // Get reservation details to include in metadata
      const { data: reservation, error: reservationError } = await supabase
        .from("reservations")
        .select("*")
        .eq("id", reservationId)
        .single();

      if (reservationError) throw reservationError;

      // Create payment intent with reservation metadata
      const paymentIntent = await paymentApi.createPaymentIntent(amount, currency, {
        reservation_id: reservationId,
        type: "reservation_payment",
      });

      if (!paymentIntent || !paymentIntent.clientSecret) {
        throw new Error("Failed to create payment intent");
      }

      // Update reservation with payment intent ID
      const { error: updateError } = await supabase
        .from("reservations")
        .update({ 
          payment_intent_id: paymentIntent.paymentIntentId,
          status: "payment_pending" 
        })
        .eq("id", reservationId);

      if (updateError) throw updateError;

      return paymentIntent;
    } catch (error) {
      console.error("Error processing reservation payment:", error);
      return handleApiError(error);
    }
  },

  // Confirm a payment was completed
  confirmReservationPayment: async (reservationId: string, paymentIntentId: string) => {
    try {
      // Verify payment completion with Stripe
      const paymentResult = await paymentApi.completePayment(paymentIntentId);

      if (!paymentResult || !paymentResult.success) {
        throw new Error("Payment verification failed");
      }

      // Update reservation status
      const { data, error } = await supabase
        .from("reservations")
        .update({ 
          status: "confirmed",
          payment_status: "paid",
          updated_at: new Date().toISOString()
        })
        .eq("id", reservationId)
        .select()
        .single();

      if (error) throw error;
      
      return data;
    } catch (error) {
      console.error("Error confirming reservation payment:", error);
      return handleApiError(error);
    }
  },

  // Create a demo payment (for admins only)
  createDemoPayment: async (amount: number, description: string) => {
    try {
      // Create a demo payment intent
      const paymentIntent = await paymentApi.createPaymentIntent(amount, "usd", {
        type: "demo_payment",
        description
      });

      if (!paymentIntent || !paymentIntent.clientSecret) {
        throw new Error("Failed to create demo payment intent");
      }

      return paymentIntent;
    } catch (error) {
      console.error("Error creating demo payment:", error);
      return handleApiError(error);
    }
  },
  
  // Create a memo payment (for admins only)
  createMemoPayment: async (amount: number, description: string, memo: string) => {
    try {
      // Create a memo payment intent with additional memo data
      const paymentIntent = await paymentApi.createPaymentIntent(amount, "usd", {
        type: "memo_payment",
        description,
        memo
      });

      if (!paymentIntent || !paymentIntent.clientSecret) {
        throw new Error("Failed to create memo payment intent");
      }
      
      // Store the memo payment in the database for reference
      // This would be implemented in a real application
      
      return paymentIntent;
    } catch (error) {
      console.error("Error creating memo payment:", error);
      return handleApiError(error);
    }
  }
};
