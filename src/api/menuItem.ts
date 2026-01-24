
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
  },

  getIngredients: async (menuItemId: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_item_ingredients")
        .select(`
          *,
          ingredient:ingredients(
            *,
            stock_levels(current_quantity)
          )
        `)
        .eq("menu_item_id", menuItemId);

      if (error) throw error;
      
      // Map the data to include stock quantity for convenience
      return (data || []).map((item: any) => ({
        ...item,
        current_stock: item.ingredient?.stock_levels?.[0]?.current_quantity || 0
      }));
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  updateIngredients: async (menuItemId: string, ingredients: { ingredient_id: string, quantity_required: number, unit: string }[]) => {
    try {
      // Delete existing ingredients
      const { error: deleteError } = await supabase
        .from("menu_item_ingredients")
        .delete()
        .eq("menu_item_id", menuItemId);

      if (deleteError) throw deleteError;

      // Insert new ingredients
      if (ingredients.length > 0) {
        const { error: insertError } = await supabase
          .from("menu_item_ingredients")
          .insert(
            ingredients.map(ing => ({
              menu_item_id: menuItemId,
              ingredient_id: ing.ingredient_id,
              quantity_required: ing.quantity_required,
              unit: ing.unit
            }))
          );

        if (insertError) throw insertError;
      }

      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  }
};
