
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Restaurant } from "./types";

export const restaurantApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .select("*, locations:restaurant_locations(*)");
      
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
        .select("*, locations:restaurant_locations(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  create: async (restaurant: { name: string, description?: string, image_url?: string }) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .insert(restaurant)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Restaurant;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  update: async (id: string, updates: { name?: string, description?: string, image_url?: string }) => {
    try {
      const { data, error } = await supabase
        .from("restaurants")
        .update(updates)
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
