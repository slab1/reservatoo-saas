/**
 * Developer API
 * External API endpoints for third-party developers
 * Provides access to public data and functionality
 */

import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { errorTracker } from "@/utils/error-tracking";

export interface DeveloperApiKey {
  id: string;
  user_id: string;
  name: string;
  api_key: string;
  permissions: string[];
  rate_limit: number;
  usage_count: number;
  last_used: string;
  created_at: string;
  expires_at: string;
  is_active: boolean;
}

export interface ApiUsageLog {
  id: string;
  api_key_id: string;
  endpoint: string;
  method: string;
  status_code: number;
  request_time: string;
  response_time: number;
}

export interface DeveloperApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
  request_id: string;
}

export const developerApi = {
  /**
   * Get public restaurant listings (for developers)
   */
  getPublicRestaurants: async (limit = 20, offset = 0): Promise<DeveloperApiResponse<any[]>> => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          id,
          name,
          description,
          cuisine,
          rating,
          price,
          image_url,
          features,
          opening_hours,
          created_at
        `)
        .order("rating", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;

      return {
        success: true,
        data: data || [],
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'developer_api_get_restaurants' });
      return {
        success: false,
        error: 'Failed to fetch restaurants',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },

  /**
   * Get restaurant by ID (public data only)
   */
  getRestaurantById: async (restaurantId: string): Promise<DeveloperApiResponse<any>> => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          id,
          name,
          description,
          cuisine,
          rating,
          price,
          image_url,
          features,
          opening_hours,
          locations:restaurant_locations!restaurant_locations_restaurant_id_fkey (
            id,
            location_name,
            address,
            city,
            state,
            phone_number,
            coordinates
          )
        `)
        .eq("id", restaurantId)
        .single();

      if (error) throw error;
      if (!data) {
        return {
          success: false,
          error: 'Restaurant not found',
          timestamp: new Date().toISOString(),
          request_id: `req_${Date.now()}`
        };
      }

      return {
        success: true,
        data,
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'developer_api_get_restaurant' });
      return {
        success: false,
        error: 'Failed to fetch restaurant',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },

  /**
   * Search restaurants (public)
   */
  searchRestaurants: async (query: string, limit = 10): Promise<DeveloperApiResponse<any[]>> => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          id,
          name,
          description,
          cuisine,
          rating,
          price,
          image_url
        `)
        .or(`name.ilike.%${query}%,description.ilike.%${query}%,cuisine.ilike.%${query}%`)
        .limit(limit);

      if (error) throw error;

      return {
        success: true,
        data: data || [],
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'developer_api_search_restaurants' });
      return {
        success: false,
        error: 'Failed to search restaurants',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },

  /**
   * Get available tables for a restaurant (public availability)
   */
  getAvailableTables: async (restaurantId: string, date: string, partySize: number): Promise<DeveloperApiResponse<any[]>> => {
    try {
      const { data, error } = await supabase
        .from("tables")
        .select(`
          id,
          table_number,
          capacity,
          section,
          is_reserved
        `)
        .eq("restaurant_id", restaurantId)
        .gte("capacity", partySize)
        .order("capacity", { ascending: true });

      if (error) throw error;

      return {
        success: true,
        data: data || [],
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'developer_api_get_tables' });
      return {
        success: false,
        error: 'Failed to fetch available tables',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },

  /**
   * Get cuisine types (for filters)
   */
  getCuisineTypes: async (): Promise<DeveloperApiResponse<string[]>> => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("cuisine")
        .neq("cuisine", null);

      if (error) throw error;

      const cuisines = [...new Set((data || []).map((r: any) => r.cuisine).filter(Boolean))];

      return {
        success: true,
        data: cuisines,
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'developer_api_get_cuisines' });
      return {
        success: false,
        error: 'Failed to fetch cuisine types',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },

  /**
   * Get price ranges (for filters)
   */
  getPriceRanges: async (): Promise<DeveloperApiResponse<string[]>> => {
    try {
      const priceRanges = ["$", "$$", "$$$", "$$$$"];

      return {
        success: true,
        data: priceRanges,
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'developer_api_get_price_ranges' });
      return {
        success: false,
        error: 'Failed to fetch price ranges',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },

  /**
   * Health check endpoint for developers
   */
  healthCheck: async (): Promise<DeveloperApiResponse<{ status: string; timestamp: string }>> => {
    try {
      return {
        success: true,
        data: {
          status: 'healthy',
          timestamp: new Date().toISOString()
        },
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      return {
        success: false,
        error: 'Health check failed',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },

  /**
   * Get API statistics (for authenticated developers)
   */
  getApiStats: async (apiKey: string): Promise<DeveloperApiResponse<{
    totalRequests: number;
    todayRequests: number;
    rateLimit: number;
    remainingRequests: number;
  }>> => {
    try {
      // In a real implementation, this would validate the API key
      // and return actual usage statistics
      return {
        success: true,
        data: {
          totalRequests: 0,
          todayRequests: 0,
          rateLimit: 1000,
          remainingRequests: 1000
        },
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', { context: 'developer_api_get_stats' });
      return {
        success: false,
        error: 'Failed to fetch API statistics',
        timestamp: new Date().toISOString(),
        request_id: `req_${Date.now()}`
      };
    }
  },
};

export default developerApi;
