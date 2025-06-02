
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { MenuItem } from "./types";

export const menuItemApi = {
  getByRestaurantId: async (restaurantId: string): Promise<MenuItem[]> => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("restaurant_id", restaurantId);

      if (error) throw error;
      return data || [];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  create: async (menuItem: Omit<MenuItem, "id" | "created_at" | "updated_at">): Promise<MenuItem | null> => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .insert(menuItem)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  update: async (id: string, updates: Partial<MenuItem>): Promise<MenuItem | null> => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  delete: async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from("menu_items")
        .delete()
        .eq("id", id);

      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },

  getAll: async (): Promise<MenuItem[]> => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*");

      if (error) throw error;
      return data || [];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  }
};
