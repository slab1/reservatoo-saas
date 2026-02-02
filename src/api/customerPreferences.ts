import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { CustomerPreferences } from "./types";

export const customerPreferencesApi = {
  /**
   * Fetch preferences for a customer
   */
  getPreferences: async (user_id: string): Promise<CustomerPreferences | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("customer_preferences")
        .select("*")
        .eq("user_id", user_id)
        .single();
      if (error) throw error;
      return data as unknown as CustomerPreferences;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },

  /**
   * Update preferences for a customer
   */
  updatePreferences: async (user_id: string, updates: Partial<CustomerPreferences>): Promise<CustomerPreferences | null> => {
    try {
      const { data, error } = await (supabase as any)
        .from("customer_preferences")
        .update(updates as any)
        .eq("user_id", user_id)
        .select()
        .single();
      if (error) throw error;
      return data as unknown as CustomerPreferences;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  },
};
