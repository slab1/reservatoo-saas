
import { supabase } from "../../integrations/supabase/client";
import { handleApiError } from "../utils";
import { Restaurant } from "../types";
import { errorTracker } from "@/utils/error-tracking";

// Type-safe supabase client for tables that may not exist yet
const db = supabase as any;

/**
 * Base restaurant operations
 */
export const restaurantBaseApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          *,
          locations:restaurant_locations!restaurant_locations_restaurant_id_fkey(*)
        `)
        .order("name");

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'get_all_restaurants'
        });
        return handleApiError(error);
      }

      return data || [];
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_all_restaurants_catch'
      });
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          *,
          locations:restaurant_locations!restaurant_locations_restaurant_id_fkey(*)
        `)
        .eq("id", id)
        .single();

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'get_restaurant_by_id',
          restaurantId: id
        });
        return handleApiError(error);
      }

      return data;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'get_restaurant_by_id_catch',
        restaurantId: id
      });
      return handleApiError(error);
    }
  },

  create: async (restaurantData: Omit<Restaurant, 'id' | 'created_at' | 'updated_at' | 'locations' | 'menuCategories' | 'gallery'>) => {
    try {
      const { data, error } = await (supabase as any)
        .from("restaurants")
        .insert([restaurantData as any])
        .select();

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'create_restaurant',
          restaurantName: restaurantData.name
        });
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'create_restaurant_catch',
        restaurantName: restaurantData.name
      });
      return handleApiError(error);
    }
  },

  update: async (id: string, restaurantData: Partial<Omit<Restaurant, 'id' | 'created_at' | 'updated_at' | 'locations' | 'menuCategories' | 'gallery'>>) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .update(restaurantData)
        .eq("id", id)
        .select();

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'update_restaurant',
          restaurantId: id
        });
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'update_restaurant_catch',
        restaurantId: id
      });
      return handleApiError(error);
    }
  },

  delete: async (id: string, reason?: string) => {
    try {
      // If a reason is provided, try to log the deletion (table may not exist)
      if (reason) {
        try {
          const { error: logError } = await db
            .from("restaurant_deletion_logs")
            .insert([{
              restaurant_id: id,
              reason,
              deleted_at: new Date().toISOString(),
              deleted_by: (await supabase.auth.getUser()).data.user?.id
            }]);

          if (logError) {
            // Log error but don't fail the deletion
            errorTracker.captureError(logError, 'warning', {
              context: 'log_restaurant_deletion',
              restaurantId: id
            });
          }
        } catch (logError) {
          // Silently fail if deletion logs table doesn't exist
          console.warn('Could not log restaurant deletion:', logError);
        }
      }
      
      // Delete the restaurant
      const { error } = await supabase
        .from("restaurants")
        .delete()
        .eq("id", id);

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'delete_restaurant',
          restaurantId: id
        });
        return handleApiError(error);
      }

      return { success: true };
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'delete_restaurant_catch',
        restaurantId: id
      });
      return handleApiError(error);
    }
  }
};
