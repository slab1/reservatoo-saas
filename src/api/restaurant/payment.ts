
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";

interface RevenueAnalytics {
  totalRevenue: number;
  reservationRevenue: number;
  averageTransaction: number;
  transactionCount: number;
  refunds: number;
  dailyRevenue: { name: string; value: number }[];
  monthlyRevenue: { name: string; value: number }[];
  transactionsByType: { name: string; value: number }[];
}

interface Transaction {
  id: string;
  amount: number;
  date: string;
  status: "completed" | "pending" | "failed";
  type: "reservation" | "deposit" | "refund";
  customer: string;
}

export const restaurantPaymentApi = {
  getRevenueAnalytics: async (restaurantId: string, period: string): Promise<RevenueAnalytics | null> => {
    try {
      // Mock data for now - in real implementation, this would query actual payment data
      const mockData: RevenueAnalytics = {
        totalRevenue: 15420.50,
        reservationRevenue: 12336.40,
        averageTransaction: 65.25,
        transactionCount: 236,
        refunds: 485.60,
        dailyRevenue: [
          { name: "Mon", value: 1200 },
          { name: "Tue", value: 1800 },
          { name: "Wed", value: 2200 },
          { name: "Thu", value: 1900 },
          { name: "Fri", value: 2800 },
          { name: "Sat", value: 3200 },
          { name: "Sun", value: 2300 },
        ],
        monthlyRevenue: [
          { name: "Jan", value: 12000 },
          { name: "Feb", value: 15000 },
          { name: "Mar", value: 18000 },
        ],
        transactionsByType: [
          { name: "Reservations", value: 180 },
          { name: "Deposits", value: 45 },
          { name: "Refunds", value: 11 },
        ]
      };
      
      return mockData;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  getTransactionHistory: async (
    restaurantId: string,
    startDate?: string,
    endDate?: string,
    status?: string,
    type?: string
  ): Promise<Transaction[]> => {
    try {
      // Mock data for now
      const mockTransactions: Transaction[] = [
        {
          id: "txn_001",
          amount: 85.50,
          date: new Date().toISOString(),
          status: "completed",
          type: "reservation",
          customer: "John Doe"
        },
        {
          id: "txn_002",
          amount: -25.00,
          date: new Date(Date.now() - 86400000).toISOString(),
          status: "completed",
          type: "refund",
          customer: "Jane Smith"
        }
      ];
      
      return mockTransactions;
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  exportTransactionReport: async (
    restaurantId: string,
    format: "csv" | "pdf" | "excel",
    filters?: {
      startDate?: string;
      endDate?: string;
      types?: string[];
      statuses?: string[];
    }
  ): Promise<{ success: boolean; downloadUrl?: string; message: string }> => {
    try {
      // Mock implementation
      return {
        success: true,
        downloadUrl: "/mock-download-url",
        message: "Report exported successfully"
      };
    } catch (error) {
      handleApiError(error);
      return {
        success: false,
        message: "Failed to export report"
      };
    }
  }
};
