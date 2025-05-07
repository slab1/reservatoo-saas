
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

  // Get restaurant revenue analytics
  getRevenueAnalytics: async (restaurantId: string, period: string = "7d") => {
    try {
      // In a real implementation, this would call the revenue metrics API
      console.log(`Fetching revenue analytics for restaurant: ${restaurantId}, period: ${period}`);
      
      // For demo purposes, simulate API call with mock data
      return {
        totalRevenue: 4385.75,
        reservationRevenue: 2850.00,
        averageTransaction: 146.19,
        transactionCount: 30,
        refunds: 175.00,
        dailyRevenue: [
          { name: "Mon", value: 580 },
          { name: "Tue", value: 420 },
          { name: "Wed", value: 650 },
          { name: "Thu", value: 700 },
          { name: "Fri", value: 980 },
          { name: "Sat", value: 1100 },
          { name: "Sun", value: 950 },
        ],
        monthlyRevenue: [
          { name: "Jan", value: 12000 },
          { name: "Feb", value: 14000 },
          { name: "Mar", value: 18500 },
          { name: "Apr", value: 17000 },
          { name: "May", value: 19800 },
          { name: "Jun", value: 22500 },
        ],
        transactionsByType: [
          { name: "Reservations", value: 65 },
          { name: "Deposits", value: 20 },
          { name: "Refunds", value: 15 },
        ]
      };
    } catch (error) {
      console.error("Error getting revenue analytics:", error);
      return handleApiError(error);
    }
  },
  
  // Get transaction history
  getTransactionHistory: async (
    restaurantId: string, 
    startDate?: string,
    endDate?: string,
    status?: string,
    type?: string
  ) => {
    try {
      // In a real implementation, this would call the transaction history API
      console.log(`Fetching transaction history for restaurant: ${restaurantId}`);
      console.log(`Filters - Start: ${startDate}, End: ${endDate}, Status: ${status}, Type: ${type}`);
      
      // Simulate API call with mock data
      // For demo purposes, returning mock transactions
      return [
        {
          id: "TX12345",
          amount: 125.00,
          date: "2025-04-05T19:30:00",
          status: "completed",
          type: "reservation",
          customer: "John Smith"
        },
        {
          id: "TX12346",
          amount: 95.50,
          date: "2025-04-05T18:15:00",
          status: "completed",
          type: "reservation",
          customer: "Maria Garcia"
        },
        {
          id: "TX12347",
          amount: 75.00,
          date: "2025-04-04T20:00:00",
          status: "completed",
          type: "deposit",
          customer: "Robert Johnson"
        },
        {
          id: "TX12348",
          amount: -50.00,
          date: "2025-04-03T14:25:00",
          status: "completed",
          type: "refund",
          customer: "Emily Wong"
        },
        {
          id: "TX12349",
          amount: 200.00,
          date: "2025-04-02T19:00:00",
          status: "completed",
          type: "reservation",
          customer: "David Miller"
        },
        {
          id: "TX12350",
          amount: 115.25,
          date: "2025-04-01T17:30:00",
          status: "pending",
          type: "reservation",
          customer: "Sarah Johnson"
        },
      ];
    } catch (error) {
      console.error("Error getting transaction history:", error);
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
  },
  
  // Export transaction report
  exportTransactionReport: async (
    restaurantId: string,
    format: "csv" | "pdf" | "excel" = "csv",
    filters: {
      startDate?: string;
      endDate?: string;
      types?: string[];
      statuses?: string[];
    } = {}
  ) => {
    try {
      // This would call an API endpoint to generate and return a report
      console.log(`Exporting ${format} report for restaurant: ${restaurantId}`);
      console.log(`Filters:`, filters);
      
      // In a real implementation, this would return a download URL or blob
      return {
        success: true,
        downloadUrl: `https://example.com/reports/${restaurantId}_${Date.now()}.${format}`,
        message: `Your ${format.toUpperCase()} report has been generated.`
      };
    } catch (error) {
      console.error(`Error exporting ${format} report:`, error);
      return handleApiError(error);
    }
  }
};
