
import { UserRole } from "./types";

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
    const userRoleLevel = ROLE_HIERARCHY[userRole];
    return Object.entries(ROLE_HIERARCHY)
      .filter(([_, level]) => level < userRoleLevel) // Only roles below current level
      .map(([role]) => role as UserRole);
  },
  
  // Check if user can manage another user with the given role
  canManageRole: (userRole: UserRole, targetRole: UserRole): boolean => {
    // User can't manage their own role level or higher
    return ROLE_HIERARCHY[userRole] > ROLE_HIERARCHY[targetRole];
  },

  // Check if the user can delete restaurants (only superadmins can)
  canDeleteRestaurant: (userRole: UserRole | undefined): boolean => {
    return userRole === 'superadmin';
  }
};
