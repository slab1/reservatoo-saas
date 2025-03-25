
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
      // Modified query to properly join user_roles with profiles
      const { data, error } = await supabase
        .from("user_roles")
        .select(`
          id,
          user_id,
          role,
          created_at,
          updated_at,
          profiles:user_id(first_name, last_name, email)
        `);
      
      if (error) throw error;
      
      // Transform the data to a format that matches the component expectations
      const transformedData = data.map(item => ({
        ...item,
        profiles: item.profiles || { first_name: "", last_name: "", email: "" }
      }));
      
      return transformedData;
    } catch (error) {
      return handleApiError(error);
    }
  },
  
  // Check if a user has a specific role or higher in the hierarchy
  hasRoleOrHigher: async (userId: string, requiredRole: UserRole) => {
    try {
      const { data, error } = await supabase
        .rpc('user_has_role', { user_id: userId, required_role: requiredRole });
      
      if (error) throw error;
      
      return data;
    } catch (error) {
      return handleApiError(error);
    }
  }
};
