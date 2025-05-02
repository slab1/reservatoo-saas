
import { supabase } from "../../integrations/supabase/client";
import { handleApiError } from "../utils";
import { Restaurant } from "../types";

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
          locations:restaurant_locations(*)
        `)
        .order("name");

      if (error) {
        console.error("Supabase error in getAll:", error);
        return handleApiError(error);
      }

      return data || [];
    } catch (error) {
      console.error("Caught error in getAll:", error);
      return handleApiError(error);
    }
  },

  getById: async (id) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select(`
          *,
          locations:restaurant_locations(*)
        `)
        .eq("id", id)
        .single();

      if (error) {
        console.error("Supabase error in getById:", error);
        return handleApiError(error);
      }

      return data;
    } catch (error) {
      console.error("Caught error in getById:", error);
      return handleApiError(error);
    }
  },

  create: async (restaurantData: Partial<Restaurant>) => {
    try {
      // Convert adminId to admin_id to match database column name
      const formattedData = { 
        ...restaurantData,
        admin_id: restaurantData.admin_id || restaurantData.adminId
      };
      
      // Remove adminId if it exists to avoid duplicate column error
      if ('adminId' in formattedData) {
        delete formattedData.adminId;
      }

      const { data, error } = await supabase
        .from("restaurants")
        .insert([formattedData])
        .select();

      if (error) {
        console.error("Supabase error in create:", error);
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      console.error("Caught error in create:", error);
      return handleApiError(error);
    }
  },

  update: async (id: string, restaurantData: Partial<Restaurant>) => {
    try {
      // Convert adminId to admin_id to match database column name
      const formattedData = { 
        ...restaurantData,
        admin_id: restaurantData.admin_id || restaurantData.adminId
      };
      
      // Remove adminId if it exists to avoid duplicate column error
      if ('adminId' in formattedData) {
        delete formattedData.adminId;
      }

      const { data, error } = await supabase
        .from("restaurants")
        .update(formattedData)
        .eq("id", id)
        .select();

      if (error) {
        console.error("Supabase error in update:", error);
        return handleApiError(error);
      }

      return data ? data[0] : null;
    } catch (error) {
      console.error("Caught error in update:", error);
      return handleApiError(error);
    }
  },

  delete: async (id: string, reason?: string) => {
    try {
      // If a reason is provided, log the deletion
      if (reason) {
        const { error: logError } = await supabase
          .from("restaurant_deletion_logs")
          .insert([{
            restaurant_id: id,
            reason,
            deleted_at: new Date().toISOString(),
            deleted_by: (await supabase.auth.getUser()).data.user?.id
          }]);

        if (logError) {
          console.error("Error logging restaurant deletion:", logError);
        }
      }
      
      // Delete the restaurant
      const { error } = await supabase
        .from("restaurants")
        .delete()
        .eq("id", id);

      if (error) {
        console.error("Supabase error in delete:", error);
        return handleApiError(error);
      }

      return { success: true };
    } catch (error) {
      console.error("Caught error in delete:", error);
      return handleApiError(error);
    }
  }
};
