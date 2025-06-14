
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
    console.log(`Getting manageable roles for: ${userRole}`);
    
    // Superadmins can manage ALL roles including other superadmins
    if (userRole === 'superadmin') {
      const roles: UserRole[] = ['superadmin', 'admin', 'manager', 'staff', 'user'];
      console.log(`Superadmin can manage: ${roles.join(', ')}`);
      return roles;
    }
    
    // Admins can manage managers, staff, and users (but not superadmins or other admins)
    if (userRole === 'admin') {
      const roles: UserRole[] = ['manager', 'staff', 'user'];
      console.log(`Admin can manage: ${roles.join(', ')}`);
      return roles;
    }
    
    // Managers can manage staff and users
    if (userRole === 'manager') {
      const roles: UserRole[] = ['staff', 'user'];
      console.log(`Manager can manage: ${roles.join(', ')}`);
      return roles;
    }
    
    // Staff and users cannot manage any roles
    console.log(`${userRole} cannot manage any roles`);
    return [];
  },
  
  // Check if user can manage another user with the given role
  canManageRole: async (userRole: UserRole, targetRole: UserRole): Promise<boolean> => {
    console.log(`Checking if ${userRole} can manage ${targetRole}`);
    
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
      
      console.log(`Database function result: ${data}`);
      return !!data;
    } catch (error) {
      console.error('Error checking role management permission, using fallback logic:', error);
      
      // Fallback to client-side logic if the RPC fails
      // Superadmin can manage ALL roles (including other superadmins)
      if (userRole === 'superadmin') {
        console.log(`Superadmin can manage ${targetRole}: true`);
        return true;
      }
      
      // Admins can manage managers, staff, and users (but not superadmins or other admins)
      if (userRole === 'admin') {
        const canManage = ['manager', 'staff', 'user'].includes(targetRole);
        console.log(`Admin can manage ${targetRole}: ${canManage}`);
        return canManage;
      }
      
      // Managers can manage staff and users
      if (userRole === 'manager') {
        const canManage = ['staff', 'user'].includes(targetRole);
        console.log(`Manager can manage ${targetRole}: ${canManage}`);
        return canManage;
      }
      
      // Staff and users can't manage any roles
      console.log(`${userRole} cannot manage ${targetRole}: false`);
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
