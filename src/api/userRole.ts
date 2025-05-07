import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { UserRole } from "./types";

export const userRoleApi = {
  getByUserId: async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("*")
        .eq("user_roles.user_id", userId)
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error("Error fetching role by user ID:", error);
      return handleApiError(error);
    }
  },

  updateRole: async (userId: string, role: UserRole) => {
    try {
      // First check if current user is superadmin and trying to change own role
      const { data: authData } = await supabase.auth.getUser();
      const currentUserId = authData?.user?.id;

      // Prevent superadmins from downgrading their own role
      if (currentUserId === userId) {
        const { data: currentRoleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", currentUserId)
          .single();
          
        if (currentRoleData?.role === 'superadmin' && role !== 'superadmin') {
          throw new Error("Superadmins cannot downgrade their own role");
        }
      }

      // Check if a role record exists for this user
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_roles.user_id", userId)
        .single();

      let data: { id?: string; role?: UserRole } | null = null;
      let error: Error | null = null;

      if (existingRole) {
        // Update existing role
        const response = await supabase
          .from("user_roles")
          .update({ role })
          .eq("user_roles.user_id", userId)
          .select()
          .single();

        data = response.data;
        error = response.error;
      } else {
        // Create new role record
        const response = await supabase
          .from("user_roles")
          .insert({ user_id: userId, role })
          .select()
          .single();

        data = response.data;
        error = response.error;
      }

      if (error) throw error;

      return data;
    } catch (error) {
      console.error("Error updating user role:", error);
      return handleApiError(error);
    }
  },

  createRole: async (userId: string, role: UserRole) => {
    try {
      // Check if role already exists before creating
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_roles.user_id", userId)
        .single();

      // If role exists, update it instead
      if (existingRole) {
        return await userRoleApi.updateRole(userId, role);
      }

      // Create new role
      const { data, error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role })
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error("Error creating user role:", error);
      return handleApiError(error);
    }
  },

  getAllRoles: async () => {
    try {
      // Join user_roles with profiles to get user information
      const { data, error } = await supabase
        .from("user_roles")
        .select(`
          id,
          user_id,
          role,
          created_at,
          updated_at,
          profiles:user_id(
            first_name,
            last_name,
            email
          )
        `);

      if (error) throw error;

      // Transform the data to a format that matches the component expectations
      const transformedData = data.map((item) => ({
        ...item,
        profiles: Array.isArray(item.profiles) && item.profiles.length > 0 
          ? item.profiles[0] 
          : { first_name: "", last_name: "", email: "" }
      }));

      return transformedData;
    } catch (error) {
      return handleApiError(error);
    }

    console.log("Raw profiles data with roles:", data);

    // Transform the data to match the component expectations
    const transformedData = data.map((item) => ({
      user_id: item.id,
      profiles: {
        first_name: item.first_name || "",
        last_name: item.last_name || "",
        email: item.email || "",
      },
      role: item.user_roles?.[0]?.role || "No Role", // Default to "No Role" if no role exists
      created_at: item.user_roles?.[0]?.created_at
        ? new Date(item.user_roles?.[0]?.created_at).toLocaleDateString()
        : "N/A", // Default to "N/A" if missing
    }));

    return transformedData;
  } catch (error) {
    console.error("Error fetching all roles:", error);
    return handleApiError(error);
  }
},

  hasRoleOrHigher: async (userId: string, requiredRole: UserRole) => {
    try {
      const { data, error } = await supabase.rpc("user_has_role", {
        user_id: userId,
        required_role: requiredRole,
      });

      if (error) {
        console.warn("RPC failed, falling back to direct query:", error);

        // If RPC fails, fall back to direct query
        const { data: roleData, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_roles.user_id", userId)
          .single();

        if (roleError) throw roleError;

        // Compare roles using hierarchy
        const ROLE_HIERARCHY: Record<UserRole, number> = {
          superadmin: 4,
          admin: 3,
          manager: 2,
          staff: 1,
          user: 0,
        };

        const userRole = roleData?.role as UserRole;
        return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
      }

      return data;
    } catch (error) {
      console.error("Error checking role or higher:", error);
      return handleApiError(error);
    }
  },
};
