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
      
      // Try the foreign key syntax first
      let { data, error } = await supabase
        .from("user_roles")
        .select(`
          id,
          user_id,
          role,
          created_at,
          updated_at,
          profiles!user_roles_user_id_fkey(
            first_name,
            last_name,
            email
          )
        `);

      // If foreign key syntax fails, use a simpler approach
      if (error) {
        console.warn("Foreign key query failed, trying alternative approach:", error);
        
        const { data: rolesData, error: rolesError } = await supabase
          .from("user_roles")
          .select("*");

        if (rolesError) throw rolesError;

        const { data: profilesData, error: profilesError } = await supabase
          .from("profiles")
          .select("id, first_name, last_name, email");

        if (profilesError) throw profilesError;

        // Manually join the data
        data = rolesData.map(role => {
          const profile = profilesData.find(p => p.id === role.user_id);
          return {
            ...role,
            profiles: profile || { first_name: "", last_name: "", email: "" }
          };
        });
      }

      if (!data) {
        console.warn("No data returned from getAllRoles query");
        return [];
      }

      const transformedData = data.map((item) => ({
        id: item.id,
        user_id: item.user_id,
        role: item.role ?? "user",
        created_at: item.created_at
          ? new Date(item.created_at).toLocaleDateString()
          : "N/A",
        updated_at: item.updated_at
          ? new Date(item.updated_at).toLocaleDateString()
          : "N/A",
        profiles: item.profiles ?? {
          first_name: "",
          last_name: "",
          email: "",
        },
      }));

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
