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
      console.error("Error fetching role by user ID:", error);
      return handleApiError(error);
    }
  },

  updateRole: async (userId: string, role: UserRole) => {
    try {
      const { data: authData } = await supabase.auth.getUser();
      const currentUserId = authData?.user?.id;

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

      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", userId)
        .single();

      let data: any = null;
      let error: Error | null = null;

      if (existingRole) {
        const response = await supabase
          .from("user_roles")
          .update({ role })
          .eq("user_id", userId)
          .select()
          .single();

        data = response.data;
        error = response.error;
      } else {
        const response = await supabase
          .from("user_roles")
          .insert({ user_id: userId, role })
          .select()
          .single();

        data = response.data;
        error = response.error;
      }

      if (error) throw error;

      return {
        id: data?.id,
        role: data?.role as UserRole
      };
    } catch (error) {
      console.error("Error updating user role:", error);
      return handleApiError(error);
    }
  },

  createRole: async (userId: string, role: UserRole) => {
    try {
      const { data: existingRole } = await supabase
        .from("user_roles")
        .select("id")
        .eq("user_id", userId)
        .single();

      if (existingRole) {
        return await userRoleApi.updateRole(userId, role);
      }

      const { data, error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role })
        .select()
        .single();

      if (error) throw error;

      return {
        id: data?.id,
        role: data?.role as UserRole
      };
    } catch (error) {
      console.error("Error creating user role:", error);
      return handleApiError(error);
    }
  },

  getAllRoles: async () => {
    try {
      console.log("Fetching all user roles...");
      
      // Get user roles data
      const { data: rolesData, error: rolesError } = await supabase
        .from("user_roles")
        .select("*");

      if (rolesError) {
        console.error("Error fetching user roles:", rolesError);
        throw rolesError;
      }

      // Get profiles data
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, email");

      if (profilesError) {
        console.error("Error fetching profiles:", profilesError);
        throw profilesError;
      }

      if (!rolesData) {
        console.warn("No roles data returned");
        return [];
      }

      // Manually join the data with the correct structure
      const transformedData = rolesData.map((role) => {
        const profile = profilesData?.find(p => p.id === role.user_id);
        return {
          id: role.id,
          user_id: role.user_id,
          role: role.role ?? "user",
          created_at: role.created_at
            ? new Date(role.created_at).toLocaleDateString()
            : "N/A",
          updated_at: role.updated_at
            ? new Date(role.updated_at).toLocaleDateString()
            : "N/A",
          profiles: profile ? {
            first_name: profile.first_name,
            last_name: profile.last_name,
            email: profile.email,
          } : {
            first_name: "",
            last_name: "",
            email: "",
          },
        };
      });

      console.log("Successfully fetched user roles:", transformedData.length, "users");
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

        const { data: roleData, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", userId)
          .single();

        if (roleError) throw roleError;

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
