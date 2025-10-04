
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { UserRole } from "./types";

export const roleApi = {
  getRoleStats: async (): Promise<Record<UserRole, number>> => {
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
  },

  hasPermission: async (userId: string, requiredRole: UserRole): Promise<boolean> => {
    try {
      const { data, error } = await (supabase as any)
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .single();

      if (error) return false;

      const ROLE_HIERARCHY: Record<UserRole, number> = {
        superadmin: 5,
        admin: 4,  
        restaurant_owner: 3,
        manager: 2,
        staff: 1,
        user: 0,
      };

      const userRole = data?.role as UserRole;
      return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
    } catch (error) {
      return false;
    }
  },

  canManageRole: async (managerRole: UserRole, targetRole: UserRole): Promise<boolean> => {
    const ROLE_HIERARCHY: Record<UserRole, number> = {
      superadmin: 5,
      admin: 4,
      restaurant_owner: 3,
      manager: 2,
      staff: 1,
      user: 0,
    };

    return ROLE_HIERARCHY[managerRole] > ROLE_HIERARCHY[targetRole];
  },

  getManageableRoles: (userRole: UserRole): UserRole[] => {
    const ROLE_HIERARCHY: Record<UserRole, number> = {
      superadmin: 5,
      admin: 4,
      restaurant_owner: 3,
      manager: 2,
      staff: 1,
      user: 0,
    };

    const userLevel = ROLE_HIERARCHY[userRole];
    return Object.entries(ROLE_HIERARCHY)
      .filter(([_, level]) => level < userLevel)
      .map(([role, _]) => role as UserRole);
  },
};
