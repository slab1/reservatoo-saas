import { UserRole } from "@/api/types";

/**
 * Centralized role-based permission helpers.
 * Single source of truth for admin capability checks — pass the current
 * user's role (UserRole | string | undefined) and get a boolean.
 */

const ADMIN_ROLES: readonly string[] = ["system_admin", "superadmin"];

export function isAdminRole(role: UserRole | string | null | undefined): boolean {
  return !!role && ADMIN_ROLES.includes(role);
}

export function canManageUsers(role: UserRole | string | null | undefined): boolean {
  return isAdminRole(role);
}

export function canManageOwners(role: UserRole | string | null | undefined): boolean {
  return isAdminRole(role);
}

export function canManageSubscriptions(role: UserRole | string | null | undefined): boolean {
  return isAdminRole(role);
}

export function canManageStaff(role: UserRole | string | null | undefined): boolean {
  return role === "restaurant_manager" || isAdminRole(role);
}

export function isRestaurantOwnerRole(role: UserRole | string | null | undefined): boolean {
  return (
    role === "restaurant_owner" ||
    role === "restaurant_manager" ||
    isAdminRole(role)
  );
}

export function canManageMessages(role: UserRole | string | null | undefined): boolean {
  return isAdminRole(role);
}

export function canCreateDemoPayments(role: UserRole | string | null | undefined): boolean {
  return isAdminRole(role);
}

export function canManageDatabase(role: UserRole | string | null | undefined): boolean {
  return isAdminRole(role);
}
