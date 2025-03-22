
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { RestaurantLocation } from "./types";

export const locationApi = {
  getAll: async (
    page = 1,
    limit = 10,
    filters = {},
    sortBy = "created_at",
    order = "asc"
  ) => {
    try {
      const start = (page - 1) * limit;
      const end = start + limit - 1;

      const query = supabase
        .from("restaurant_locations")
        .select("*, restaurants(*), tables(*)")
        .order(sortBy, { ascending: order === "asc" })
        .range(start, end)
        .eq("deleted_at", null);

      // Apply filters dynamically
      Object.keys(filters).forEach((key) => {});

      const { data, error } = await query;
      if (error) throw error;

      return data as unknown as RestaurantLocation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByRestaurant: async (restaurant_id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .select("*, tables(*)")
        .eq("restaurant_id", restaurant_id)
        .eq("deleted_at", null);

      if (error) throw error;
      return data as unknown as RestaurantLocation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .select("*, restaurants(*), tables(*)")
        .eq("id", id)
        .eq("deleted_at", null)
        .single();

      if (error) throw error;
      return data as unknown as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (locationData: Partial<RestaurantLocation>) => {
    try {
      const validLocationData = {
        address: locationData.address ?? "",
        city: locationData.city ?? "",
        state: locationData.state ?? "",
        zip: locationData.zip ?? "",
        phone: locationData.phone ?? "",
        email: locationData.email ?? "",
        restaurant_id: locationData.restaurant_id ?? "",
        operating_hours: locationData.operating_hours ?? {},
        created_at: locationData.created_at ?? new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("restaurant_locations")
        .insert(validLocationData)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, locationData: Partial<RestaurantLocation>) => {
    try {
      const { error } = await supabase
        .from("restaurant_locations")
        .update(locationData)
        .eq("id", id);
        
      if (error) throw error;
      
      const { data, error: getError } = await supabase
        .from("restaurant_locations")
        .select("*")
        .eq("id", id)
        .single();
        
      if (getError) throw getError;
      
      return data as unknown as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    return locationApi.softDelete(id);
  },

  softDelete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("restaurant_locations")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  },
};
