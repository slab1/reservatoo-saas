import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { TableCombination } from "./types";

export const tableCombinationsApi = {
  /**
   * Fetch table combinations for a restaurant
   */
  getCombinations: async (restaurant_id: string): Promise<TableCombination[]> => {
    try {
      const { data, error } = await (supabase as any)
        .from("table_combinations")
        .select("*")
        .eq("restaurant_id", restaurant_id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as TableCombination[];
    } catch (error) {
      handleApiError(error);
      return [];
    }
  },

  /**
   * Add a new table combination
   */
  addCombination: async (combination: Omit<TableCombination, "id" | "created_at">): Promise<TableCombination | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("table_combinations")
        .insert(combination)
        .select()
        .single();
      if (error) throw error;
      return data as TableCombination;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  /**
   * Delete a table combination
   */
  deleteCombination: async (id: string): Promise<boolean> => {
    try {
      const { error } = await (supabase as any)
        .from("table_combinations")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return true;
    } catch (error) {
      handleApiError(error);
      return false;
    }
  },
};
