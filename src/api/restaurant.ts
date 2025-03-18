
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Restaurant } from "./types";

export const restaurantApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*, restaurant_locations(*)");
      
      if (error) throw error;
      
      return data as Restaurant[];
    } catch (error) {
      return handleApiError(error);
    }
  },
    
  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*, restaurant_locations(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (restaurantData: Partial<Restaurant>) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .insert(restaurantData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, restaurantData: Partial<Restaurant>) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .update(restaurantData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("restaurants")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
