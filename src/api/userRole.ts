
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { UserRole } from "./types";

export const userRoleApi = {
  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .eq("user_id", userId)
        .single();
      
      if (error) throw error;
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  updateRole: async (userId: string, role: UserRole) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .update({ role })
        .eq("user_id", userId)
        .select()
        .single();
      
      if (error) throw error;
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  createRole: async (userId: string, role: UserRole) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role })
        .select()
        .single();
      
      if (error) throw error;
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  getAllRoles: async () => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*, profiles!inner(first_name, last_name, email)");
      
      if (error) throw error;
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
