
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { RestaurantLocation } from "./types";

export const locationApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .select("*, restaurants(*), tables(*)");
      
      if (error) throw error;
      
      return data as RestaurantLocation[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByRestaurant: async (restaurantId: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .select("*, tables(*)")
        .eq("restaurant_id", restaurantId);
      
      if (error) throw error;
      
      return data as RestaurantLocation[];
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
        .single();
      
      if (error) throw error;
      
      return data as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (locationData: Partial<RestaurantLocation>) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .insert(locationData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, locationData: Partial<RestaurantLocation>) => {
    try {
      const { data, error } = await supabase
        .from("restaurant_locations")
        .update(locationData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as RestaurantLocation;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("restaurant_locations")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
