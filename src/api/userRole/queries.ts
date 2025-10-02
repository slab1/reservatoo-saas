
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { UserRole, ApiErrorResponse } from "../types";
import { UserWithRoleProfile } from "./types";
import { errorTracker } from "@/utils/error-tracking";

export const getUserRoleById = async (userId: string): Promise<UserRole | ApiErrorResponse> => {
  try {
    const { data, error } = await supabase.from("user_roles").select(`
        id,
        customer_id,
        role,
        created_at,
        updated_at
      `)
      .eq("customer_id", userId)
      .single();
    if (error) throw error;

    return data?.role as UserRole;
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_user_role_by_id',
      userId
    });
    return handleApiError(error);
  }
};

export const getAllUserRoles = async (): Promise<UserWithRoleProfile[] | ApiErrorResponse> => {
  try {
    // Get user roles data
    const { data: rolesData, error: rolesError } = await supabase
      .from("user_roles")
      .select("*");

    if (rolesError) {
      errorTracker.captureError(rolesError, 'error', {
        context: 'get_all_user_roles_roles_query'
      });
      throw rolesError;
    }

    // Get profiles data
    const { data: profilesData, error: profilesError } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, email");

    if (profilesError) {
      errorTracker.captureError(profilesError, 'error', {
        context: 'get_all_user_roles_profiles_query'
      });
      throw profilesError;
    }

    if (!rolesData) {
      return [];
    }

    // Manually join the data with the correct structure and proper type casting
    const transformedData: UserWithRoleProfile[] = rolesData.map((role) => {
      const profile = profilesData?.find(p => p.id === role.customer_id);
      return {
        id: role.id,
        user_id: role.customer_id,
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

    return transformedData;
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'get_all_user_roles'
    });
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
      // Fallback to direct query if RPC fails
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("customer_id", userId)
        .single();

      if (roleError) throw roleError;

      const ROLE_HIERARCHY: Record<UserRole, number> = {
        superadmin: 5,
        admin: 4,
        restaurant_owner: 3,
        manager: 2,
        staff: 1,
        user: 0,
      };

      const userRole = roleData?.role as UserRole;
      return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
    }

    return data;
  } catch (error) {
    errorTracker.captureError(error as Error, 'error', {
      context: 'check_user_has_role_or_higher',
      userId,
      requiredRole
    });
    return handleApiError(error);
  }
};

export const getUserRoleStats = async (): Promise<Record<UserRole, number>> => {
  try {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role");

    if (error) throw error;

    const stats: Record<UserRole, number> = {
      user: 0,
      staff: 0,
      manager: 0,
      admin: 0,
      superadmin: 0,
      restaurant_owner: 0,
    };

    data?.forEach((item) => {
      if (item.role in stats) {
        stats[item.role as UserRole]++;
      }
    });

    return stats;
  } catch (error) {
    handleApiError(error);
    return {
      user: 0,
      staff: 0,
      manager: 0,
      admin: 0,
      superadmin: 0,
      restaurant_owner: 0,
    };
  }
};
