
import { UserRole } from "./types";
import { supabase } from "@/integrations/supabase/client";
import { errorTracker } from "@/utils/error-tracking";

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
    // Superadmins can manage ALL roles including other superadmins
    if (userRole === 'superadmin') {
      const roles: UserRole[] = ['superadmin', 'admin', 'manager', 'staff', 'user'];
      return roles;
    }
    
    // Admins can manage managers, staff, and users (but not superadmins or other admins)
    if (userRole === 'admin') {
      const roles: UserRole[] = ['manager', 'staff', 'user'];
      return roles;
    }
    
    // Managers can manage staff and users
    if (userRole === 'manager') {
      const roles: UserRole[] = ['staff', 'user'];
      return roles;
    }
    
    // Staff and users cannot manage any roles
    return [];
  },
  
  // Check if user can manage another user with the given role
  canManageRole: async (userRole: UserRole, targetRole: UserRole): Promise<boolean> => {
    try {
      // Use the updated database function
      const { data, error } = await supabase.rpc('can_manage_role', { 
        manager_role: userRole, 
        target_role: targetRole 
      });

      if (error) {
        errorTracker.captureError(error, 'error', {
          context: 'can_manage_role_rpc',
          userRole,
          targetRole
        });
        throw error;
      }
      
      return !!data;
    } catch (error) {
      errorTracker.captureError(error as Error, 'error', {
        context: 'can_manage_role_fallback',
        userRole,
        targetRole
      });
      
      // Fallback to client-side logic if the RPC fails
      
      // Superadmin can manage ALL roles (including other superadmins)
      if (userRole === 'superadmin') {
        return true;
      }
      
      // Admins can manage managers, staff, and users (but not superadmins or other admins)
      if (userRole === 'admin') {
        return ['manager', 'staff', 'user'].includes(targetRole);
      }
      
      // Managers can manage staff and users
      if (userRole === 'manager') {
        return ['staff', 'user'].includes(targetRole);
      }
      
      // Staff and users can't manage any roles
      return false;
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
