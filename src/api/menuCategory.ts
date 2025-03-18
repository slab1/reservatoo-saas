
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { MenuCategory } from "./types";

export const menuCategoryApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .select("*, menu_items(*)");
      
      if (error) throw error;
      
      return data as MenuCategory[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .select("*, menu_items(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as MenuCategory;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (categoryData: Partial<MenuCategory>) => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .insert(categoryData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as MenuCategory;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, categoryData: Partial<MenuCategory>) => {
    try {
      const { data, error } = await supabase
        .from("menu_categories")
        .update(categoryData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as MenuCategory;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: string) => {
    try {
      const { error } = await supabase
        .from("menu_categories")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
