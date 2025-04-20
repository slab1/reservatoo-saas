
import { UserRole } from "./types";
import { supabase } from "@/integrations/supabase/client";

// Role hierarchy - higher roles have all the permissions of lower roles
const ROLE_HIERARCHY: Record<UserRole, number> = {
  'superadmin': 4,
  'admin': 3,
  'manager': 2,
  'staff': 1,
  'user': 0
};

export const roleApi = {
  // Check if a user has at least the required role level
  hasPermission: (userRole: UserRole | undefined, requiredRole: UserRole): boolean => {
    if (!userRole) return false;
    return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
  },
  
  // Get all roles that this role can manage
  getManageableRoles: (userRole: UserRole): UserRole[] => {
    // Superadmins can manage all roles except their own
    if (userRole === 'superadmin') {
      return ['admin', 'manager', 'staff', 'user'];
    }
    
    // Special case for admin - can manage managers, staff, and users
    if (userRole === 'admin') {
      return ['manager', 'staff', 'user'];
    }
    
    // Special case for managers - can manage staff and users
    if (userRole === 'manager') {
      return ['staff', 'user'];
    }
    
    // Default case - can manage roles below their level
    return Object.entries(ROLE_HIERARCHY)
      .filter(([_, level]) => level < ROLE_HIERARCHY[userRole])
      .map(([role]) => role as UserRole);
  },
  
  // Check if user can manage another user with the given role
  canManageRole: async (userRole: UserRole, targetRole: UserRole): Promise<boolean> => {
    try {
      // Try to use the database function first
      const { data, error } = await supabase.rpc('can_manage_role', { 
        manager_role: userRole, 
        target_role: targetRole 
      });

      // If there's an error with the RPC call, fall back to client-side logic
      if (error) {
        console.warn('Database function call failed, using client-side role checking:', error);
        throw error;
      }
      
      return !!data;
    } catch (error) {
      console.error('Error checking role management permission:', error);
      
      // Fallback to client-side logic if the RPC fails
      // Superadmin can manage all roles except other superadmins
      if (userRole === 'superadmin') {
        return targetRole !== 'superadmin';
      }
      
      // Special case for admin - can manage managers, staff, and users
      if (userRole === 'admin') {
        return targetRole === 'manager' || targetRole === 'staff' || targetRole === 'user';
      }
      
      // Special case for managers - can manage staff and users
      if (userRole === 'manager') {
        return targetRole === 'staff' || targetRole === 'user';
      }
      
      // User can't manage their own role level or higher
      return ROLE_HIERARCHY[userRole] > ROLE_HIERARCHY[targetRole];
    }
  },

  // Check if the user can delete restaurants (only superadmins can)
  canDeleteRestaurant: (userRole: UserRole | undefined): boolean => {
    return userRole === 'superadmin';
  },

  // Check if the user can add or edit restaurants
  canManageRestaurants: (userRole: UserRole | undefined): boolean => {
    // Now only superadmins can add restaurants
    return userRole === 'superadmin';
  },
  
  // Check if the user can edit restaurants (superadmin, admin, manager)
  canEditRestaurants: (userRole: UserRole | undefined): boolean => {
    return userRole === 'superadmin' || userRole === 'admin' || userRole === 'manager';
  }
};
