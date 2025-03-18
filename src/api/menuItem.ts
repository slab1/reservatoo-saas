
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { MenuItem } from "./types";

export const menuItemApi = {
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, menu_categories(*)");
      
      if (error) throw error;
      
      return data as MenuItem[];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByCategory: async (categoryId: string) => {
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

  getById: async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, menu_categories(*)")
        .eq("id", id)
        .single();
      
      if (error) throw error;
      
      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (itemData: Partial<MenuItem>) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .insert(itemData)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as MenuItem;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: string, itemData: Partial<MenuItem>) => {
    try {
      const { data, error } = await supabase
        .from("menu_items")
        .update(itemData)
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
      const { error } = await supabase
        .from("menu_items")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      
      return true;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
