
import { supabase } from "@/integrations/supabase/client";
import { handleApiError } from "./utils";
import { UserRole, RoleGroup } from "./types";

// Role hierarchy aligned with restaurant booking system
const ROLE_HIERARCHY: Record<UserRole, number> = {
  superadmin: 100,
  system_admin: 90,
  restaurant_owner: 80,
  restaurant_manager: 70,
  inventory_manager: 60,
  restaurant_staff: 50,
  customer: 10,
};

const ROLE_GROUPS: Record<UserRole, RoleGroup> = {
  superadmin: 'admin',
  system_admin: 'admin',
  restaurant_owner: 'partner',
  restaurant_manager: 'partner',
  inventory_manager: 'restaurant_staff',
  restaurant_staff: 'restaurant_staff',
  customer: 'customer',
};

export const roleApi = {
  getRoleStats: async (): Promise<Record<UserRole, number>> => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role");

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
        if (item.role in stats) {
          stats[item.role as UserRole]++;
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
  },

  hasPermission: async (customerId: string, requiredRole: UserRole): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("customer_id", customerId)
        .single();

      if (error) return false;

      const userRole = data?.role as UserRole;
      return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
    } catch (error) {
      return false;
    }
  },

  canManageRole: async (managerRole: UserRole, targetRole: UserRole): Promise<boolean> => {
    return ROLE_HIERARCHY[managerRole] > ROLE_HIERARCHY[targetRole];
  },

  getManageableRoles: (userRole: UserRole): UserRole[] => {
    const userLevel = ROLE_HIERARCHY[userRole];
    return Object.entries(ROLE_HIERARCHY)
      .filter(([_, level]) => level < userLevel)
      .map(([role, _]) => role as UserRole);
  },

  getRoleGroup: (role: UserRole): RoleGroup => {
    return ROLE_GROUPS[role];
  },

  hasRoleGroup: async (customerId: string, group: RoleGroup): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("customer_id", customerId)
        .single();

      if (error) return false;

      const userRole = data?.role as UserRole;
      return ROLE_GROUPS[userRole] === group;
    } catch (error) {
      return false;
    }
  },

  canAccessRestaurant: async (customerId: string, restaurantId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role, restaurant_id")
        .eq("customer_id", customerId)
        .single();

      if (error) return false;

      const userRole = data?.role as UserRole;
      const roleGroup = ROLE_GROUPS[userRole];

      // Admin group can access all restaurants
      if (roleGroup === 'admin') return true;

      // Partner and staff need matching restaurant_id
      if (roleGroup === 'partner' || roleGroup === 'restaurant_staff') {
        return data.restaurant_id === restaurantId;
      }

      return false;
    } catch (error) {
      return false;
    }
  },
};
