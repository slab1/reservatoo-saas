
import { supabase } from "../../integrations/supabase/client";
import { handleApiError } from "../utils";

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
  }
};
