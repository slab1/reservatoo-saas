
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { UserRole, ApiErrorResponse } from "../types";
import { UserWithRoleProfile } from "./types";

export const getUserRoleById = async (userId: string): Promise<any | ApiErrorResponse> => {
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
};

export const getAllUserRoles = async (): Promise<UserWithRoleProfile[] | ApiErrorResponse> => {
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

    // Manually join the data with the correct structure and proper type casting
    const transformedData: UserWithRoleProfile[] = rolesData.map((role) => {
      const profile = profilesData?.find(p => p.id === role.user_id);
      return {
        id: role.id,
        user_id: role.user_id,
        role: (role.role as UserRole) ?? "user", // Proper type casting with fallback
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
};

export const checkUserHasRoleOrHigher = async (userId: string, requiredRole: UserRole): Promise<boolean | ApiErrorResponse> => {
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
};
