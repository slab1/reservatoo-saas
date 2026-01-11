
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "../utils";
import { UserRole, ApiErrorResponse } from "../types";
import { UserWithRoleProfile } from "./types";
import { errorTracker } from "@/utils/error-tracking";

// Map database role values to standardized UserRole types
const mapDbRoleToUserRole = (dbRole: string | null | undefined, roleId: string | null | undefined): UserRole => {
  const value = dbRole || roleId;
  if (!value) return 'customer';
  
  const roleMap: Record<string, UserRole> = {
    // Map display names
    'Administrator': 'superadmin',
    'System Admin': 'system_admin',
    'Restaurant Owner': 'restaurant_owner',
    'Restaurant Manager': 'restaurant_manager',
    'Inventory Manager': 'inventory_manager',
    'Restaurant Staff': 'restaurant_staff',
    'Customer': 'customer',
    // Map role_id values
    'admin': 'superadmin',
    'superadmin': 'superadmin',
    'system_admin': 'system_admin',
    'restaurant_owner': 'restaurant_owner',
    'restaurant_manager': 'restaurant_manager',
    'inventory_manager': 'inventory_manager',
    'restaurant_staff': 'restaurant_staff',
    'customer': 'customer',
  };
  
  return roleMap[value] || 'customer';
};

export const getUserRoleById = async (userId: string): Promise<UserRole | ApiErrorResponse> => {
  try {
    // Use security definer function to get highest role
    const { data, error } = await supabase.rpc("get_user_highest_role", {
      _customer_id: userId
    });

    if (error) throw error;
    
    // Fallback to direct query if RPC fails
    if (!data) {
      const { data: roleData, error: roleError } = await supabase
        .from("user_roles")
        .select("role, role_id")
        .eq("customer_id", userId)
        .maybeSingle();

      if (roleError) throw roleError;
      // Map database role to UserRole type
      return mapDbRoleToUserRole(roleData?.role, roleData?.role_id);
    }

    // Map the returned role to UserRole type
    return mapDbRoleToUserRole(data, null);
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
      // Map database role to UserRole type
      const userRole = mapDbRoleToUserRole(role.role, role.role_id);
      
      return {
        id: role.id,
        user_id: role.customer_id, // For backward compatibility
        customer_id: role.customer_id,
        role: userRole,
        restaurant_id: role.restaurant_id,
        created_at: role.created_at
          ? new Date(role.created_at).toLocaleDateString()
          : "N/A",
        updated_at: role.updated_at
          ? new Date(role.updated_at).toLocaleDateString()
          : "N/A",
        profiles: profile ? {
          first_name: profile.first_name ?? "",
          last_name: profile.last_name ?? "",
          email: profile.email ?? "",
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
    // Use security definer function for role level check
    const ROLE_LEVELS: Record<UserRole, number> = {
      superadmin: 100,
      system_admin: 90,
      restaurant_owner: 80,
      restaurant_manager: 70,
      inventory_manager: 60,
      restaurant_staff: 50,
      customer: 10,
    };

    const { data, error } = await supabase.rpc("has_role_level", {
      _customer_id: userId,
      _min_level: ROLE_LEVELS[requiredRole]
    });

    if (error) throw error;
    return data ?? false;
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
      .select("role, role_id");

    if (error) throw error;

    const stats: Record<UserRole, number> = {
      customer: 0,
      restaurant_staff: 0,
      inventory_manager: 0,
      restaurant_manager: 0,
      restaurant_owner: 0,
      system_admin: 0,
      superadmin: 0,
    };

    data?.forEach((item) => {
      // Map database role to UserRole type
      const userRole = mapDbRoleToUserRole(item.role, item.role_id);
      if (userRole in stats) {
        stats[userRole]++;
      }
    });

    return stats;
  } catch (error) {
    handleApiError(error);
    return {
      customer: 0,
      restaurant_staff: 0,
      inventory_manager: 0,
      restaurant_manager: 0,
      restaurant_owner: 0,
      system_admin: 0,
      superadmin: 0,
    };
  }
};
