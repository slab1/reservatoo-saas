
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { Profile } from "./types";

export const profileApi = {
  getById: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      
      if (error) throw error;
      
      return data as Profile;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  update: async (userId: string, profileData: Partial<Profile>) => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update(profileData)
        .eq("id", userId)
        .select()
        .single();
      
      if (error) throw error;
      
      return data as Profile;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getAll: async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      return data as Profile[];
    } catch (error) {
      return handleApiError(error);
    }
  }
};
