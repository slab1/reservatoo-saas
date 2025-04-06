
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";

export const paymentApi = {
  // Create a payment intent for the user
  createPaymentIntent: async (
    amount: number,
    currency: string = "usd",
    metadata: Record<string, string | number | boolean> = {}
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke(
        "create-payment-intent",
        {
          body: { amount, currency, metadata },
        }
      );

      if (error) throw error;
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  // Complete a payment
  completePayment: async (paymentIntentId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke(
        "complete-payment",
        {
          body: { paymentIntentId },
        }
      );

      if (error) throw error;
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  // Get payment history for a user
  getPaymentHistory: async (userId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke(
        "get-payment-history",
        {
          body: { userId },
        }
      );

      if (error) throw error;
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};
