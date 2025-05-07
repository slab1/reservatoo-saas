
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { MenuItem } from "./types";

export const menuItemApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, category:menu_categories(*)");

      if (error) throw error;

      return data as MenuItem[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByCategoryId: async (categoryId: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("category_id", categoryId);

      if (error) throw error;

      return data as MenuItem[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByRestaurantId: async (restaurantId: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, category:menu_categories(*)")
        .eq("restaurant_id", restaurantId);

      if (error) throw error;

      return data as MenuItem[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, category:menu_categories(*)")
        .eq("id", id)
        .single();

      if (error) throw error;

      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (item: {
    name: string;
    description?: string;
    price: number;
    image_url?: string;
    category_id?: string;
    restaurant_id: string; // Ensure this is required
    is_available?: boolean;
  }) => {
    try {
      if (!item.restaurant_id) {
        throw new Error("restaurant_id is required");
      }

      const newItem = {
        ...item,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("menu_items")
        .insert(newItem)
        .select()
        .single();

      if (error) throw error;

      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (
    id: string,
    updates: {
      name?: string;
      description?: string;
      price?: number;
      image_url?: string;
      category_id?: string;
      is_available?: boolean;
    }
  ) => {
    try {
      const validUpdates = {
        ...updates,
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("menu_items")
        .update(validUpdates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase.from("menu_items").delete().eq("id", id);

      if (error) throw error;

      return true;
    } catch (error) {
      return handleApiError(error);
    }
  },
};
